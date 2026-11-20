// Mode démo : la dictée du mécano devient une facture au tarif du garage, avec les oublis signalés.

import type { Ligne } from "@shared/types.ts";
import { useDonnees } from "@/store/donnees";
import { chiffrer, normaliser, pause, type Emettre } from "./outils";

type Brute = Parameters<typeof chiffrer>[0];

const NOMBRES: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6 };

/** « une heure trente », « 1 h 30 », « deux heures », « 45 minutes », « une heure et demie »… */
function duree(t: string): number | null {
  let m = t.match(/(\d+)\s*(?:h|heures?)\s*(\d{1,2})?/);
  if (m) return Number(m[1]) + (m[2] ? Number(m[2]) / 60 : 0);
  m = t.match(/\b(une|un|deux|trois|quatre|cinq)\s+heures?(?:\s+(et\s+demie|et\s+quart|trente|quinze|quarante-cinq|quarante cinq|\d{1,2}))?/);
  if (m) {
    let h = NOMBRES[m[1]] ?? 1;
    const s = m[2] ?? "";
    if (/demie|trente|30/.test(s)) h += 0.5;
    else if (/quart|quinze|15/.test(s)) h += 0.25;
    else if (/quarante|45/.test(s)) h += 0.75;
    return h;
  }
  if (/trois quarts? d.?heure/.test(t)) return 0.75;
  if (/demi.?heure/.test(t)) return 0.5;
  m = t.match(/(\d+)\s*(?:min|minutes)/);
  if (m) return Number(m[1]) / 60;
  return null;
}

function quantite(t: string, mot: RegExp, defaut: number): number {
  const m = t.match(new RegExp(`(\\d+|une|un|deux|trois|quatre)\\s+${mot.source}`));
  if (!m) return defaut;
  return Number(m[1]) || NOMBRES[m[1]] || defaut;
}

