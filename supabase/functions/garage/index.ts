// Edge Function « garage » : point d'entrée unique du front.
// Toutes les routes exigent l'en-tête x-garage-pin (secret GARAGE_PIN), sauf /statut et /public/*.

import { CORS, HttpError, json, reponseErreur, verifierPin } from "../_shared/http.ts";
import { fournisseurSms } from "../_shared/sms.ts";
import { carteGrise } from "./carte-grise.ts";
import { charger, enregistrer, enregistrerReglages, lireTable, reinitialiser, supprimer, televerserPhoto } from "./donnees.ts";
import { facture } from "./facture.ts";
import { pieces } from "./pieces.ts";
import { messagePublic, rappelPublic, reserverPublic, stopPublic } from "./public.ts";
import { pv } from "./pv.ts";
import { messageEtape, rappel, reponseClient } from "./redaction.ts";
import { sms } from "./sms.ts";

function statut(): Response {
  return json({
    pin: Boolean(Deno.env.get("GARAGE_PIN")),
    anthropic: Boolean(Deno.env.get("ANTHROPIC_API_KEY")),
    sms: fournisseurSms(),
    entrant: Boolean(Deno.env.get("TWILIO_AUTH_TOKEN")),
    version: "1.0.0",
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const url = new URL(req.url);
  const chemin = url.pathname.replace(/^.*?\/garage(?=\/|$)/, "") || "/";

  try {
    if (req.method === "GET" && chemin === "/statut") return statut();
    if (chemin.startsWith("/public/")) {
      const jeton = url.searchParams.get("jeton") ?? "";
      if (req.method === "GET" && chemin === "/public/message") return await messagePublic(jeton);
      if (req.method === "GET" && chemin === "/public/rappel") return await rappelPublic(jeton);
      if (req.method === "POST" && chemin === "/public/rappel") return await reserverPublic(req);
      if (req.method === "POST" && chemin === "/public/stop") return await stopPublic(req);
      throw new HttpError(404, "route", "Page introuvable.");
    }

    await verifierPin(req);

    switch (`${req.method} ${chemin}`) {
      case "POST /pin":
        return json({ ok: true });
      case "POST /donnees/charger":
        return await charger();
      case "POST /donnees/table":
        return await lireTable(req);
      case "POST /donnees/enregistrer":
        return await enregistrer(req);
      case "POST /donnees/supprimer":
        return await supprimer(req);
      case "POST /donnees/reglages":
        return await enregistrerReglages(req);
      case "POST /donnees/reinitialiser":
        return await reinitialiser();
      case "POST /photos":
        return await televerserPhoto(req);
      case "POST /ia/carte-grise":
        return await carteGrise(req);
      case "POST /ia/pieces":
        return await pieces(req);
      case "POST /ia/pv":
        return await pv(req);
      case "POST /ia/facture":
        return await facture(req);
      case "POST /ia/message":
        return await messageEtape(req);
      case "POST /ia/reponse":
        return await reponseClient(req);
      case "POST /ia/rappel":
        return await rappel(req);
      case "POST /sms/envoyer":
        return await sms(req);
    }
    throw new HttpError(404, "route", `Route inconnue : ${req.method} ${chemin}`);
  } catch (e) {
    return reponseErreur(e);
  }
});
