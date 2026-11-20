// Envoi d'un SMS (message d'atelier ou rappel) et mise à jour de son statut en base.

import { db } from "../_shared/db.ts";
import { HttpError, json, lireJson, versErreur } from "../_shared/http.ts";
import { envoyerSms } from "../_shared/sms.ts";

interface Demande {
  telephone: string;
  texte: string;
  message_id?: string | null;
  rappel_id?: string | null;
}

export async function sms(req: Request): Promise<Response> {
  const d = await lireJson<Demande>(req);
  if (!d.telephone || !d.texte?.trim()) throw new HttpError(400, "sms", "Numéro ou texte manquant.");
  const table = d.message_id ? "messages" : d.rappel_id ? "rappels" : null;
  const id = d.message_id ?? d.rappel_id ?? null;

  try {
    const res = await envoyerSms(d.telephone, d.texte.trim());
    const maintenant = new Date().toISOString();
    if (table && id) {
      const maj =
        table === "messages"
          ? { statut: "envoye", canal: "sms", fournisseur: res.fournisseur, fournisseur_id: res.id, erreur: null }
          : { statut: "envoye", canal: "sms", envoye_le: maintenant, erreur: null };
      const r = await db().from(table).update(maj).eq("id", id);
      if (r.error) console.error(r.error);
    }
    return json({ ok: true, fournisseur: res.fournisseur, id: res.id, envoye_le: maintenant });
  } catch (e) {
    const err = versErreur(e);
    if (table && id && err.code !== "cle_manquante") {
      const r = await db().from(table).update({ statut: "echec", erreur: err.message }).eq("id", id);
      if (r.error) console.error(r.error);
    }
    throw e;
  }
}