export async function simulerFacture(
  c: { dictee: string; vehicule: { energie: string | null; motorisation: string | null } },
  emettre: Emettre,
  signal?: AbortSignal,
) {
  const { tarifs, reglages } = useDonnees.getState();
  const t = normaliser(c.dictee);
  const hybride = /hybride/i.test(c.vehicule.energie ?? "");
  const essence = /essence|hybride/i.test(c.vehicule.energie ?? "");
  const lignes: Brute[] = [];
  const faits = new Set<string>();
  const ajouter = (b: Brute, cle: string) => {
    lignes.push(b);
    faits.add(cle);
  };
  const arriere = /arriere/.test(t) && !/avant/.test(t);

  if (/revision/.test(t)) ajouter({ type: "forfait", tarif_id: "t-revision" }, "revision");
  if (/disque/.test(t)) ajouter({ type: "piece", tarif_id: arriere ? "t-disques-ar" : "t-disques-av" }, "disques");
  if (/plaquette/.test(t)) ajouter({ type: "piece", tarif_id: arriere ? "t-plaquettes-ar" : "t-plaquettes-av" }, "plaquettes");
  if (/vidange|huile/.test(t)) ajouter({ type: "piece", tarif_id: hybride ? "t-huile-0w20" : "t-huile-5w30", quantite: 4.5 }, "vidange");
  if (/vidange/.test(t)) ajouter({ type: "forfait", tarif_id: "t-vidange" }, "vidange-mo");
  if (/filtre a huile|filtre huile|filtres/.test(t)) ajouter({ type: "piece", tarif_id: "t-filtre-huile" }, "filtre-huile");
  if (/filtre a air|filtres/.test(t)) ajouter({ type: "piece", tarif_id: "t-filtre-air" }, "filtre-air");
  if (/habitacle|pollen/.test(t)) ajouter({ type: "piece", tarif_id: "t-filtre-habitacle" }, "habitacle");
  if (/gazole|gasoil|carburant/.test(t)) ajouter({ type: "piece", tarif_id: "t-filtre-gazole" }, "gazole");
  if (/bougie/.test(t) && essence) ajouter({ type: "piece", tarif_id: "t-bougies", quantite: quantite(t, /bougies?/, 4) }, "bougies");
  if (/pneu/.test(t)) {
    const n = quantite(t, /pneus?/, /quatre|4 pneus|les pneus/.test(t) ? 4 : 2);
    ajouter({ type: "piece", tarif_id: "t-pneu-205", quantite: n }, "pneus");
    for (let i = 0; i < n; i++) lignes.push({ type: "forfait", tarif_id: "t-montage-pneu" });
  }
  if (/geometrie|parallelisme/.test(t)) ajouter({ type: "forfait", tarif_id: "t-geometrie" }, "geometrie");
  if (/batterie/.test(t)) ajouter({ type: "piece", tarif_id: /diesel/i.test(c.vehicule.energie ?? "") ? "t-batterie-agm" : "t-batterie-60" }, "batterie");
  if (/distribution/.test(t)) ajouter({ type: "piece", tarif_id: "t-kit-distri" }, "distribution");
  if (/embrayage/.test(t)) ajouter({ type: "piece", tarif_id: "t-kit-embrayage" }, "embrayage");
  if (/amortisseur/.test(t)) ajouter({ type: "piece", tarif_id: arriere ? "t-amortisseurs-ar" : "t-amortisseurs-av" }, "amortisseurs");
  if (/biellette/.test(t)) ajouter({ type: "piece", tarif_id: "t-biellette", quantite: 2 }, "biellettes");
  if (/balai|essuie/.test(t)) ajouter({ type: "piece", tarif_id: "t-balais" }, "balais");
  if (/ampoule/.test(t)) ajouter({ type: "piece", tarif_id: "t-ampoule-h7", quantite: quantite(t, /ampoules?/, 1) }, "ampoule");
  if (/liquide de frein|purge/.test(t)) ajouter({ type: "piece", tarif_id: "t-liquide-frein" }, "liquide-frein");
  if (/clim/.test(t)) ajouter({ type: "forfait", tarif_id: "t-recharge-clim" }, "clim");
  if (/courroie/.test(t) && !faits.has("distribution")) ajouter({ type: "piece", tarif_id: "t-courroie-acc" }, "courroie");
  if (/diagnostic|valise/.test(t)) ajouter({ type: "forfait", tarif_id: "t-diagnostic" }, "diagnostic");

  // Main-d'œuvre : le temps dit par le mécano, sinon le barème du tarif.
  const dit = duree(t);
  const bareme = lignes.reduce((s, b) => {
    if (b.type !== "piece") return s;
    const tarif = tarifs.find((x) => x.id === b.tarif_id);
    return s + (tarif?.temps_mo ?? 0);
  }, 0);
  const travaux = [...faits].filter((f) => !f.endsWith("-mo")).length;
  if (dit || bareme > 0 || lignes.length === 0) {
    lignes.push({
      type: "mo",
      libelle: dit ? "Main-d'œuvre atelier (temps passé)" : "Main-d'œuvre atelier (temps barème)",
      heures: dit ?? (bareme > 0 ? Math.round(bareme * 10) / 10 : 1),
    });
  }

  // Oublis vraisemblables.
  const oublis: { message: string; lignes: Brute[] }[] = [];
  if (faits.has("disques") && !faits.has("plaquettes"))
    oublis.push({ message: "Tu as changé les disques : tu factures aussi les plaquettes ?", lignes: [{ type: "piece", tarif_id: arriere ? "t-plaquettes-ar" : "t-plaquettes-av" }] });
  if (faits.has("vidange") && !faits.has("filtre-huile"))
    oublis.push({ message: "Tu as fait la vidange : tu factures aussi le filtre à huile ?", lignes: [{ type: "piece", tarif_id: "t-filtre-huile" }] });
  if (faits.has("pneus") && !faits.has("geometrie"))
    oublis.push({ message: "Tu as monté des pneus : on ajoute le réglage de la géométrie ?", lignes: [{ type: "forfait", tarif_id: "t-geometrie" }] });
  if (faits.has("plaquettes") && !faits.has("liquide-frein") && oublis.length < 2)
    oublis.push({ message: "Tu as changé les plaquettes : tu as purgé le liquide de frein ?", lignes: [{ type: "piece", tarif_id: "t-liquide-frein" }] });
  if (faits.has("distribution") && oublis.length < 3)
    oublis.push({ message: "Distribution faite : tu factures le liquide de refroidissement ?", lignes: [{ type: "piece", tarif_id: "t-liquide-refroid" }] });
  if ((faits.has("amortisseurs") || faits.has("biellettes")) && !faits.has("geometrie") && oublis.length < 3)
    oublis.push({ message: "Pièces de train avant changées : on fait la géométrie ?", lignes: [{ type: "forfait", tarif_id: "t-geometrie" }] });

  const libelles: Record<string, string> = {
    revision: "révision",
    disques: "disques",
    plaquettes: "plaquettes",
    vidange: "vidange",
    pneus: "pneus",
    batterie: "batterie",
    distribution: "distribution",
    embrayage: "embrayage",
    amortisseurs: "amortisseurs",
    clim: "clim",
    diagnostic: "diagnostic",
    balais: "balais d'essuie-glace",
    bougies: "bougies",
  };
  const morceaux = [...faits].map((f) => libelles[f]).filter(Boolean);
  let titre = morceaux.length ? morceaux.join(", ") : "Travaux d'atelier";
  if (faits.has("disques") && faits.has("plaquettes")) titre = titre.replace("disques, plaquettes", `disques et plaquettes ${arriere ? "arrière" : "avant"}`);
  titre = titre.charAt(0).toUpperCase() + titre.slice(1);
  void travaux;

  await pause(1200, signal);
  for (const b of lignes) {
    emettre("ligne", chiffrer(b, tarifs, reglages) as Ligne);
    await pause(380 + Math.random() * 220, signal);
  }
  for (const o of oublis.slice(0, 3)) {
    await pause(500, signal);
    emettre("oubli", { message: o.message, lignes: o.lignes.map((b) => chiffrer(b, tarifs, reglages)) });
  }
  emettre("titre", { texte: titre });
}
