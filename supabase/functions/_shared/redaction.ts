// Rédaction des messages courts avec claude-haiku-5-5 : SMS d'étape d'atelier, réponses aux clients, rappels.
// L'IA n'écrit que le corps du message ; les liens (photo, réservation) et la mention STOP sont ajoutés
// par le code, pour qu'ils soient toujours exacts.

import { fluxTexte, HAIKU, texteFinal } from "./claude.ts";
import type { Etape } from "./types.ts";
import { ETAPE_LIBELLE } from "./types.ts";

export interface GarageCtx {
  nom: string;
  telephone: string;
  adresse: string;
  ville: string;
  horaires: string;
  patron: string;
}

const REGLES_SMS = `Règles d'écriture :
- Français simple et chaleureux, vouvoiement, phrases courtes. Pas de jargon, pas de majuscules criardes, un emoji au maximum.
- Tu n'utilises QUE les informations fournies. Tu n'inventes jamais un prix, une heure, un délai, un diagnostic ni une disponibilité.
- Si une information n'est pas fournie (montant, heure…), tu n'en parles pas.
- Pas de lien, pas d'URL, pas de numéro de téléphone inventé : le code les ajoute si besoin.
- Tu réponds uniquement avec le texte du SMS, sans guillemets ni commentaire.`;

// ---------------------------------------------------------------- message d'étape (atelier)

export interface CtxMessageEtape {
  garage: GarageCtx;
  signature: string;
  etape: Etape;
  consigne: string;
  client: { civilite: string | null; prenom: string; nom: string };
  vehicule: { marque: string; modele: string; couleur: string };
  travaux: string;
  heure_promise: string | null;
  montant_estime_ttc: number | null;
  mecanicien: string | null;
  avec_photo: boolean;
}

export async function redigerMessageEtape(ctx: CtxMessageEtape, surTexte: (t: string) => void): Promise<string> {
  const infos = [
    `Garage : ${ctx.garage.nom} — ${ctx.garage.adresse}, ${ctx.garage.ville} — horaires : ${ctx.garage.horaires}`,
    `Client : ${ctx.client.civilite ?? ""} ${ctx.client.prenom} ${ctx.client.nom}`.trim(),
    `Voiture : ${ctx.vehicule.marque} ${ctx.vehicule.modele} (${ctx.vehicule.couleur})`,
    `Nouvelle étape : ${ETAPE_LIBELLE[ctx.etape]}`,
    `Travaux : ${ctx.travaux}`,
    ctx.heure_promise ? `Heure prévue : ${ctx.heure_promise}` : "Heure prévue : non communiquée",
    ctx.montant_estime_ttc !== null ? `Montant prévu : ${ctx.montant_estime_ttc.toFixed(2).replace(".", ",")} € TTC` : "Montant : non communiqué",
    ctx.mecanicien ? `Mécanicien : ${ctx.mecanicien}` : null,
    ctx.avec_photo ? "Une photo de la voiture est jointe au message (le code ajoute le lien)." : null,
    `Consigne du garage pour cette étape : ${ctx.consigne}`,
    `Signature à mettre à la fin : « ${ctx.signature} »`,
  ]
    .filter(Boolean)
    .join("\n");

  const final = await fluxTexte(
    HAIKU,
    {
      max_tokens: 1024,
      output_config: { effort: "low" },
      system: `Tu écris les SMS que le ${ctx.garage.nom}, garage automobile indépendant, envoie à ses clients quand leur voiture change d'étape à l'atelier.
Commence par « Bonjour ${ctx.client.prenom}, ». Appelle la voiture par son modèle (« votre ${ctx.vehicule.modele} »). 280 caractères maximum, signature comprise.
${REGLES_SMS}`,
      messages: [{ role: "user", content: infos }],
    },
    surTexte,
  );
  return texteFinal(final).trim();
}

// ---------------------------------------------------------------- rappel d'entretien

export interface CtxRappel {
  garage: GarageCtx;
  signature: string;
  client: { civilite: string | null; prenom: string; nom: string };
  vehicule: { marque: string; modele: string; immatriculation: string };
  motif: "revision" | "ct";
  echeance: string;
  raison: string;
}

export async function redigerRappel(ctx: CtxRappel, surTexte: (t: string) => void): Promise<string> {
  const infos = [
    `Garage : ${ctx.garage.nom} — ${ctx.garage.ville}`,
    `Client : ${ctx.client.prenom} ${ctx.client.nom}`,
    `Voiture : ${ctx.vehicule.marque} ${ctx.vehicule.modele} (${ctx.vehicule.immatriculation})`,
    `Objet : ${ctx.motif === "ct" ? "contrôle technique à faire" : "révision à faire"}`,
    `Échéance : ${ctx.echeance}`,
    `Pourquoi : ${ctx.raison}`,
    `Signature : « ${ctx.signature} »`,
  ].join("\n");

  const final = await fluxTexte(
    HAIKU,
    {
      max_tokens: 1024,
      output_config: { effort: "low" },
      system: `Tu écris un SMS de rappel d'entretien pour le ${ctx.garage.nom}. Commence par « Bonjour ${ctx.client.prenom}, ».
Dis ce qui arrive à échéance et quand, en une ou deux phrases, puis propose de prendre rendez-vous (le lien de réservation et la mention STOP sont ajoutés automatiquement après ton texte : ne les écris pas). 220 caractères maximum, signature comprise.
Pour un contrôle technique, propose un pré-contrôle au garage avant le passage au centre.
${REGLES_SMS}`,
      messages: [{ role: "user", content: infos }],
    },
    surTexte,
  );
  return texteFinal(final).trim();
}

