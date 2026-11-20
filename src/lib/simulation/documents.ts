// Mode démo : lecture de la carte grise, de la plaque et du PV de contrôle technique.

import { SPECIMEN_CARTE_GRISE as CG, SPECIMEN_PV_VEHICULE } from "@shared/demo.ts";
import { useDonnees } from "@/store/donnees";
import { chiffrer, choisir, graine, pause, type Emettre } from "./outils";

export async function simulerCarteGrise(emettre: Emettre, signal?: AbortSignal) {
  const [a, m, j] = CG.date_premiere_immatriculation.split("-");
  const champs: [string, string][] = [
    ["immatriculation", CG.immatriculation],
    ["marque", CG.marque],
    ["modele", CG.denomination],
    ["version", CG.type],
    ["motorisation", `${Number(CG.cylindree).toLocaleString("fr-FR").replace(/ /g, " ")} cm³ · ${CG.puissance_kw} kW (${Math.round(Number(CG.puissance_kw) * 1.36)} ch) · Essence`],
    ["energie", "Essence"],
    ["vin", CG.vin],
    ["date_premiere_immatriculation", `${j}/${m}/${a}`],
    ["puissance_fiscale", `${CG.puissance_fiscale} CV`],
  ];
  await pause(1500, signal);
  for (const [cle, valeur] of champs) {
    emettre("champ", { cle, valeur, alerte: null });
    await pause(60, signal);
  }
  emettre("resultat", { champs: Object.fromEntries(champs) });
}

const MODELES: [string, string, string, string][] = [
  ["PEUGEOT", "208", "208 II Active", "1.2 PureTech 100 ch · Essence"],
  ["RENAULT", "CLIO", "Clio V Zen", "1.0 TCe 90 ch · Essence"],
  ["CITROËN", "C3", "C3 III Feel", "1.2 PureTech 83 ch · Essence"],
  ["DACIA", "SANDERO", "Sandero III Confort", "1.0 TCe 90 ch · Essence"],
  ["VOLKSWAGEN", "GOLF", "Golf VII Confortline", "1.6 TDI 115 ch · Diesel"],
  ["TOYOTA", "YARIS", "Yaris IV Design", "1.5 Hybride 116 ch · Hybride"],
  ["PEUGEOT", "3008", "3008 II Allure", "1.5 BlueHDi 130 ch · Diesel"],
  ["RENAULT", "CAPTUR", "Captur II Intens", "1.3 TCe 140 ch · Essence"],
];
const VIN_WMI: Record<string, string> = { PEUGEOT: "VF3", RENAULT: "VF1", "CITROËN": "VF7", DACIA: "UU1", VOLKSWAGEN: "WVW", TOYOTA: "VNK" };

/** Plaque inconnue des fiches : la démo « interroge le fichier des immatriculations ». */
export async function simulerPlaque(plaque: string, emettre: Emettre, signal?: AbortSignal) {
  const rnd = graine(plaque);
  const [marque, modele, version, moto] = choisir(rnd, MODELES);
  const annee = 2016 + Math.floor(rnd() * 7);
  const vin = `${VIN_WMI[marque] ?? "VF3"}${Array.from({ length: 14 }, () => "ABCDEFGHJKLMNPRSTUVWXYZ0123456789"[Math.floor(rnd() * 33)]).join("")}`;
  const champs: [string, string][] = [
    ["immatriculation", plaque],
    ["marque", marque],
    ["modele", modele],
    ["version", version],
    ["motorisation", moto],
    ["energie", moto.split(" · ").pop() ?? "Essence"],
    ["vin", vin],
    ["date_premiere_immatriculation", `${String(1 + Math.floor(rnd() * 27)).padStart(2, "0")}/${String(1 + Math.floor(rnd() * 12)).padStart(2, "0")}/${annee}`],
  ];
  await pause(1300, signal);
  for (const [cle, valeur] of champs) {
    emettre("champ", { cle, valeur, alerte: null });
    await pause(60, signal);
  }
  emettre("resultat", { champs: Object.fromEntries(champs) });
}

function ajouterMois(iso: string, mois: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + mois);
  return d.toISOString().slice(0, 10);
}

