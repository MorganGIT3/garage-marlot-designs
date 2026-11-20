// Accès à l'Edge Function « garage ». Le front ne connaît que l'URL du projet Supabase et sa clé publique :
// aucune clé d'API (Anthropic, SMS) n'est jamais présente dans le navigateur.

const URL_SUPABASE = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, "") ?? "";
const CLE_PUBLIQUE = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? "";

export const avecServeur = URL_SUPABASE.length > 0;
/** Sans Supabase : mode démo, l'app fait semblant de marcher (voir src/lib/simulation). */
export const modeDemo = !avecServeur;
const simulation = () => import("./simulation");
const BASE = `${URL_SUPABASE}/functions/v1/garage`;

let pinCourant = "";
export function definirPin(pin: string) {
  pinCourant = pin;
}

export class ErreurApi extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string,
    public cle: string | null = null,
  ) {
    super(message);
  }
  get cleManquante() {
    return this.code === "cle_manquante" || this.code === "cle_invalide" || this.code === "serveur_absent";
  }
}

export const ERREUR_SANS_SERVEUR = () =>
  new ErreurApi(
    "Connecte ton projet Supabase (VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY) pour activer cette fonction.",
    412,
    "serveur_absent",
    "VITE_SUPABASE_URL",
  );

function entetes(json = true): Record<string, string> {
  const h: Record<string, string> = { "x-garage-pin": pinCourant };
  if (json) h["content-type"] = "application/json";
  if (CLE_PUBLIQUE) {
    h.apikey = CLE_PUBLIQUE;
    if (CLE_PUBLIQUE.startsWith("eyJ")) h.authorization = `Bearer ${CLE_PUBLIQUE}`;
  }
  return h;
}

async function lireErreur(rep: Response): Promise<ErreurApi> {
  let corps: { erreur?: string; code?: string; cle?: string } = {};
  try {
    corps = await rep.json();
  } catch {
    // corps non JSON
  }
  return new ErreurApi(corps.erreur ?? `Erreur ${rep.status}`, rep.status, corps.code ?? "http", corps.cle ?? null);
}

export async function appel<T>(chemin: string, corps?: unknown, methode: "GET" | "POST" = "POST"): Promise<T> {
  if (modeDemo) return (await simulation()).simulerAppel<T>(chemin);
  let rep: Response;
  try {
    rep = await fetch(`${BASE}${chemin}`, {
      method: methode,
      headers: entetes(methode === "POST"),
      body: methode === "POST" ? JSON.stringify(corps ?? {}) : undefined,
    });
  } catch {
    throw new ErreurApi("Pas de connexion au serveur. Vérifie le réseau.", 0, "reseau");
  }
  if (!rep.ok) throw await lireErreur(rep);
  return (await rep.json()) as T;
}

export type GestionnaireFlux = (evenement: string, donnees: any) => void;

/**
 * Appel en Server-Sent Events : chaque événement est transmis dès qu'il arrive
 * (champs lus, sites consultés, texte qui s'écrit…). Lève une ErreurApi si le serveur signale une erreur.
 */
export async function flux(chemin: string, corps: unknown, surEvenement: GestionnaireFlux, signal?: AbortSignal): Promise<void> {
  if (modeDemo) return (await simulation()).simulerFlux(chemin, corps, surEvenement, signal);
  let rep: Response;
  try {
    rep = await fetch(`${BASE}${chemin}`, { method: "POST", headers: entetes(), body: JSON.stringify(corps), signal });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ErreurApi("Pas de connexion au serveur. Vérifie le réseau.", 0, "reseau");
  }
  if (!rep.ok) throw await lireErreur(rep);
  if (!rep.body) throw new ErreurApi("Réponse vide du serveur.", 502, "vide");

  const lecteur = rep.body.getReader();
  const decodeur = new TextDecoder();
  let tampon = "";
  let erreur: ErreurApi | null = null;

  const traiterBloc = (bloc: string) => {
    let evenement = "message";
    const donnees: string[] = [];
    for (const ligne of bloc.split("\n")) {
      if (ligne.startsWith(":")) continue;
      if (ligne.startsWith("event:")) evenement = ligne.slice(6).trim();
      else if (ligne.startsWith("data:")) donnees.push(ligne.slice(5).trimStart());
    }
    if (!donnees.length) return;
    let valeur: any = null;
    try {
      valeur = JSON.parse(donnees.join("\n"));
    } catch {
      valeur = donnees.join("\n");
    }
    if (evenement === "erreur") {
      erreur = new ErreurApi(valeur?.erreur ?? "Erreur du serveur.", 500, valeur?.code ?? "serveur", valeur?.cle ?? null);
      return;
    }
    surEvenement(evenement, valeur);
  };

  for (;;) {
    const { value, done } = await lecteur.read();
    if (done) break;
    tampon += decodeur.decode(value, { stream: true }).replace(/\r\n/g, "\n");
    let i = tampon.indexOf("\n\n");
    while (i >= 0) {
      traiterBloc(tampon.slice(0, i));
      tampon = tampon.slice(i + 2);
      i = tampon.indexOf("\n\n");
    }
  }
  if (tampon.trim()) traiterBloc(tampon);
  if (erreur) throw erreur;
}

export async function envoyerPhoto(blob: Blob, dossier = "atelier"): Promise<string> {
  if (modeDemo) return (await simulation()).photoDemo(blob);
  const h = entetes(false);
  h["content-type"] = blob.type || "image/jpeg";
  const rep = await fetch(`${BASE}/photos?dossier=${encodeURIComponent(dossier)}`, { method: "POST", headers: h, body: blob });
  if (!rep.ok) throw await lireErreur(rep);
  const { url } = (await rep.json()) as { url: string };
  return url;
}

export async function statutServeur(): Promise<{ pin: boolean; anthropic: boolean; sms: "twilio" | "brevo" | null; entrant: boolean } | null> {
  if (modeDemo) return (await simulation()).STATUT_DEMO;
  try {
    const rep = await fetch(`${BASE}/statut`, { headers: CLE_PUBLIQUE ? { apikey: CLE_PUBLIQUE } : {} });
    if (!rep.ok) return null;
    return await rep.json();
  } catch {
    return null;
  }
}

/** Pages publiques (lien envoyé au client) : pas de PIN. */
export async function appelPublic<T>(chemin: string, params: Record<string, string>, corps?: unknown): Promise<T> {
  if (modeDemo) return (await simulation()).simulerPublic<T>(chemin, params, corps);
  const qs = new URLSearchParams(params).toString();
  const h: Record<string, string> = {};
  if (CLE_PUBLIQUE) h.apikey = CLE_PUBLIQUE;
  if (corps !== undefined) h["content-type"] = "application/json";
  const rep = await fetch(`${BASE}/public${chemin}${qs ? `?${qs}` : ""}`, {
    method: corps === undefined ? "GET" : "POST",
    headers: h,
    body: corps === undefined ? undefined : JSON.stringify(corps),
  });
  if (!rep.ok) throw await lireErreur(rep);
  return (await rep.json()) as T;
}
