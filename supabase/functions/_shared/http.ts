// Outils HTTP communs aux Edge Functions : CORS, JSON, SSE, PIN, erreurs lisibles en français.

import Anthropic from "npm:@anthropic-ai/sdk@1.5.0";

export const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-garage-pin",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

/** Erreur standard quand un secret manque : l'écran affiche « Ajoute ta clé … pour activer ». */
export function cleManquante(cle: string, usage: string): HttpError {
  return new HttpError(412, "cle_manquante", `Ajoute ta clé ${cle} dans les secrets Supabase pour activer ${usage}.`, { cle });
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" },
  });
}

export function versErreur(e: unknown): { status: number; code: string; message: string; details: Record<string, unknown> } {
  if (e instanceof HttpError) return { status: e.status, code: e.code, message: e.message, details: e.details };
  if (e instanceof Anthropic.AuthenticationError) {
    return { status: 412, code: "cle_invalide", message: "Anthropic refuse la clé ANTHROPIC_API_KEY : vérifie-la dans les secrets Supabase.", details: { cle: "ANTHROPIC_API_KEY" } };
  }
  if (e instanceof Anthropic.PermissionDeniedError) {
    return { status: 403, code: "acces_refuse", message: "Ta clé Anthropic n'a pas accès à ce modèle ou à cet outil.", details: {} };
  }
  if (e instanceof Anthropic.RateLimitError) {
    return { status: 429, code: "limite", message: "Trop de demandes en même temps chez Anthropic. Réessaie dans quelques secondes.", details: {} };
  }
  if (e instanceof Anthropic.BadRequestError) {
    return { status: 400, code: "requete_refusee", message: `Anthropic a refusé la requête : ${e.message}`, details: {} };
  }
  if (e instanceof Anthropic.APIError) {
    const surcharge = e.status === 529 || e.status === 503;
    return {
      status: 502,
      code: surcharge ? "surcharge" : "api",
      message: surcharge ? "Le service IA est surchargé. Réessaie dans un instant." : `Erreur du service IA (${e.status ?? "réseau"}).`,
      details: {},
    };
  }
  if (e instanceof Anthropic.APIConnectionError) {
    return { status: 502, code: "reseau", message: "Connexion au service IA impossible. Réessaie.", details: {} };
  }
  if (e instanceof DOMException && e.name === "AbortError") {
    return { status: 504, code: "delai", message: "L'opération a pris trop de temps. Relance-la.", details: {} };
  }
  console.error(e);
  return { status: 500, code: "interne", message: e instanceof Error ? e.message : "Erreur inattendue.", details: {} };
}

export function reponseErreur(e: unknown): Response {
  const err = versErreur(e);
  return json({ erreur: err.message, code: err.code, ...err.details }, err.status);
}

function egalTempsConstant(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  let diff = ea.length ^ eb.length;
  for (let i = 0; i < Math.max(ea.length, eb.length); i++) diff |= (ea[i] ?? 0) ^ (eb[i] ?? 0);
  return diff === 0;
}

/** Refuse tout appel sans le bon code PIN (secret GARAGE_PIN). */
export async function verifierPin(req: Request): Promise<void> {
  const attendu = Deno.env.get("GARAGE_PIN");
  if (!attendu) throw cleManquante("GARAGE_PIN", "l'application (code d'accès)");
  const recu = req.headers.get("x-garage-pin") ?? "";
  if (!egalTempsConstant(recu, attendu)) {
    await new Promise((r) => setTimeout(r, 700));
    throw new HttpError(401, "pin_invalide", "Code d'accès incorrect.");
  }
}

export type Envoyer = (evenement: string, donnees: unknown) => void;

/**
 * Réponse en Server-Sent Events. Le gestionnaire envoie des événements au fil de l'eau ;
 * un commentaire « ping » part toutes les 8 s pour garder la connexion ouverte pendant les recherches.
 */
export function sse(gestionnaire: (envoyer: Envoyer) => Promise<void>): Response {
  const encodeur = new TextEncoder();
  let ferme = false;
  const flux = new ReadableStream<Uint8Array>({
    async start(controleur) {
      const pousser = (texte: string) => {
        if (ferme) return;
        try {
          controleur.enqueue(encodeur.encode(texte));
        } catch {
          ferme = true;
        }
      };
      const envoyer: Envoyer = (evenement, donnees) => pousser(`event: ${evenement}\ndata: ${JSON.stringify(donnees)}\n\n`);
      const ping = setInterval(() => pousser(": ping\n\n"), 8000);
      try {
        await gestionnaire(envoyer);
        envoyer("fin", {});
      } catch (e) {
        const err = versErreur(e);
        envoyer("erreur", { erreur: err.message, code: err.code, ...err.details });
      } finally {
        clearInterval(ping);
        ferme = true;
        try {
          controleur.close();
        } catch {
          // déjà fermé
        }
      }
    },
    cancel() {
      ferme = true;
    },
  });
  return new Response(flux, {
    headers: {
      ...CORS,
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}

export async function lireJson<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, "json", "Requête illisible.");
  }
}

export function nouvelId(prefixe: string): string {
  return `${prefixe}${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
}

export function jetonPublic(): string {
  const octets = crypto.getRandomValues(new Uint8Array(12));
  return btoa(String.fromCharCode(...octets)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