/** Le PV SPÉCIMEN : défaillances puis réparations chiffrées au tarif du garage, ligne par ligne. */
export async function simulerPv(emettre: Emettre, signal?: AbortSignal) {
  const { vehicules, tarifs, reglages } = useDonnees.getState();
  const v = vehicules.find((x) => x.id === SPECIMEN_PV_VEHICULE) ?? vehicules[0];
  const controle = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const c = (b: Parameters<typeof chiffrer>[0]) => chiffrer(b, tarifs, reglages);

  await pause(1800, signal);
  emettre("pv", {
    centre: "Centre de contrôle des Peupliers",
    date_controle: controle,
    resultat: "defavorable",
    date_limite_contre_visite: ajouterMois(controle, 2),
    limite_calculee: false,
    immatriculation: v?.immatriculation ?? "FD-552-RX",
    vehicule: v ? `${v.marque.toUpperCase()} ${v.modele.toUpperCase()}` : "CITROËN C4 PICASSO",
    km: v ? Math.round((v.kilometrage + 900) / 10) * 10 : 165400,
  });
  const defauts = [
    { code: "1.2.1.b.2", libelle: "Disque de frein : usure excessive", gravite: "majeure", localisation: "AVG AVD" },
    { code: "3.3.1.a.2", libelle: "Rétroviseur extérieur : endommagé, mal fixé", gravite: "majeure", localisation: "G" },
    { code: "4.1.2.a.1", libelle: "Feu de croisement : orientation hors tolérance", gravite: "majeure", localisation: "AVD" },
    { code: "5.2.3.e.2", libelle: "Pneumatique : profondeur de sculpture insuffisante", gravite: "majeure", localisation: "ARD" },
    { code: "4.7.1.a.1", libelle: "Éclairage plaque arrière : défaut de fonctionnement", gravite: "mineure", localisation: "AR" },
    { code: "6.1.1.b.1", libelle: "Longeron : corrosion légère", gravite: "mineure", localisation: "ARG" },
    { code: "1.1.14.a.1", libelle: "Liquide de frein : niveau proche du minimum", gravite: "mineure", localisation: null },
  ];
  for (const d of defauts) {
    await pause(330, signal);
    emettre("defaut", d);
  }
  const reparations = [
    { code: "1.2.1.b.2", travaux: "Remplacer les disques et les plaquettes avant", lignes: [c({ type: "piece", tarif_id: "t-disques-av" }), c({ type: "piece", tarif_id: "t-plaquettes-av" }), c({ type: "mo", libelle: "Disques et plaquettes avant", heures: 1.2 })] },
    { code: "3.3.1.a.2", travaux: "Remplacer le rétroviseur extérieur gauche", lignes: [c({ type: "piece", tarif_id: "t-retro-complet", occasion_possible: true }), c({ type: "mo", libelle: "Dépose et pose du rétroviseur", heures: 0.8 })] },
    { code: "4.1.2.a.1", travaux: "Régler les projecteurs", lignes: [c({ type: "forfait", tarif_id: "t-reglage-phares" })] },
    { code: "5.2.3.e.2", travaux: "Remplacer les deux pneus arrière", lignes: [c({ type: "piece", tarif_id: "t-pneu-205", quantite: 2 }), c({ type: "forfait", tarif_id: "t-montage-pneu" }), c({ type: "forfait", tarif_id: "t-montage-pneu" })] },
    { code: "4.7.1.a.1", travaux: "Remplacer l'ampoule d'éclairage de plaque", lignes: [c({ type: "piece", tarif_id: "t-ampoule-feu" })] },
    { code: "1.1.14.a.1", travaux: "Compléter le liquide de frein", lignes: [c({ type: "piece", tarif_id: "t-liquide-frein" })] },
    { code: "CV", travaux: "Présenter la voiture à la contre-visite", lignes: [c({ type: "forfait", tarif_id: "t-cv-accompagnement" })] },
  ];
  await pause(500, signal);
  for (const r of reparations) {
    emettre("reparation", r);
    await pause(650, signal);
  }
  emettre("resultat", { ok: true });
}
