// Messages clients : SMS réel (Brevo / Twilio via l'Edge Function), WhatsApp avec le message prêt, lien photo public.
// Un message n'est marqué « envoyé » que si le fournisseur SMS l'a accepté.

import type { CarteAtelier, Client, Donnees, Message } from "@shared/types.ts";
import { ETAPE_LIBELLE } from "@shared/types.ts";
import { appel, ErreurApi, modeDemo } from "./api";
import { quandParle } from "./format";
import { totalDevisTtc } from "./totaux";

export function urlPublique(reglagesUrl: string): string {
  return (reglagesUrl || window.location.origin).replace(/\/+$/, "");
}

export function lienLocal(url: string): boolean {
  if (modeDemo) return false;
  return /\/\/(localhost|127\.0\.0\.1|\[::1\]|192\.168\.|10\.)/.test(url);
}

export function lienPhoto(m: Pick<Message, "jeton">, base: string): string | null {
  return m.jeton ? `${base}/v/${m.jeton}` : null;
}

/** Texte final du SMS : le texte écrit par l'IA, plus le lien vers la photo s'il y en a une. */
export function texteSms(m: Pick<Message, "texte" | "photo_url" | "jeton">, base: string): string {
  const lien = m.photo_url ? lienPhoto(m, base) : null;
  return lien ? `${m.texte}\nPhoto : ${lien}` : m.texte;
}

/** SMS de rappel : texte de l'IA + lien de réservation + mention STOP (ajoutés par le code, toujours exacts). */
export function composerRappel(texte: string, lien: string): string {
  return `${texte}\nRéserver : ${lien}\nRépondez STOP pour ne plus recevoir nos rappels.`;
}

export function numeroInternational(tel: string): string {
  const c = tel.replace(/\D/g, "");
  if (c.startsWith("0") && c.length === 10) return `33${c.slice(1)}`;
  return c.replace(/^00/, "");
}

export function lienWhatsapp(tel: string, texte: string): string {
  return `https://wa.me/${numeroInternational(tel)}?text=${encodeURIComponent(texte)}`;
}

export async function envoyerSms(params: { telephone: string; texte: string; message_id?: string; rappel_id?: string }) {
  return await appel<{ ok: true; fournisseur: string; id: string; envoye_le: string }>("/sms/envoyer", params);
}

export function messageErreur(e: unknown): string {
  return e instanceof ErreurApi ? e.message : e instanceof Error ? e.message : "Erreur inconnue";
}

/** Partage natif (téléphone) : photo + texte vers WhatsApp, Messages… */
export async function partagerAvecPhoto(texte: string, photoUrl: string | null): Promise<boolean> {
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (!nav.share) return false;
  try {
    if (photoUrl) {
      const blob = await (await fetch(photoUrl)).blob();
      const fichier = new File([blob], "voiture.jpg", { type: blob.type || "image/jpeg" });
      if (nav.canShare?.({ files: [fichier] })) {
        await nav.share({ files: [fichier], text: texte });
        return true;
      }
    }
    await nav.share({ text: texte });
    return true;
  } catch {
    return false;
  }
}

/** Contexte envoyé à l'IA pour répondre à un client : uniquement les infos réelles de ses voitures. */
export function contexteReponse(client: Client, question: string, d: Pick<Donnees, "vehicules" | "atelier" | "devis" | "rendez_vous" | "messages" | "reglages">) {
  const vehicules = d.vehicules.filter((v) => v.client_id === client.id);
  const maintenant = Date.now();
  return {
    client: { civilite: client.civilite, prenom: client.prenom, nom: client.nom },
    voitures: vehicules.map((v) => {
      const c: CarteAtelier | undefined = d.atelier.find((x) => x.vehicule_id === v.id && x.etape !== "rendue");
      return {
        libelle: `${v.marque} ${v.modele}`,
        immatriculation: v.immatriculation,
        etape: c ? ETAPE_LIBELLE[c.etape] : null,
        travaux: c?.travaux ?? null,
        heure_promise: quandParle(c?.heure_promise ?? null),
        montant_estime_ttc: c?.montant_estime_ttc ?? null,
        mecanicien: c?.mecanicien ?? null,
      };
    }),
    devis: d.devis
      .filter((x) => x.client_id === client.id && x.statut !== "refuse")
      .map((x) => ({ numero: x.numero, titre: x.titre, statut: x.statut === "en_attente" ? "en attente de réponse" : x.statut, total_ttc: totalDevisTtc(x, d.reglages.tva_pct) })),
    rendez_vous: d.rendez_vous
      .filter((r) => r.client_id === client.id && new Date(r.debut).getTime() > maintenant && r.statut !== "annule")
      .map((r) => ({ quand: quandParle(r.debut) ?? r.debut, motif: r.motif, statut: r.statut })),
    historique: d.messages
      .filter((m) => m.client_id === client.id && m.canal !== "note")
      .sort((a, b) => a.cree_le.localeCompare(b.cree_le))
      .slice(-10)
      .map((m) => ({ sens: m.sens, texte: m.texte, quand: quandParle(m.cree_le) ?? "" })),
    question,
  };
}
