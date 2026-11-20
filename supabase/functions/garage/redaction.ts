// Routes de rédaction (claude-haiku-5-5) : message d'étape, réponse à un client, rappel.

import { exigerCleIA } from "../_shared/claude.ts";
import { lireReglages } from "../_shared/db.ts";
import { HttpError, lireJson, sse } from "../_shared/http.ts";
import {
  type CtxMessageEtape,
  type CtxRappel,
  type CtxReponse,
  type GarageCtx,
  genererReponse,
  redigerMessageEtape,
  redigerRappel,
} from "../_shared/redaction.ts";
import type { Reglages } from "../_shared/types.ts";

export function garageCtx(r: Reglages): GarageCtx {
  return {
    nom: r.garage.nom,
    telephone: r.garage.telephone,
    adresse: r.garage.adresse,
    ville: `${r.garage.code_postal} ${r.garage.ville}`,
    horaires: r.garage.horaires,
    patron: r.garage.patron,
  };
}

export async function messageEtape(req: Request): Promise<Response> {
  const ctx = await lireJson<Omit<CtxMessageEtape, "garage" | "signature" | "consigne">>(req);
  if (!ctx.etape || !ctx.client || !ctx.vehicule) throw new HttpError(400, "contexte", "Contexte du message incomplet.");
  exigerCleIA();
  return sse(async (envoyer) => {
    const reglages = await lireReglages();
    const texte = await redigerMessageEtape(
      { ...ctx, garage: garageCtx(reglages), signature: reglages.signature_sms, consigne: reglages.modeles_messages[ctx.etape] ?? "" },
      (t) => envoyer("texte", { t }),
    );
    envoyer("resultat", { texte });
  });
}

export async function reponseClient(req: Request): Promise<Response> {
  const ctx = await lireJson<Omit<CtxReponse, "garage" | "signature">>(req);
  if (!ctx.question?.trim()) throw new HttpError(400, "question", "Message du client vide.");
  exigerCleIA();
  return sse(async (envoyer) => {
    const reglages = await lireReglages();
    let annonce = false;
    const rep = await genererReponse({ ...ctx, garage: garageCtx(reglages), signature: reglages.signature_sms }, (t) => {
      if (!annonce) {
        annonce = true;
        envoyer("decision", { decision: "repondre" });
      }
      envoyer("texte", { t });
    });
    envoyer("resultat", rep);
  });
}

export async function rappel(req: Request): Promise<Response> {
  const ctx = await lireJson<Omit<CtxRappel, "garage" | "signature">>(req);
  if (!ctx.client || !ctx.vehicule) throw new HttpError(400, "contexte", "Contexte du rappel incomplet.");
  exigerCleIA();
  return sse(async (envoyer) => {
    const reglages = await lireReglages();
    const texte = await redigerRappel({ ...ctx, garage: garageCtx(reglages), signature: reglages.signature_sms }, (t) => envoyer("texte", { t }));
    envoyer("resultat", { texte });
  });
}
