// Lecture d'un procès-verbal de contrôle technique avec claude-sonnet-5-5 :
// en-tête → défaillances → réparations, envoyés ligne par ligne pour remplir le devis à l'écran.

import { decoupeurLignes, exigerCleIA, fluxTexte, imageBloc, lireLigneJson, SONNET } from "../_shared/claude.ts";
import { db, lireReglages, verifier } from "../_shared/db.ts";
import { HttpError, lireJson, sse } from "../_shared/http.ts";
import { chiffrerLigne, type LigneBrute, tarifsTexte } from "../_shared/tarifs.ts";
import type { Tarif } from "../_shared/types.ts";

function plusDeuxMois(iso: string): string | null {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1 + 2, +m[3]));
  return d.toISOString().slice(0, 10);
}

export async function pv(req: Request): Promise<Response> {
  const { image, media_type } = await lireJson<{ image: string; media_type: string }>(req);
  if (!image || image.length < 1000) throw new HttpError(400, "image", "Photo du PV manquante.");
  exigerCleIA();

  return sse(async (envoyer) => {
    const [reglages, tarifsBruts] = await Promise.all([lireReglages(), db().from("tarifs").select("*")]);
    const tarifs = (verifier(tarifsBruts, "Lecture des tarifs") as Tarif[]).map((t) => ({
      ...t,
      prix_achat_ht: Number(t.prix_achat_ht),
      temps_mo: t.temps_mo === null ? null : Number(t.temps_mo),
    }));

    let erreur: string | null = null;
    const lignes = decoupeurLignes((ligne) => {
      const o = lireLigneJson(ligne);
      if (!o) return;
      if (o.t === "erreur") {
        erreur = String(o.message ?? "document illisible");
        return;
      }
      if (o.t === "pv") {
        const date = typeof o.date_controle === "string" ? o.date_controle : null;
        let limite = typeof o.date_limite_contre_visite === "string" && /^\d{4}-\d{2}-\d{2}$/.test(o.date_limite_contre_visite) ? o.date_limite_contre_visite : null;
        let calculee = false;
        if (!limite && date && o.resultat !== "favorable") {
          limite = plusDeuxMois(date);
          calculee = limite !== null;
        }
        envoyer("pv", {
          centre: o.centre ?? null,
          date_controle: date,
          resultat: o.resultat ?? null,
          date_limite_contre_visite: limite,
          limite_calculee: calculee,
          immatriculation: o.immatriculation ?? null,
          vehicule: o.vehicule ?? null,
          km: typeof o.km === "number" ? o.km : null,
        });
        return;
      }
      if (o.t === "defaut") {
        const gravite = ["mineure", "majeure", "critique"].includes(String(o.gravite)) ? o.gravite : "majeure";
        envoyer("defaut", { code: o.code ?? "", libelle: o.libelle ?? "", gravite, localisation: o.localisation ?? null });
        return;
      }
      if (o.t === "reparation") {
        const brutes = Array.isArray(o.lignes) ? (o.lignes as LigneBrute[]) : [];
        const chiffrees = brutes.map((b) => chiffrerLigne(b, tarifs, reglages)).filter((l) => l !== null);
        envoyer("reparation", { code: o.code ?? "", travaux: o.travaux ?? "", lignes: chiffrees });
      }
    });

    await fluxTexte(
      SONNET,
      {
        max_tokens: 8000,
        output_config: { effort: "low" },
        system:
          "Tu es le chef d'atelier du Garage Marlot, garage automobile indépendant. Tu lis un procès-verbal de contrôle technique français et tu prépares le devis des réparations pour la contre-visite. Tu recopies ce qui est imprimé sans rien inventer, et tu proposes les réparations selon les règles de l'art.",
        messages: [
          {
            role: "user",
            content: [
              imageBloc(image, media_type),
              {
                type: "text",
                text: `Lis ce procès-verbal de contrôle technique, puis prépare le devis. Écris UNIQUEMENT des lignes JSON, une par ligne, sans texte autour et sans balise de code, dans cet ordre :

1) L'en-tête :
{"t":"pv","centre":"…","date_controle":"AAAA-MM-JJ","resultat":"favorable|defavorable|critique","date_limite_contre_visite":"AAAA-MM-JJ ou null si non imprimée","immatriculation":"…","vehicule":"marque modèle","km":nombre ou null}

2) Une ligne par défaillance, dans l'ordre du PV (mineures, majeures, critiques) :
{"t":"defaut","code":"…","libelle":"tel qu'écrit","gravite":"mineure|majeure|critique","localisation":"… ou null"}

3) Puis une ligne de réparation pour chaque défaillance majeure ou critique, et pour les mineures faciles à corriger :
{"t":"reparation","code":"code du défaut","travaux":"ce qu'il faut faire, en une phrase","lignes":[{"type":"piece","tarif_id":"id ou null","libelle":"…","quantite":1,"occasion_possible":false},{"type":"mo","libelle":"…","heures":0.8}]}
(type "forfait" avec tarif_id pour un forfait du tarif : réglage des projecteurs, géométrie, présentation à la contre-visite…)

Règles :
- Pièces : prends l'id du tarif du garage qui correspond. Si aucun ne correspond, tarif_id null et un libellé précis : le prix sera cherché, ne l'invente pas.
- Main-d'œuvre : temps barème du tarif quand il existe, sinon ton estimation habituelle.
- occasion_possible = true seulement pour une pièce qu'on peut proposer d'occasion : carrosserie amovible, optique, vitrage non collé, garnissage, pièce mécanique ou électronique hors freinage, direction, trains roulants et liaison au sol.
- Pas de doublon de pièce. Ajoute à la fin une réparation « présentation à la contre-visite » (forfait t-cv-accompagnement) si le résultat est défavorable ou critique.
- Si l'image n'est pas un PV de contrôle technique : une seule ligne {"t":"erreur","message":"…"}.
- Une mention « SPÉCIMEN » sur le document ne change rien.

Tarifs du garage (id | libellé | temps barème) :
${tarifsTexte(tarifs)}`,
              },
            ],
          },
        ],
      },
      (morceau) => lignes.pousser(morceau),
    );
    lignes.terminer();
    if (erreur) throw new HttpError(422, "pas_pv", `Ce n'est pas un PV de contrôle technique lisible : ${erreur}`);
    envoyer("resultat", { ok: true });
  });
}
