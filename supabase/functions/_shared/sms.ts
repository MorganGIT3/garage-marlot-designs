// Envoi de SMS via Twilio ou Brevo. Un SMS n'est « envoyé » que si le fournisseur l'a accepté.
// Secrets :
//   Twilio : TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, et TWILIO_FROM (numéro +33…) ou TWILIO_MESSAGING_SERVICE_SID
//   Brevo  : BREVO_API_KEY (+ SMS_EXPEDITEUR, 11 caractères max, par défaut « Marlot »)
//   SMS_FOURNISSEUR=twilio|brevo pour forcer le choix si les deux sont configurés.

import { HttpError } from "./http.ts";

export type Fournisseur = "twilio" | "brevo";

function twilioPret(): boolean {
  return Boolean(
    Deno.env.get("TWILIO_ACCOUNT_SID") &&
      Deno.env.get("TWILIO_AUTH_TOKEN") &&
      (Deno.env.get("TWILIO_FROM") || Deno.env.get("TWILIO_MESSAGING_SERVICE_SID")),
  );
}

export function fournisseurSms(): Fournisseur | null {
  const force = Deno.env.get("SMS_FOURNISSEUR")?.toLowerCase();
  if (force === "twilio" && twilioPret()) return "twilio";
  if (force === "brevo" && Deno.env.get("BREVO_API_KEY")) return "brevo";
  if (twilioPret()) return "twilio";
  if (Deno.env.get("BREVO_API_KEY")) return "brevo";
  return null;
}

/** « 06 39 98 10 23 » → « +33639981023 ». */
export function versE164(telephone: string): string {
  const chiffres = telephone.replace(/[^\d+]/g, "");
  if (chiffres.startsWith("+")) return chiffres;
  if (chiffres.startsWith("00")) return `+${chiffres.slice(2)}`;
  if (chiffres.startsWith("0") && chiffres.length === 10) return `+33${chiffres.slice(1)}`;
  if (chiffres.startsWith("33")) return `+${chiffres}`;
  return `+${chiffres}`;
}

export function memeNumero(a: string, b: string): boolean {
  return versE164(a) === versE164(b);
}

export interface ResultatEnvoi {
  fournisseur: Fournisseur;
  id: string;
}

export async function envoyerSms(telephone: string, texte: string): Promise<ResultatEnvoi> {
  const fournisseur = fournisseurSms();
  if (!fournisseur) {
    throw new HttpError(412, "cle_manquante", "Ajoute ta clé BREVO_API_KEY ou tes identifiants Twilio dans les secrets Supabase pour activer l'envoi de SMS.", {
      cle: "BREVO_API_KEY ou TWILIO_ACCOUNT_SID",
    });
  }
  const numero = versE164(telephone);

  if (fournisseur === "twilio") {
    const sid = Deno.env.get("TWILIO_ACCOUNT_SID")!;
    const jeton = Deno.env.get("TWILIO_AUTH_TOKEN")!;
    const corps = new URLSearchParams({ To: numero, Body: texte });
    const service = Deno.env.get("TWILIO_MESSAGING_SERVICE_SID");
    if (service) corps.set("MessagingServiceSid", service);
    else corps.set("From", Deno.env.get("TWILIO_FROM")!);
    const rep = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${btoa(`${sid}:${jeton}`)}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: corps,
    });
    const donnees = (await rep.json().catch(() => ({}))) as { sid?: string; message?: string; code?: number };
    if (!rep.ok || !donnees.sid) {
      throw new HttpError(502, "sms_refuse", `Twilio a refusé le SMS : ${donnees.message ?? rep.statusText}`);
    }
    return { fournisseur, id: donnees.sid };
  }

  const rep = await fetch("https://api.brevo.com/v3/transactionalSMS/send", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": Deno.env.get("BREVO_API_KEY")!,
    },
    body: JSON.stringify({
      sender: (Deno.env.get("SMS_EXPEDITEUR") ?? "Marlot").slice(0, 11),
      recipient: numero.replace("+", ""),
      content: texte,
      type: "transactional",
      unicodeEnabled: true,
      tag: "garage-marlot",
    }),
  });
  const donnees = (await rep.json().catch(() => ({}))) as { messageId?: number | string; message?: string };
  if (!rep.ok || donnees.messageId === undefined) {
    throw new HttpError(502, "sms_refuse", `Brevo a refusé le SMS : ${donnees.message ?? rep.statusText}`);
  }
  return { fournisseur, id: String(donnees.messageId) };
}
