// Mode démo : messages aux clients, réponses et rappels écrits « en direct » à partir des infos de la voiture.

import type { Etape } from "@shared/types.ts";
import { useDonnees } from "@/store/donnees";
import { ecrire, normaliser, pause, type Emettre } from "./outils";

function signature() {
  return useDonnees.getState().reglages.signature_sms;
}

function euroTexte(n: number) {
  return `${n.toFixed(2).replace(".", ",")} €`;
}

/** « aujourd'hui à 17 h » → « dès 17 h » ; « demain à 12 h » → « demain à partir de 12 h ». */
function heureDouce(quand: string | null): string | null {
  if (!quand) return null;
  if (quand.startsWith("aujourd'hui à ")) return `dès ${quand.slice("aujourd'hui à ".length)}`;
  if (quand.startsWith("demain à ")) return `demain à partir de ${quand.slice("demain à ".length)}`;
  return quand;
}

export async function simulerMessage(
  c: {
    etape: Etape;
    client: { prenom: string };
    vehicule: { modele: string };
    travaux: string;
    heure_promise: string | null;
    montant_estime_ttc: number | null;
    mecanicien: string | null;
  },
  emettre: Emettre,
  signal?: AbortSignal,
) {
  const p = c.client.prenom;
  const m = c.vehicule.modele;
  const h = heureDouce(c.heure_promise);
  const travaux = c.travaux.charAt(0).toLowerCase() + c.travaux.slice(1);
  const textes: Record<Etape, string> = {
    arrivee: `Bonjour ${p}, votre ${m} est bien arrivée au garage. On vous tient au courant dès que le diagnostic est fait. ${signature()}`,
    diagnostic: `Bonjour ${p}, ${c.mecanicien ?? "le mécano"} fait le diagnostic de votre ${m} (${travaux}). Je vous envoie le devis dès qu'on y voit clair. ${signature()}`,
    attente_piece: `Bonjour ${p}, la pièce pour votre ${m} est commandée. On vous prévient dès qu'elle arrive pour finir la réparation. ${signature()}`,
    reparation: `Bonjour ${p}, on s'occupe de votre ${m} en ce moment${h ? ` : elle sera prête ${c.heure_promise}` : ""}. ${signature()}`,
    prete: `Bonjour ${p}, votre ${m} est prête ! Vous pouvez passer la récupérer ${h ?? "quand vous voulez"}${c.montant_estime_ttc ? `. Montant : ${euroTexte(c.montant_estime_ttc)} TTC` : ""}. À tout à l'heure ! ${signature()}`,
    rendue: `Merci ${p} pour votre confiance ! Bonne route avec votre ${m}. On vous rappellera pour la prochaine révision. ${signature()}`,
  };
  await pause(900, signal);
  const texte = textes[c.etape];
  await ecrire(texte, emettre, signal);
  emettre("resultat", { texte });
}

export async function simulerReponse(
  c: {
    client: { prenom: string };
    voitures: { libelle: string; etape: string | null; travaux: string | null; heure_promise: string | null; montant_estime_ttc: number | null; mecanicien: string | null }[];
    question: string;
  },
  emettre: Emettre,
  signal?: AbortSignal,
) {
  const q = normaliser(c.question);
  const v = c.voitures.find((x) => x.etape) ?? c.voitures[0] ?? null;
  const modele = v?.libelle.split(" ").slice(1).join(" ") || "voiture";
  const p = c.client.prenom;
  let texte: string | null = null;
  let raison = "";

  if (/(prete|pret|fini|termine|recuper|terminee)/.test(q)) {
    if (v?.etape === "Prête") texte = `Oui ${p}, votre ${modele} est prête : vous pouvez passer dès maintenant. ${signature()}`;
    else if (v?.heure_promise)
      texte = `Pas encore ${p} : ${v.mecanicien ?? "on"} termine ${v.travaux ? v.travaux.charAt(0).toLowerCase() + v.travaux.slice(1) : "les travaux"}. Elle sera prête ${v.heure_promise}. ${signature()}`;
    else raison = "Le client demande quand sa voiture sera prête (pas d'heure prévue).";
  } else if (/(combien|prix|cout|tarif|cher|montant|facture|payer)/.test(q)) {
    if (v?.montant_estime_ttc) texte = `Le montant prévu est de ${euroTexte(v.montant_estime_ttc)} TTC${v.travaux ? ` pour : ${v.travaux.charAt(0).toLowerCase() + v.travaux.slice(1)}` : ""}. ${signature()}`;
    else raison = "Le client demande un prix : pas encore de devis chiffré.";
  } else if (/(quand|heure|demain|ce soir|aujourd)/.test(q)) {
    if (v?.heure_promise) texte = `Votre ${modele} sera prête ${v.heure_promise}. On vous envoie un message dès que c'est bon. ${signature()}`;
    else raison = "Le client demande un délai : à confirmer par le patron.";
  } else {
    raison = `Question à traiter : « ${c.question.trim()} »`;
  }

  await pause(1100, signal);
  if (texte) {
    emettre("decision", { decision: "repondre" });
    await ecrire(texte, emettre, signal);
    emettre("resultat", { decision: "repondre", texte, raison: "" });
  } else {
    emettre("resultat", { decision: "transferer", texte: "", raison });
  }
}

export async function simulerRappel(
  c: { client: { prenom: string }; vehicule: { modele: string }; motif: "revision" | "ct"; echeance: string },
  emettre: Emettre,
  signal?: AbortSignal,
) {
  const texte =
    c.motif === "ct"
      ? `Bonjour ${c.client.prenom}, le contrôle technique de votre ${c.vehicule.modele} est à faire avant le ${c.echeance}. On vous fait un pré-contrôle au garage avant ? ${signature()}`
      : `Bonjour ${c.client.prenom}, la révision de votre ${c.vehicule.modele} arrive à échéance (${c.echeance}). On vous réserve un créneau ? ${signature()}`;
  await pause(500, signal);
  await ecrire(texte, emettre, signal, 1.6);
  emettre("resultat", { texte });
}
