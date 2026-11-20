// Client Anthropic et helpers de streaming. Aucune clé ne quitte le serveur.
//  - claude-sonnet-5-5 : carte grise, PV de contrôle technique, recherche de pièces, factures.
//    Repli serveur activé (`fallbacks: "default"`, bêta server-side-fallback-2026-07-01) :
//    si un classifieur refuse la demande, l'API la relance sur un modèle de repli.
//  - claude-haiku-5-5 : messages courts (SMS d'atelier, réponses aux clients, rappels).
//    Pas de repli serveur pour Haiku : un refus est affiché tel quel.

import Anthropic from "npm:@anthropic-ai/sdk@1.5.0";
import { cleManquante, HttpError } from "./http.ts";

export const SONNET = "claude-sonnet-5-5";
export const HAIKU = "claude-haiku-5-5";
export const BETAS_SONNET = ["server-side-fallback-2026-07-01"];

export type ParamsStream = Parameters<Anthropic["beta"]["messages"]["stream"]>[0];
export type MessageFinal = Anthropic.Beta.Messages.BetaMessage;
export type BlocContenu = Anthropic.Beta.Messages.BetaContentBlock;
export type MessageParam = Anthropic.Beta.Messages.BetaMessageParam;
export type EvenementFlux = Anthropic.Beta.Messages.BetaRawMessageStreamEvent;

export { Anthropic };

export function anthropic(): Anthropic {
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) throw cleManquante("ANTHROPIC_API_KEY", "les fonctions IA");
  return new Anthropic({ apiKey, maxRetries: 2, timeout: 170_000 });
}

/** À appeler avant d'ouvrir un flux SSE : une clé absente renvoie tout de suite un 412 lisible. */
export function exigerCleIA(): void {
  if (!Deno.env.get("ANTHROPIC_API_KEY")) throw cleManquante("ANTHROPIC_API_KEY", "les fonctions IA");
}

export function verifierFin(message: { stop_reason: string | null }): void {
  if (message.stop_reason === "refusal") {
    throw new HttpError(422, "refus", "L'IA a refusé de traiter cette demande. Reformule-la ou réessaie.");
  }
}

/** Ouvre un flux Sonnet 5.5 (avec repli serveur) ou Haiku 5.5. */
export function ouvrirFlux(
  modele: typeof SONNET | typeof HAIKU,
  params: Omit<ParamsStream, "model" | "betas" | "fallbacks">,
  signal?: AbortSignal,
) {
  const client = anthropic();
  if (modele === SONNET) {
    return client.beta.messages.stream({ ...params, model: SONNET, betas: BETAS_SONNET, fallbacks: "default" }, { signal });
  }
  return client.beta.messages.stream({ ...params, model: HAIKU }, { signal });
}

/** Stream simple : relaie le texte au fil de l'eau, renvoie le message final (refus vérifié). */
export async function fluxTexte(
  modele: typeof SONNET | typeof HAIKU,
  params: Omit<ParamsStream, "model" | "betas" | "fallbacks">,
  surTexte: (morceau: string) => void,
  signal?: AbortSignal,
): Promise<MessageFinal> {
  const flux = ouvrirFlux(modele, params, signal);
  for await (const ev of flux) {
    if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") surTexte(ev.delta.text);
  }
  const final = await flux.finalMessage();
  verifierFin(final);
  return final;
}

/**
 * Découpe un flux de texte en lignes complètes (pour les formats « clé: valeur » et NDJSON) :
 * chaque ligne est traitée dès que le modèle l'a terminée, ce qui permet de remplir l'écran au fil de l'eau.
 */
export function decoupeurLignes(surLigne: (ligne: string) => void) {
  let tampon = "";
  return {
    pousser(morceau: string) {
      tampon += morceau;
      let i = tampon.indexOf("\n");
      while (i >= 0) {
        const ligne = tampon.slice(0, i).trim();
        tampon = tampon.slice(i + 1);
        if (ligne) surLigne(ligne);
        i = tampon.indexOf("\n");
      }
    },
    terminer() {
      const ligne = tampon.trim();
      tampon = "";
      if (ligne) surLigne(ligne);
    },
  };
}

/** Parse une ligne JSON tolérante aux balises de code éventuelles. */
export function lireLigneJson(ligne: string): Record<string, unknown> | null {
  const propre = ligne.replace(/^```(json)?/, "").replace(/```$/, "").trim();
  if (!propre.startsWith("{")) return null;
  try {
    return JSON.parse(propre) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function texteFinal(message: MessageFinal): string {
  return message.content
    .filter((b): b is Anthropic.Beta.Messages.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
}

export function imageBloc(base64: string, mediaType: string): Anthropic.Beta.Messages.BetaImageBlockParam {
  const type = (["image/jpeg", "image/png", "image/webp", "image/gif"].includes(mediaType) ? mediaType : "image/jpeg") as
    | "image/jpeg"
    | "image/png"
    | "image/webp"
    | "image/gif";
  return { type: "image", source: { type: "base64", media_type: type, data: base64 } };
}

export function dateDuJour(): string {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(
    new Date(),
  );
}

export function heureParisCourte(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" }).format(d);
}
