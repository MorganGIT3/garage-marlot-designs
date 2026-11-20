// Facture dictée : le mécano dit ce qu'il a fait, claude-sonnet-5-5 écrit les lignes au tarif du garage
// et signale les oublis probables.

import { decoupeurLignes, exigerCleIA, fluxTexte, lireLigneJson, SONNET } from "../_shared/claude.ts";
import { db, lireReglages, verifier } from "../_shared/db.ts";
import { HttpError, lireJson, sse } from "../_shared/http.ts";
import { chiffrerLigne, type LigneBrute, tarifsTexte } from "../_shared/tarifs.ts";
import type { Tarif } from "../_shared/types.ts";

interface Demande {
  dictee: string;
  vehicule: { marque: string; modele: string; motorisation: string | null; energie: string | null; kilometrage: number | null };
  client: { prenom: string; nom: string };
  mecanicien: string | null;
}

export async function facture(req: Request): Promise<Response> {
  const d = await lireJson<Demande>(req);
  if (!d.dictee || d.dictee.trim().length < 5) throw new HttpError(400, "dictee", "La dictée est vide : dis ce que tu as fait sur la voiture.");
  exigerCleIA();

  return sse(async (envoyer) => {
    const [reglages, tarifsBruts] = await Promise.all([lireReglages(), db().from("tarifs").select("*")]);
    const tarifs = (verifier(tarifsBruts, "Lecture des tarifs") as Tarif[]).map((t) => ({
      ...t,
      prix_achat_ht: Number(t.prix_achat_ht),
      temps_mo: t.temps_mo === null ? null : Number(t.temps_mo),
    }));

    const lignes = decoupeurLignes((ligne) => {
      const o = lireLigneJson(ligne);
      if (!o) return;
      if (o.t === "ligne") {
        const l = chiffrerLigne(o as LigneBrute, tarifs, reglages);
        if (l) envoyer("ligne", l);
      } else if (o.t === "oubli" && typeof o.message === "string") {
        const brutes = Array.isArray(o.lignes) ? (o.lignes as LigneBrute[]) : [];
        envoyer("oubli", { message: o.message, lignes: brutes.map((b) => chiffrerLigne(b, tarifs, reglages)).filter((l) => l !== null) });
      } else if (o.t === "titre" && typeof o.texte === "string") {
        envoyer("titre", { texte: o.texte });
      }
    });

    await fluxTexte(
      SONNET,
      {
        max_tokens: 8000,
        output_config: { effort: "low" },
        system:
          "Tu es l'assistant de facturation du Garage Marlot, garage automobile indépendant. Un mécano te dicte ce qu'il a fait ; tu écris la facture au tarif du garage et tu signales les oublis probables, comme un chef d'atelier attentif.",
        messages: [
          {
            role: "user",
            content: `Véhicule : ${d.vehicule.marque} ${d.vehicule.modele}${d.vehicule.motorisation ? ` — ${d.vehicule.motorisation}` : ""}${d.vehicule.energie ? ` (${d.vehicule.energie})` : ""}${d.vehicule.kilometrage ? ` — ${d.vehicule.kilometrage} km` : ""}
Client : ${d.client.prenom} ${d.client.nom}
Mécano : ${d.mecanicien ?? "non précisé"}
Dictée du mécano : « ${d.dictee.trim()} »

Écris UNIQUEMENT des lignes JSON, une par ligne, sans texte autour ni balise de code :
- Chaque pièce ou fourniture : {"t":"ligne","type":"piece","tarif_id":"id ou null","libelle":"…","quantite":nombre}
- Chaque forfait du tarif (vidange, révision, géométrie, diagnostic, montage pneu…) : {"t":"ligne","type":"forfait","tarif_id":"id"}
- La main-d'œuvre : {"t":"ligne","type":"mo","libelle":"…","heures":nombre}. Si le mécano a dit un temps, utilise exactement ce temps au total (réparti sur les travaux si besoin) ; sinon le temps barème du tarif.
- Chaque oubli probable : {"t":"oubli","message":"question courte au mécano, en le tutoyant","lignes":[lignes à ajouter si oui, même format sans le champ t]}
- Pour finir : {"t":"titre","texte":"titre court de la facture"}

Règles :
- Quantités réalistes : huile en litres selon le moteur (4,5 L si inconnu), une bougie par cylindre, pneus à l'unité.
- Pièce absente du tarif : tarif_id null et libellé précis ; le prix sera saisi par le garage, ne l'invente pas.
- Si un forfait du tarif inclut déjà la main-d'œuvre (temps barème), ne la compte pas une deuxième fois.
- Oublis typiques : disques sans plaquettes, vidange sans filtre à huile, distribution sans pompe à eau ni liquide de refroidissement, pneus sans montage-équilibrage, pièce de direction ou de suspension sans géométrie, plaquettes sans contrôle du liquide de frein. Ne signale que ce qui est vraisemblable d'après la dictée, 3 au maximum.

Tarifs du garage (id | libellé | temps barème) :
${tarifsTexte(tarifs)}`,
          },
        ],
      },
      (morceau) => lignes.pousser(morceau),
    );
    lignes.terminer();
    envoyer("resultat", { ok: true });
  });
}