export function composerRappel(texte: string, lien: string): string {
  return `${texte}\nRéserver : ${lien}\nRépondez STOP pour ne plus recevoir nos rappels.`;
}

// ---------------------------------------------------------------- réponse à un client

export interface CtxReponse {
  garage: GarageCtx;
  signature: string;
  client: { civilite: string | null; prenom: string; nom: string };
  voitures: {
    libelle: string;
    immatriculation: string;
    etape: string | null;
    travaux: string | null;
    heure_promise: string | null;
    montant_estime_ttc: number | null;
    mecanicien: string | null;
  }[];
  devis: { numero: string; titre: string; statut: string; total_ttc: number }[];
  rendez_vous: { quand: string; motif: string; statut: string }[];
  historique: { sens: "sortant" | "entrant"; texte: string; quand: string }[];
  question: string;
}

export interface Reponse {
  decision: "repondre" | "transferer";
  texte: string;
  raison: string;
}

export async function genererReponse(ctx: CtxReponse, surTexte: (t: string) => void = () => {}): Promise<Reponse> {
  const voitures = ctx.voitures.length
    ? ctx.voitures
        .map(
          (v) =>
            `- ${v.libelle} (${v.immatriculation}) : ${v.etape ? `à l'atelier, étape « ${v.etape} »` : "pas à l'atelier en ce moment"}` +
            (v.travaux ? ` ; travaux : ${v.travaux}` : "") +
            (v.heure_promise ? ` ; prête prévue : ${v.heure_promise}` : "") +
            (v.montant_estime_ttc !== null ? ` ; montant prévu : ${v.montant_estime_ttc.toFixed(2).replace(".", ",")} € TTC` : " ; montant : non communiqué") +
            (v.mecanicien ? ` ; mécanicien : ${v.mecanicien}` : ""),
        )
        .join("\n")
    : "- aucune voiture connue";
  const devis = ctx.devis.length
    ? ctx.devis.map((d) => `- ${d.numero} « ${d.titre} » : ${d.statut}, ${d.total_ttc.toFixed(2).replace(".", ",")} € TTC`).join("\n")
    : "- aucun";
  const rdv = ctx.rendez_vous.length ? ctx.rendez_vous.map((r) => `- ${r.quand} : ${r.motif} (${r.statut})`).join("\n") : "- aucun";
  const histo = ctx.historique.length
    ? ctx.historique.map((m) => `${m.sens === "entrant" ? "Client" : "Garage"} (${m.quand}) : ${m.texte}`).join("\n")
    : "(pas d'échange avant)";

  const contexte = `Garage : ${ctx.garage.nom}, ${ctx.garage.adresse}, ${ctx.garage.ville}. Horaires : ${ctx.garage.horaires}. Patron : ${ctx.garage.patron}.
Client : ${ctx.client.prenom} ${ctx.client.nom}
Voitures du client :
${voitures}
Devis :
${devis}
Rendez-vous :
${rdv}
Derniers échanges :
${histo}

Nouveau message du client : « ${ctx.question} »`;

  let decision: Reponse["decision"] | null = null;
  let raison = "";
  let entete = "";
  let corps = "";
  const final = await fluxTexte(
    HAIKU,
    {
      max_tokens: 1024,
      output_config: { effort: "low" },
      system: `Tu réponds aux SMS des clients du ${ctx.garage.nom}, garage automobile indépendant, au nom de l'atelier.
Tu réponds seulement si les informations fournies suffisent : état de la voiture, travaux, heure prévue, montant prévu, devis, rendez-vous, horaires, adresse.
Tu passes la main au patron (${ctx.garage.patron}) si : l'information demandée n'est pas fournie, il faut une décision (remise, geste commercial, garantie, nouveau rendez-vous, changement de travaux), le client est mécontent ou inquiet, ou tu as le moindre doute.
${REGLES_SMS}
Format de sortie obligatoire :
- 1re ligne : REPONDRE   ou   TRANSFERER: <raison en quelques mots, pour le patron>
- Si REPONDRE : à partir de la 2e ligne, le SMS à envoyer au client (2 phrases maximum, signé « ${ctx.signature} »).
- Si TRANSFERER : rien après la 1re ligne.`,
      messages: [{ role: "user", content: contexte }],
    },
    (morceau) => {
      if (decision === null) {
        entete += morceau;
        const i = entete.indexOf("\n");
        if (i < 0) return;
        const premiere = entete.slice(0, i).trim();
        const reste = entete.slice(i + 1);
        if (/^TRANSF/i.test(premiere)) {
          decision = "transferer";
          raison = premiere.replace(/^TRANSF[ÉE]RER\s*:?\s*/i, "").trim();
        } else {
          decision = "repondre";
        }
        if (decision === "repondre" && reste) {
          corps += reste;
          surTexte(reste);
        }
        return;
      }
      if (decision === "repondre") {
        corps += morceau;
        surTexte(morceau);
      }
    },
  );

  if (decision === null) {
    // Réponse sur une seule ligne : on relit le texte final.
    const brut = texteFinal(final).trim();
    if (/^TRANSF/i.test(brut)) return { decision: "transferer", texte: "", raison: brut.replace(/^TRANSF[ÉE]RER\s*:?\s*/i, "").trim() };
    return { decision: "repondre", texte: brut.replace(/^REPONDRE\s*/i, "").trim(), raison: "" };
  }
  return { decision, texte: corps.trim(), raison: raison || "Question à traiter par le patron" };
}
