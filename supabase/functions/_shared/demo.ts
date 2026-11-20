// Générateur des données de démo du Garage Marlot (fictives).
// TypeScript pur, sans dépendance : utilisé par le front (mode local), le script `npm run seed`
// et la route « réinitialiser la démo » de l'Edge Function. Les dates sont relatives à `maintenant`.
// Les numéros de téléphone sont dans les tranches que l'Arcep réserve aux œuvres de fiction
// (06 39 98 … et 01 99 00 …) : aucun SMS ne peut partir vers une vraie personne par erreur.

import type {
  CarteAtelier,
  Carrosserie,
  Client,
  Devis,
  Donnees,
  Etape,
  Intervention,
  Ligne,
  Reglages,
  RendezVous,
  Tarif,
  TypeIntervention,
  Vehicule,
} from "./types.ts";

// ---------------------------------------------------------------- outils

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const arrondi2 = (n: number) => Math.round(n * 100) / 100;

/** Décalage (minutes) de l'heure de Paris par rapport à UTC à l'instant donné. */
function decalageParis(utcMs: number): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Paris",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const p: Record<string, string> = {};
  for (const part of dtf.formatToParts(new Date(utcMs))) p[part.type] = part.value;
  const commeUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return Math.round((commeUtc - utcMs) / 60000);
}

/** Jour calendaire à Paris (année, mois 0-11, jour, jour de semaine 0=dim). */
export function jourParis(date: Date): { a: number; m: number; j: number; js: number } {
  const local = new Date(date.getTime() + decalageParis(date.getTime()) * 60000);
  return { a: local.getUTCFullYear(), m: local.getUTCMonth(), j: local.getUTCDate(), js: local.getUTCDay() };
}

/** Instant UTC correspondant à une heure murale à Paris. */
export function heureParis(a: number, m: number, j: number, h: number, min = 0): Date {
  const devine = Date.UTC(a, m, j, h, min);
  const dec = decalageParis(devine);
  return new Date(devine - dec * 60000);
}

function isoJour(a: number, m: number, j: number): string {
  const d = new Date(Date.UTC(a, m, j));
  return d.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------- réglages

export const REGLAGES_DEFAUT: Reglages = {
  garage: {
    nom: "Garage Marlot",
    slogan: "Réparé juste, payé juste",
    patron: "Karim",
    adresse: "12 rue des Tilleuls",
    code_postal: "94200",
    ville: "Ivry-sur-Seine",
    telephone: "01 99 00 25 17",
    email: "contact@garage-marlot.example",
    siret: "123 456 789 00012",
    tva_intra: "FR 32 123456789",
    horaires: "Lun–ven 8 h–18 h 30 · sam 8 h 30–12 h",
  },
  taux_horaire_ht: 68,
  marge_pieces_pct: 30,
  tva_pct: 20,
  validite_devis_jours: 30,
  mentions_devis:
    "Devis gratuit, valable 30 jours. Les pièces remplacées sont restituées sur simple demande. Tout travail supplémentaire fera l'objet d'un accord préalable du client.",
  mention_occasion:
    "Information pièces issues de l'économie circulaire (art. L224-67 et R224-22 à R224-25 du Code de la consommation) : pour l'entretien et la réparation de votre véhicule, vous pouvez choisir des pièces de rechange issues de l'économie circulaire (pièces d'occasion ou reconditionnées) à la place de pièces neuves, pour les pièces de carrosserie amovibles, de garnissage intérieur et de sellerie, les vitrages non collés, les pièces optiques et les pièces mécaniques ou électroniques (hors trains roulants, éléments de direction, organes de freinage et éléments de liaison au sol assemblés, soumis à usure mécanique et non démontables). Le garage peut ne pas les proposer si elles ne sont pas disponibles dans un délai compatible avec l'immobilisation du véhicule, ou s'il estime qu'elles présentent un risque pour l'environnement, la santé publique ou la sécurité routière.",
  envoi_auto: false,
  etapes_messages: {
    arrivee: false,
    diagnostic: true,
    attente_piece: true,
    reparation: true,
    prete: true,
    rendue: true,
  },
  modeles_messages: {
    arrivee: "Confirme que la voiture est bien arrivée à l'atelier et qu'on revient vers le client après le diagnostic.",
    diagnostic: "Explique simplement ce que le mécano a trouvé et dis qu'un devis arrive si besoin.",
    attente_piece: "Préviens que la pièce est commandée et donne le délai prévu.",
    reparation: "Dis que la réparation est en cours et rappelle l'heure prévue.",
    prete: "Annonce que la voiture est prête, donne l'heure à partir de laquelle passer et le montant si on le connaît.",
    rendue: "Remercie le client, rappelle la prochaine échéance d'entretien si on la connaît.",
  },
  signature_sms: "Karim – Garage Marlot",
  regle_revision_mois: 12,
  regle_revision_km: 15000,
  rappel_avance_jours: 45,
  mecaniciens: ["Lucas", "Yanis", "Théo"],
  url_publique: "",
};

// ---------------------------------------------------------------- tarifs (prix d'achat HT)

type TarifBrut = [id: string, categorie: string, libelle: string, reference: string | null, type: "piece" | "forfait", achat: number, mo: number | null];

const TARIFS_BRUTS: TarifBrut[] = [
  ["t-huile-5w30", "Entretien", "Huile moteur 5W30 (le litre)", "5W30-C3", "piece", 7.4, null],
  ["t-huile-0w20", "Entretien", "Huile moteur 0W20 hybride (le litre)", "0W20-SP", "piece", 9.2, null],
  ["t-vidange", "Entretien", "Vidange moteur (main-d'œuvre)", null, "forfait", 0, 0.5],
  ["t-filtre-huile", "Entretien", "Filtre à huile", "FH-1027", "piece", 8.9, null],
  ["t-filtre-air", "Entretien", "Filtre à air", "FA-2210", "piece", 14.5, 0.2],
  ["t-filtre-habitacle", "Entretien", "Filtre d'habitacle (charbon actif)", "FC-3302", "piece", 16.2, 0.3],
  ["t-filtre-gazole", "Entretien", "Filtre à gazole", "FG-4105", "piece", 24.8, 0.5],
  ["t-bougies", "Entretien", "Bougie d'allumage", "BA-14R", "piece", 6.6, 0.15],
  ["t-revision", "Entretien", "Révision constructeur (contrôles + remise à zéro)", null, "forfait", 0, 1.0],
  ["t-balais", "Éclairage et visibilité", "Balais d'essuie-glace avant (la paire)", "BE-650", "piece", 21.5, 0.1],
  ["t-balai-ar", "Éclairage et visibilité", "Balai d'essuie-glace arrière", "BE-300", "piece", 8.4, 0.1],
  ["t-ampoule-h7", "Éclairage et visibilité", "Ampoule H7", "H7-55W", "piece", 5.9, 0.3],
  ["t-ampoule-h4", "Éclairage et visibilité", "Ampoule H4", "H4-60W", "piece", 5.2, 0.3],
  ["t-ampoule-feu", "Éclairage et visibilité", "Ampoule de feu (P21W / W5W)", "P21W", "piece", 1.9, 0.2],
  ["t-reglage-phares", "Éclairage et visibilité", "Réglage des projecteurs", null, "forfait", 0, 0.3],
  ["t-projecteur", "Éclairage et visibilité", "Projecteur avant complet (neuf)", null, "piece", 248, 0.8],
  ["t-feu-ar", "Éclairage et visibilité", "Feu arrière complet (neuf)", null, "piece", 84, 0.4],
  ["t-retro-complet", "Carrosserie et vitrage", "Rétroviseur extérieur électrique complet (neuf)", null, "piece", 142, 0.8],
  ["t-retro-glace", "Carrosserie et vitrage", "Glace de rétroviseur extérieur", null, "piece", 27.5, 0.3],
  ["t-plaquettes-av", "Freinage", "Plaquettes de frein avant (jeu)", "PF-1840", "piece", 37.8, 0.8],
  ["t-disques-av", "Freinage", "Disques de frein avant (la paire)", "DF-2683", "piece", 71.6, 0.6],
  ["t-plaquettes-ar", "Freinage", "Plaquettes de frein arrière (jeu)", "PF-1920", "piece", 31.4, 0.8],
  ["t-disques-ar", "Freinage", "Disques de frein arrière (la paire)", "DF-2710", "piece", 63.9, 0.6],
  ["t-machoires-ar", "Freinage", "Kit mâchoires et cylindres arrière", "KM-450", "piece", 74.5, 1.4],
  ["t-liquide-frein", "Freinage", "Liquide de frein DOT 4 (1 L)", "DOT4-1L", "piece", 8.7, 0.5],
  ["t-flexible-frein", "Freinage", "Flexible de frein", "FL-118", "piece", 18.4, 0.6],
  ["t-kit-distri", "Distribution", "Kit de distribution avec pompe à eau", "KD-5520", "piece", 214, 3.5],
  ["t-courroie-acc", "Distribution", "Courroie d'accessoires", "CA-6PK", "piece", 27.6, 0.6],
  ["t-galet-acc", "Distribution", "Galet tendeur d'accessoires", "GT-330", "piece", 31.9, 0.3],
  ["t-kit-embrayage", "Embrayage", "Kit d'embrayage (disque, mécanisme, butée)", "KE-8830", "piece", 248, 5.0],
  ["t-volant-moteur", "Embrayage", "Volant moteur bimasse", "VM-4120", "piece", 389, 0.5],
  ["t-pneu-185", "Pneumatiques", "Pneu 185/65 R15 88H", "185/65R15", "piece", 57.9, null],
  ["t-pneu-195", "Pneumatiques", "Pneu 195/55 R16 87V", "195/55R16", "piece", 66.4, null],
  ["t-pneu-205", "Pneumatiques", "Pneu 205/55 R16 91V", "205/55R16", "piece", 71.8, null],
  ["t-pneu-215", "Pneumatiques", "Pneu 215/60 R17 96H", "215/60R17", "piece", 92.5, null],
  ["t-montage-pneu", "Pneumatiques", "Montage, valve et équilibrage (par pneu)", null, "forfait", 2.8, 0.25],
  ["t-geometrie", "Pneumatiques", "Contrôle et réglage de la géométrie", null, "forfait", 0, 0.8],
  ["t-amortisseurs-av", "Suspension et direction", "Amortisseurs avant (la paire)", "AM-3310", "piece", 118, 1.8],
  ["t-amortisseurs-ar", "Suspension et direction", "Amortisseurs arrière (la paire)", "AM-3320", "piece", 94, 1.0],
  ["t-coupelles", "Suspension et direction", "Coupelles d'amortisseur avant (la paire)", "CP-210", "piece", 46, 0.4],
  ["t-biellette", "Suspension et direction", "Biellette de barre stabilisatrice", "BS-115", "piece", 21.8, 0.5],
  ["t-rotule-direction", "Suspension et direction", "Rotule de direction", "RD-220", "piece", 27.9, 0.6],
  ["t-triangle", "Suspension et direction", "Triangle de suspension avant", "TS-640", "piece", 84.5, 1.0],
  ["t-silentbloc", "Suspension et direction", "Silent-bloc de triangle", "SB-312", "piece", 18.6, 0.9],
  ["t-roulement", "Suspension et direction", "Roulement de roue avant", "RR-510", "piece", 47.5, 1.2],
  ["t-soufflet-cardan", "Suspension et direction", "Kit soufflet de cardan", "SC-88", "piece", 22.4, 1.1],
  ["t-cardan", "Suspension et direction", "Cardan avant (échange standard)", "CD-901", "piece", 162, 1.5],
  ["t-batterie-60", "Électricité", "Batterie 60 Ah 540 A", "BAT-60", "piece", 94, 0.3],
  ["t-batterie-agm", "Électricité", "Batterie 70 Ah AGM Start & Stop", "BAT-70AGM", "piece", 168, 0.5],
  ["t-alternateur", "Électricité", "Alternateur (neuf)", null, "piece", 276, 1.5],
  ["t-demarreur", "Électricité", "Démarreur (neuf)", null, "piece", 214, 1.2],
  ["t-bougies-pre", "Électricité", "Bougie de préchauffage", "BP-11", "piece", 14.9, 0.3],
  ["t-diagnostic", "Électricité", "Diagnostic électronique (valise)", null, "forfait", 0, 0.5],
  ["t-sonde-lambda", "Échappement et dépollution", "Sonde lambda", "SL-0258", "piece", 74.5, 0.6],
  ["t-vanne-egr", "Échappement et dépollution", "Vanne EGR", "EGR-7518", "piece", 208, 2.0],
  ["t-nettoyage-egr", "Échappement et dépollution", "Nettoyage admission et vanne EGR", null, "forfait", 18, 1.2],
  ["t-silencieux", "Échappement et dépollution", "Silencieux arrière", "SA-224", "piece", 108, 0.8],
  ["t-collier-echap", "Échappement et dépollution", "Collier et joint d'échappement", "CE-50", "piece", 12.5, 0.4],
  ["t-adblue", "Échappement et dépollution", "AdBlue (10 L)", "ADB-10", "piece", 16.9, 0.1],
  ["t-thermostat", "Refroidissement", "Thermostat avec joint", "TH-89", "piece", 34.8, 1.0],
  ["t-liquide-refroid", "Refroidissement", "Liquide de refroidissement (5 L)", "LR-5", "piece", 17.6, 0.3],
  ["t-durite", "Refroidissement", "Durite de refroidissement", "DR-41", "piece", 24.5, 0.6],
  ["t-pompe-eau", "Refroidissement", "Pompe à eau", "PE-1180", "piece", 63.5, 2.2],
  ["t-recharge-clim", "Climatisation", "Recharge climatisation (gaz R1234yf + contrôle)", null, "forfait", 58, 0.8],
  ["t-compresseur-clim", "Climatisation", "Compresseur de climatisation (neuf)", null, "piece", 398, 2.5],
  ["t-essuie-moteur", "Éclairage et visibilité", "Moteur d'essuie-glace avant (neuf)", null, "piece", 132, 1.0],
  ["t-precontrole", "Contrôle technique", "Pré-contrôle technique (points de sécurité)", null, "forfait", 0, 0.5],
  ["t-cv-accompagnement", "Contrôle technique", "Présentation à la contre-visite", null, "forfait", 0, 0.5],
];

export const TARIFS_DEMO: Tarif[] = TARIFS_BRUTS.map(([id, categorie, libelle, reference, type, prix_achat_ht, temps_mo]) => ({
  id,
  categorie,
  libelle,
  reference,
  type,
  prix_achat_ht,
  temps_mo,
}));

// ---------------------------------------------------------------- clients et véhicules

type ClientBrut = [prenom: string, nom: string, civ: "M." | "Mme", ville: string, cp: string, rue: string, notes?: string];

const CLIENTS_BRUTS: ClientBrut[] = [
  ["Sophie", "Lambert", "Mme", "Ivry-sur-Seine", "94200", "8 rue Raspail"],
  ["Julien", "Moreau", "M.", "Vitry-sur-Seine", "94400", "27 avenue de l'Abbé Roger Derry"],
  ["Nadia", "Benali", "Mme", "Ivry-sur-Seine", "94200", "3 allée des Glycines"],
  ["Thomas", "Petit", "M.", "Villejuif", "94800", "115 boulevard Maxime Gorki"],
  ["Camille", "Rousseau", "Mme", "Choisy-le-Roi", "94600", "6 rue du Docteur Roux"],
  ["Mehdi", "Bensaïd", "M.", "Ivry-sur-Seine", "94200", "41 rue Marat"],
  ["Isabelle", "Fournier", "Mme", "Charenton-le-Pont", "94220", "19 rue de Paris"],
  ["Antoine", "Girard", "M.", "Ivry-sur-Seine", "94200", "2 place Voltaire"],
  ["Fatou", "Diallo", "Mme", "Vitry-sur-Seine", "94400", "54 rue Grétillat"],
  ["Nicolas", "Lefèvre", "M.", "Le Kremlin-Bicêtre", "94270", "12 rue Danton"],
  ["Émilie", "Bonnet", "Mme", "Ivry-sur-Seine", "94200", "88 avenue Georges Gosnat"],
  ["Kevin", "Martinez", "M.", "Alfortville", "94140", "7 rue Véron"],
  ["Chloé", "Dupuis", "Mme", "Maisons-Alfort", "94700", "23 avenue du Général Leclerc"],
  ["Romain", "Lemaire", "M.", "Ivry-sur-Seine", "94200", "15 rue Jules Vanzuppe"],
  ["Laura", "Gauthier", "Mme", "Paris", "75013", "64 rue de Tolbiac"],
  ["Samuel", "Cohen", "M.", "Paris", "75013", "9 rue du Château des Rentiers"],
  ["Marion", "Chevalier", "Mme", "Villejuif", "94800", "31 rue Jean Jaurès"],
  ["Hugo", "Faure", "M.", "Ivry-sur-Seine", "94200", "5 rue Pierre Rigaud"],
  ["Inès", "Mercier", "Mme", "Vitry-sur-Seine", "94400", "72 avenue Rouget de Lisle", "Grande rouleuse (commerciale), passe souvent entre deux rendez-vous."],
  ["David", "Nguyen", "M.", "Paris", "75013", "18 avenue d'Ivry"],
  ["Pauline", "Garnier", "Mme", "Charenton-le-Pont", "94220", "4 quai des Carrières"],
  ["Bruno", "Roche", "M.", "Ivry-sur-Seine", "94200", "37 rue Gabriel Péri"],
  ["Sarah", "Lopez", "Mme", "Alfortville", "94140", "13 rue Joseph Franceschi"],
  ["Patrick", "Henry", "M.", "Ivry-sur-Seine", "94200", "Zone artisanale du Port, lot 4", "Plombier chauffagiste — deux utilitaires, préfère les rendez-vous tôt le matin."],
  ["Aurélie", "Masson", "Mme", "Choisy-le-Roi", "94600", "28 avenue Anatole France"],
];

type VehiculeBrut = {
  c: number; // index client
  marque: string;
  modele: string;
  version: string;
  moto: string;
  energie: string;
  couleur: string;
  hex: string;
  carr: Carrosserie;
  wmi: string;
  annee: number;
  mois: number;
  km: number;
  kmAn: number;
};

const V: VehiculeBrut[] = [
  { c: 0, marque: "Renault", modele: "Clio", version: "Clio V Intens", moto: "1.0 TCe 100 ch", energie: "Essence", couleur: "Orange Valencia", hex: "#E0661E", carr: "citadine", wmi: "VF1", annee: 2020, mois: 5, km: 46800, kmAn: 10500 },
  { c: 1, marque: "Peugeot", modele: "208", version: "208 II Allure", moto: "1.2 PureTech 100 ch", energie: "Essence", couleur: "Bleu Vertigo", hex: "#2D5FB0", carr: "citadine", wmi: "VF3", annee: 2021, mois: 2, km: 39800, kmAn: 11000 },
  { c: 2, marque: "Renault", modele: "Clio", version: "Clio IV Limited", moto: "1.5 dCi 90 ch", energie: "Diesel", couleur: "Gris Platine", hex: "#8E9499", carr: "citadine", wmi: "VF1", annee: 2016, mois: 8, km: 142300, kmAn: 16500 },
  { c: 3, marque: "Citroën", modele: "C3", version: "C3 III Shine", moto: "1.2 PureTech 82 ch", energie: "Essence", couleur: "Blanc Banquise", hex: "#F1F3F4", carr: "citadine", wmi: "VF7", annee: 2018, mois: 4, km: 87400, kmAn: 12500 },
  { c: 4, marque: "Dacia", modele: "Duster", version: "Duster II Prestige", moto: "1.5 Blue dCi 115 ch", energie: "Diesel", couleur: "Gris Comète", hex: "#6B7076", carr: "suv", wmi: "UU1", annee: 2019, mois: 10, km: 96700, kmAn: 16000 },
  { c: 5, marque: "Volkswagen", modele: "Golf", version: "Golf VII Carat", moto: "2.0 TDI 150 ch", energie: "Diesel", couleur: "Noir Intense", hex: "#1D1F23", carr: "compacte", wmi: "WVW", annee: 2015, mois: 3, km: 178900, kmAn: 18500 },
  { c: 6, marque: "Toyota", modele: "Yaris", version: "Yaris III Hybride Dynamic", moto: "1.5 VVT-i Hybride 100 ch", energie: "Hybride", couleur: "Rouge Tokyo", hex: "#B3261E", carr: "citadine", wmi: "VNK", annee: 2018, mois: 1, km: 61200, kmAn: 8500 },
  { c: 7, marque: "Peugeot", modele: "3008", version: "3008 II GT Line", moto: "1.5 BlueHDi 130 ch", energie: "Diesel", couleur: "Gris Platinium", hex: "#9AA0A6", carr: "suv", wmi: "VF3", annee: 2019, mois: 6, km: 103500, kmAn: 17000 },
  { c: 8, marque: "Ford", modele: "Fiesta", version: "Fiesta VII Titanium", moto: "1.0 EcoBoost 100 ch", energie: "Essence", couleur: "Bleu Azur", hex: "#3A6EA5", carr: "citadine", wmi: "WF0", annee: 2018, mois: 9, km: 72300, kmAn: 11500 },
  { c: 9, marque: "Renault", modele: "Mégane", version: "Mégane IV Business", moto: "1.5 Blue dCi 115 ch", energie: "Diesel", couleur: "Blanc Glacier", hex: "#EDEFF0", carr: "compacte", wmi: "VF1", annee: 2019, mois: 0, km: 118600, kmAn: 19000 },
  { c: 10, marque: "Renault", modele: "Captur", version: "Captur Intens", moto: "0.9 TCe 90 ch", energie: "Essence", couleur: "Bleu Atlantique", hex: "#24507E", carr: "suv", wmi: "VF1", annee: 2017, mois: 5, km: 79900, kmAn: 10000 },
  { c: 11, marque: "Peugeot", modele: "308", version: "308 II Allure", moto: "1.5 BlueHDi 130 ch", energie: "Diesel", couleur: "Gris Hurricane", hex: "#5E6267", carr: "compacte", wmi: "VF3", annee: 2018, mois: 8, km: 134200, kmAn: 21000 },
  { c: 12, marque: "Dacia", modele: "Sandero", version: "Sandero II Stepway", moto: "0.9 TCe 90 ch", energie: "Essence", couleur: "Bleu Cosmos", hex: "#2E3A5C", carr: "citadine", wmi: "UU1", annee: 2020, mois: 1, km: 44100, kmAn: 9000 },
  { c: 13, marque: "Citroën", modele: "C4 Picasso", version: "C4 Picasso II Feel", moto: "1.6 BlueHDi 120 ch", energie: "Diesel", couleur: "Gris Aluminium", hex: "#A3A8AD", carr: "monospace", wmi: "VF7", annee: 2015, mois: 9, km: 165000, kmAn: 15000 },
  { c: 14, marque: "Volkswagen", modele: "Polo", version: "Polo VI Lounge", moto: "1.0 TSI 95 ch", energie: "Essence", couleur: "Blanc Pur", hex: "#F4F4F1", carr: "citadine", wmi: "WVW", annee: 2019, mois: 4, km: 52600, kmAn: 8500 },
  { c: 15, marque: "Toyota", modele: "C-HR", version: "C-HR Distinctive", moto: "1.8 Hybride 122 ch", energie: "Hybride", couleur: "Bleu Nébuleuse", hex: "#3B5BA5", carr: "suv", wmi: "NMT", annee: 2020, mois: 8, km: 58300, kmAn: 12500 },
  { c: 16, marque: "Opel", modele: "Corsa", version: "Corsa F Elegance", moto: "1.2 Turbo 100 ch", energie: "Essence", couleur: "Rouge Piment", hex: "#C0392B", carr: "citadine", wmi: "VXK", annee: 2021, mois: 5, km: 47900, kmAn: 15500 },
  { c: 17, marque: "Fiat", modele: "500", version: "500 Lounge", moto: "1.2 69 ch", energie: "Essence", couleur: "Blanc Gelato", hex: "#F2EEE4", carr: "citadine", wmi: "ZFA", annee: 2016, mois: 3, km: 81200, kmAn: 9000 },
  { c: 18, marque: "Skoda", modele: "Octavia", version: "Octavia III Combi Business", moto: "2.0 TDI 150 ch", energie: "Diesel", couleur: "Gris Quartz", hex: "#8C8F93", carr: "break", wmi: "TMB", annee: 2017, mois: 11, km: 189400, kmAn: 32000 },
  { c: 19, marque: "Nissan", modele: "Qashqai", version: "Qashqai II N-Connecta", moto: "1.3 DIG-T 140 ch", energie: "Essence", couleur: "Noir Métal", hex: "#23262B", carr: "suv", wmi: "SJN", annee: 2019, mois: 7, km: 76400, kmAn: 13000 },
  { c: 20, marque: "BMW", modele: "Série 1", version: "Série 1 (F20) Lounge", moto: "118d 150 ch", energie: "Diesel", couleur: "Bleu Estoril", hex: "#1F4E9C", carr: "compacte", wmi: "WBA", annee: 2017, mois: 2, km: 121700, kmAn: 15000 },
  { c: 23, marque: "Renault", modele: "Kangoo", version: "Kangoo II Express Grand Confort", moto: "1.5 dCi 90 ch", energie: "Diesel", couleur: "Blanc Minéral", hex: "#EFEFEC", carr: "utilitaire", wmi: "VF1", annee: 2014, mois: 5, km: 212500, kmAn: 21000 },
  { c: 21, marque: "Audi", modele: "A3", version: "A3 Sportback (8V) Design", moto: "1.6 TDI 116 ch", energie: "Diesel", couleur: "Gris Daytona", hex: "#4A4D52", carr: "compacte", wmi: "WAU", annee: 2018, mois: 3, km: 109800, kmAn: 17500 },
  { c: 22, marque: "Mercedes-Benz", modele: "Classe A", version: "Classe A (W176) Inspiration", moto: "A 180 d 109 ch", energie: "Diesel", couleur: "Argent Polaire", hex: "#C5CACE", carr: "compacte", wmi: "WDD", annee: 2016, mois: 10, km: 138300, kmAn: 16000 },
  { c: 24, marque: "Kia", modele: "Sportage", version: "Sportage IV Active", moto: "1.6 CRDi 136 ch", energie: "Diesel", couleur: "Bleu Marin", hex: "#2B4C7E", carr: "suv", wmi: "U5Y", annee: 2019, mois: 2, km: 94100, kmAn: 15500 },
  { c: 1, marque: "Hyundai", modele: "i20", version: "i20 II Intuitive", moto: "1.2 84 ch", energie: "Essence", couleur: "Rouge Fiery", hex: "#C62828", carr: "citadine", wmi: "NLH", annee: 2017, mois: 6, km: 66800, kmAn: 7500 },
  { c: 23, marque: "Peugeot", modele: "Partner", version: "Partner III Premium", moto: "1.6 BlueHDi 100 ch", energie: "Diesel", couleur: "Blanc Banquise", hex: "#F1F3F4", carr: "utilitaire", wmi: "VF3", annee: 2017, mois: 1, km: 176300, kmAn: 22000 },
  { c: 4, marque: "Renault", modele: "Twingo", version: "Twingo III Zen", moto: "1.0 SCe 70 ch", energie: "Essence", couleur: "Jaune Mango", hex: "#F0BE2F", carr: "citadine", wmi: "VF1", annee: 2017, mois: 8, km: 58900, kmAn: 7000 },
  { c: 13, marque: "Citroën", modele: "C5 Aircross", version: "C5 Aircross Feel", moto: "1.5 BlueHDi 130 ch", energie: "Diesel", couleur: "Gris Platinium", hex: "#9AA0A6", carr: "suv", wmi: "VR7", annee: 2020, mois: 4, km: 71200, kmAn: 15000 },
  { c: 5, marque: "Dacia", modele: "Logan", version: "Logan MCV II Lauréate", moto: "1.5 dCi 90 ch", energie: "Diesel", couleur: "Bleu Navy", hex: "#2A3A55", carr: "break", wmi: "UU1", annee: 2016, mois: 5, km: 156400, kmAn: 14500 },
];

const DEPARTEMENTS: Record<string, string> = {
  "94200": "94",
  "94400": "94",
  "94800": "94",
  "94600": "94",
  "94220": "94",
  "94270": "94",
  "94140": "94",
  "94700": "94",
  "75013": "75",
};

const LETTRES_SIV = "ABCDEFGHJKLMNPQRSTVWXYZ"; // sans I, O, U
const CAR_VIN = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789";

function plaque(rnd: () => number): string {
  const l = () => LETTRES_SIV[Math.floor(rnd() * LETTRES_SIV.length)];
  let a = l() + l();
  if (a === "SS" || a === "WW") a = "FG";
  const n = String(100 + Math.floor(rnd() * 899));
  let b = l() + l();
  if (b === "SS") b = "SD";
  return `${a}-${n}-${b}`;
}

function vin(rnd: () => number, wmi: string, annee: number): string {
  const codeAnnee: Record<number, string> = { 2014: "E", 2015: "F", 2016: "G", 2017: "H", 2018: "J", 2019: "K", 2020: "L", 2021: "M", 2022: "N" };
  let s = wmi;
  for (let i = 0; i < 6; i++) s += CAR_VIN[Math.floor(rnd() * CAR_VIN.length)];
  s += "0";
  s += codeAnnee[annee] ?? "K";
  s += CAR_VIN[Math.floor(rnd() * 23)];
  for (let i = 0; i < 6; i++) s += String(Math.floor(rnd() * 10));
  return s;
}

/** Données imprimées sur la carte grise SPÉCIMEN (fictive) : la Clio V de Sophie Lambert. */
export const SPECIMEN_CARTE_GRISE = {
  immatriculation: "GK-417-PT",
  date_premiere_immatriculation: "2020-06-18",
  vin: "VF1RJA00X64517283",
  titulaire: "LAMBERT SOPHIE",
  adresse: "8 RUE RASPAIL 94200 IVRY-SUR-SEINE",
  marque: "RENAULT",
  type: "BJA1R6 / M5A2K1 / AH19KAAP",
  cnit: "M10RENVP489J123",
  denomination: "CLIO",
  cylindree: "999",
  puissance_kw: "74",
  energie: "ES",
  puissance_fiscale: "5",
};

/** Contrôle technique SPÉCIMEN : le C4 Picasso de Romain Lemaire. */
export const SPECIMEN_PV_VEHICULE = "v14";

// ---------------------------------------------------------------- lignes et totaux

function totauxLignes(lignes: Ligne[], tvaPct: number) {
  const ht = arrondi2(lignes.reduce((s, l) => s + (l.prix_unitaire_ht ?? 0) * l.quantite, 0));
  return { ht, ttc: arrondi2(ht * (1 + tvaPct / 100)) };
}

// ---------------------------------------------------------------- générateur

export function genererDonneesDemo(maintenant: Date = new Date()): Donnees {
  const rnd = mulberry32(2017);
  const reglages: Reglages = structuredClone(REGLAGES_DEFAUT);
  const tarifs = structuredClone(TARIFS_DEMO);
  const tarifParId = new Map(tarifs.map((t) => [t.id, t]));
  const marge = 1 + reglages.marge_pieces_pct / 100;
  const taux = reglages.taux_horaire_ht;
  let compteurLigne = 0;
  const idLigne = () => `l${++compteurLigne}`;

  const auj = jourParis(maintenant);
  const jourDecale = (jours: number) => {
    const d = new Date(Date.UTC(auj.a, auj.m, auj.j + jours));
    return { a: d.getUTCFullYear(), m: d.getUTCMonth(), j: d.getUTCDate(), js: d.getUTCDay() };
  };
  const dateIso = (jours: number) => {
    const d = jourDecale(jours);
    return isoJour(d.a, d.m, d.j);
  };
  const instant = (jours: number, h: number, min = 0) => {
    const d = jourDecale(jours);
    return heureParis(d.a, d.m, d.j, h, min).toISOString();
  };
  /** Ramène un décalage sur un jour ouvré (lun–sam), en reculant. */
  const ouvre = (jours: number) => {
    let j = jours;
    while (jourDecale(j).js === 0) j -= 1;
    return j;
  };

  const lignePiece = (tarifId: string, quantite = 1): Ligne => {
    const t = tarifParId.get(tarifId)!;
    return {
      id: idLigne(),
      type: "piece",
      libelle: t.libelle,
      reference: t.reference,
      quantite,
      prix_unitaire_ht: arrondi2(t.prix_achat_ht * marge),
      tarif_id: t.id,
      source: "tarif garage",
    };
  };
  const ligneMo = (libelle: string, heures: number): Ligne => ({
    id: idLigne(),
    type: "mo",
    libelle,
    quantite: arrondi2(heures),
    prix_unitaire_ht: taux,
    source: "taux horaire garage",
  });
  const ligneForfait = (tarifId: string): Ligne => {
    const t = tarifParId.get(tarifId)!;
    const prix = arrondi2(t.prix_achat_ht * marge + (t.temps_mo ?? 0) * taux);
    return { id: idLigne(), type: "forfait", libelle: t.libelle, quantite: 1, prix_unitaire_ht: prix, tarif_id: t.id, source: "tarif garage" };
  };

  // --- clients
  const clients: Client[] = CLIENTS_BRUTS.map(([prenom, nom, civ, ville, cp, rue, notes], i) => {
    const num = String(1000 + i * 37 + Math.floor(rnd() * 30)).slice(-4);
    const email = `${prenom}.${nom}`
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z.]/g, "");
    return {
      id: `c${String(i + 1).padStart(2, "0")}`,
      civilite: civ,
      prenom,
      nom,
      telephone: `06 39 98 ${num.slice(0, 2)} ${num.slice(2)}`,
      email: `${email}@example.com`,
      adresse: rue,
      code_postal: cp,
      ville,
      sms_optout: false,
      notes: notes ?? null,
      cree_le: instant(-700 + i * 9, 10),
    };
  });

  // --- véhicules
  const vehicules: Vehicule[] = V.map((v, i) => {
    const client = clients[v.c];
    return {
      id: `v${String(i + 1).padStart(2, "0")}`,
      client_id: client.id,
      marque: v.marque,
      modele: v.modele,
      version: v.version,
      motorisation: v.moto,
      energie: v.energie,
      couleur: v.couleur,
      couleur_hex: v.hex,
      carrosserie: v.carr,
      immatriculation: plaque(rnd),
      departement: DEPARTEMENTS[client.code_postal ?? ""] ?? "94",
      vin: vin(rnd, v.wmi, v.annee),
      date_mise_circulation: isoJour(v.annee, v.mois, 3 + Math.floor(rnd() * 24)),
      kilometrage: v.km,
      km_par_an: v.kmAn,
      date_dernier_ct: null,
      date_derniere_revision: null,
      km_derniere_revision: null,
      photo_url: null,
      cree_le: client.cree_le,
    };
  });
  // La Clio de Sophie Lambert est aussi la voiture de la carte grise SPÉCIMEN.
  vehicules[0].immatriculation = SPECIMEN_CARTE_GRISE.immatriculation;
  vehicules[0].vin = SPECIMEN_CARTE_GRISE.vin;
  vehicules[0].date_mise_circulation = SPECIMEN_CARTE_GRISE.date_premiere_immatriculation;

  const kmA = (v: Vehicule, joursAvant: number) => Math.max(500, Math.round((v.kilometrage - (v.km_par_an * joursAvant) / 365) / 10) * 10);

  // --- interventions (2 ans d'historique)
  const interventions: Intervention[] = [];
  const cartesVehicules = new Set(["v01", "v02", "v03", "v04", "v05", "v06", "v08", "v09"]);
  const mecanos = reglages.mecaniciens;

  const contenus: Record<TypeIntervention, (v: Vehicule) => { titre: string; lignes: Ligne[] }> = {
    revision: (v) => {
      const essence = v.energie === "Essence" || v.energie === "Hybride";
      const huile = v.energie === "Hybride" ? "t-huile-0w20" : "t-huile-5w30";
      const lignes = [
        ligneForfait("t-revision"),
        lignePiece(huile, 4.5),
        lignePiece("t-filtre-huile"),
        lignePiece("t-filtre-air"),
        lignePiece("t-filtre-habitacle"),
        ligneMo("Remplacement des filtres", 0.5),
      ];
      if (!essence && rnd() < 0.5) lignes.push(lignePiece("t-filtre-gazole"), ligneMo("Remplacement filtre à gazole", 0.5));
      if (essence && rnd() < 0.3) lignes.push(lignePiece("t-bougies", 4), ligneMo("Remplacement des bougies", 0.6));
      return { titre: "Révision constructeur", lignes };
    },
    vidange: (v) => ({
      titre: "Vidange et filtre à huile",
      lignes: [lignePiece(v.energie === "Hybride" ? "t-huile-0w20" : "t-huile-5w30", 4.5), lignePiece("t-filtre-huile"), ligneForfait("t-vidange")],
    }),
    freinage: () =>
      rnd() < 0.5
        ? { titre: "Plaquettes de frein avant", lignes: [lignePiece("t-plaquettes-av"), ligneMo("Remplacement plaquettes avant", 0.8)] }
        : {
            titre: "Disques et plaquettes avant",
            lignes: [lignePiece("t-disques-av"), lignePiece("t-plaquettes-av"), ligneMo("Remplacement disques et plaquettes avant", 1.2)],
          },
    pneus: (v) => {
      const ref = v.carrosserie === "suv" ? "t-pneu-215" : v.carrosserie === "citadine" ? "t-pneu-185" : "t-pneu-205";
      return {
        titre: "2 pneus avant et géométrie",
        lignes: [lignePiece(ref, 2), ligneForfait("t-montage-pneu"), ligneForfait("t-montage-pneu"), ligneForfait("t-geometrie")],
      };
    },
    distribution: () => ({
      titre: "Kit de distribution et pompe à eau",
      lignes: [lignePiece("t-kit-distri"), lignePiece("t-liquide-refroid"), ligneMo("Remplacement kit de distribution", 3.5)],
    }),
    embrayage: () => ({ titre: "Kit d'embrayage", lignes: [lignePiece("t-kit-embrayage"), ligneMo("Remplacement embrayage", 5)] }),
    climatisation: () => ({ titre: "Recharge de climatisation", lignes: [ligneForfait("t-recharge-clim"), lignePiece("t-filtre-habitacle"), ligneMo("Filtre habitacle", 0.3)] }),
    batterie: (v) => ({
      titre: "Remplacement batterie",
      lignes: [lignePiece(v.energie === "Diesel" ? "t-batterie-agm" : "t-batterie-60"), ligneMo("Remplacement et initialisation batterie", 0.4)],
    }),
    suspension: () => ({
      titre: "Amortisseurs avant et biellettes",
      lignes: [lignePiece("t-amortisseurs-av"), lignePiece("t-coupelles"), lignePiece("t-biellette", 2), ligneMo("Amortisseurs avant + biellettes", 2.6), ligneForfait("t-geometrie")],
    }),
    diagnostic: () => ({ titre: "Diagnostic électronique", lignes: [ligneForfait("t-diagnostic")] }),
    carrosserie: () => ({ titre: "Remplacement glace de rétroviseur", lignes: [lignePiece("t-retro-glace"), ligneMo("Remplacement glace de rétroviseur", 0.3)] }),
    ct: () => ({
      titre: "Pré-contrôle et ampoules",
      lignes: [ligneForfait("t-precontrole"), lignePiece("t-ampoule-h7", 2), ligneMo("Remplacement ampoules", 0.3), ligneForfait("t-reglage-phares")],
    }),
    reparation: () => ({ titre: "Courroie d'accessoires et galet", lignes: [lignePiece("t-courroie-acc"), lignePiece("t-galet-acc"), ligneMo("Courroie d'accessoires", 0.9)] }),
  };

  const ajouter = (vIndex: number, joursAvant: number, type: TypeIntervention, mecano?: string) => {
    const v = vehicules[vIndex];
    const j = ouvre(-joursAvant);
    const { titre, lignes } = contenus[type](v);
    const t = totauxLignes(lignes, reglages.tva_pct);
    interventions.push({
      id: "",
      vehicule_id: v.id,
      client_id: v.client_id,
      date: dateIso(j),
      km: kmA(v, -j),
      titre,
      type,
      lignes,
      total_ht: t.ht,
      total_ttc: t.ttc,
      mecanicien: mecano ?? mecanos[Math.floor(rnd() * mecanos.length)],
      facture_numero: "",
      statut_facture: "payee",
      dictee: null,
      cree_le: instant(j, 17, 30),
    });
  };

  // Dernière révision (jours) de chaque véhicule : les valeurs proches de 365 j déclenchent un rappel.
  const derniereRevision = [
    350, 120, 210, 160, 75, 40, 2, 300, 95, 140, 380, 200, 300, 200, 352, 65, 172, 230, 152, 359, 88, 150, 250, 371, 180, 112, 99, 290, 45, 135,
  ];
  // Dernier contrôle technique (jours) ; null = véhicule de moins de 4 ans sans CT.
  const dernierCt: (number | null)[] = [
    150, 600, 400, 330, 220, 610, 280, 160, 500, 250, 640, 300, 30, 712, 180, 60, 520, 718, 420, 200, 735, 90, 520, 350, 150, 470, 260, 560, 230, 640,
  ];

  vehicules.forEach((v, i) => {
    const r = derniereRevision[i];
    ajouter(i, r, "revision");
    if (r + 365 < 720) ajouter(i, r + 365 + Math.floor(rnd() * 20) - 10, "revision");
    const extras: TypeIntervention[] = ["freinage", "pneus", "batterie", "climatisation", "carrosserie", "reparation", "ct", "diagnostic", "suspension", "vidange"];
    const nb = 1 + Math.floor(rnd() * 3);
    for (let k = 0; k < nb; k++) {
      const quand = 20 + Math.floor(rnd() * 680);
      if (Math.abs(quand - r) < 15) continue;
      ajouter(i, quand, extras[Math.floor(rnd() * extras.length)]);
    }
    const ct = dernierCt[i];
    v.date_dernier_ct = ct === null ? null : dateIso(-ct);
  });

  // Semaine en cours et précédente : de quoi faire un vrai chiffre d'affaires.
  const recents: [number, number, TypeIntervention][] = [
    // 7 derniers jours
    [13, 0, "freinage"],
    [28, 0, "ct"],
    [16, 1, "pneus"],
    [24, 1, "batterie"],
    [12, 1, "distribution"],
    [25, 2, "distribution"],
    [14, 2, "climatisation"],
    [22, 2, "freinage"],
    [26, 3, "suspension"],
    [18, 3, "freinage"],
    [19, 4, "embrayage"],
    [11, 4, "pneus"],
    [23, 5, "distribution"],
    [27, 5, "reparation"],
    [10, 6, "freinage"],
    [20, 6, "vidange"],
    // 7 jours précédents
    [29, 8, "embrayage"],
    [17, 9, "pneus"],
    [15, 9, "freinage"],
    [12, 10, "batterie"],
    [21, 10, "reparation"],
    [24, 11, "climatisation"],
    [16, 12, "suspension"],
    [27, 12, "distribution"],
    [13, 13, "pneus"],
  ];
  for (const [vi, j, type] of recents) ajouter(vi, j, type);

  interventions.sort((a, b) => a.date.localeCompare(b.date));
  const compteurs: Record<string, number> = {};
  interventions.forEach((it, i) => {
    it.id = `i${String(i + 1).padStart(3, "0")}`;
    const annee = it.date.slice(0, 4);
    compteurs[annee] = (compteurs[annee] ?? 0) + 1;
    it.facture_numero = `F-${annee}-${String(compteurs[annee] + (annee === String(auj.a) ? 400 : 120)).padStart(4, "0")}`;
  });

  // Dernière révision et kilométrage du dernier passage.
  for (const v of vehicules) {
    const revs = interventions.filter((it) => it.vehicule_id === v.id && it.type === "revision");
    const der = revs[revs.length - 1];
    if (der) {
      v.date_derniere_revision = der.date;
      v.km_derniere_revision = der.km;
    }
    // Kilométrage connu = relevé du dernier passage (les voitures à l'atelier gardent le relevé du jour).
    if (cartesVehicules.has(v.id)) continue;
    const tous = interventions.filter((it) => it.vehicule_id === v.id);
    const dernier = tous[tous.length - 1];
    if (dernier) v.kilometrage = dernier.km;
  }

  // --- devis (6)
  const devis: Devis[] = [];
  const nouveauDevis = (
    n: number,
    vIndex: number,
    titre: string,
    statut: Devis["statut"],
    joursAvant: number,
    lignes: Ligne[],
    notes: string | null = null,
  ) => {
    const v = vehicules[vIndex];
    devis.push({
      id: `d${n}`,
      numero: `D-${auj.a}-${String(140 + n).padStart(4, "0")}`,
      client_id: v.client_id,
      vehicule_id: v.id,
      vehicule_info: null,
      statut,
      source: "manuel",
      titre,
      versions: [{ id: `d${n}-v1`, nom: "Devis", type: "standard", lignes }],
      validite_jours: reglages.validite_devis_jours,
      notes,
      recherche_id: null,
      cree_le: instant(ouvre(-joursAvant), 11, 15),
    });
  };
  nouveauDevis(1, 2, "Vanne EGR et nettoyage de l'admission", "en_attente", 1, [
    lignePiece("t-vanne-egr"),
    ligneMo("Remplacement vanne EGR", 2),
    ligneForfait("t-nettoyage-egr"),
    ligneForfait("t-diagnostic"),
  ]);
  nouveauDevis(2, 3, "Rétroviseur extérieur gauche électrique", "accepte", 3, [
    {
      id: idLigne(),
      type: "piece",
      libelle: "Rétroviseur extérieur gauche électrique (pièce de réemploi)",
      quantite: 1,
      prix_unitaire_ht: 79,
      occasion: true,
      source: "fournisseur de pièces de réemploi",
    },
    ligneMo("Dépose et pose rétroviseur, raccordement électrique", 0.8),
  ], "Le client a choisi la pièce issue de l'économie circulaire.");
  nouveauDevis(3, 4, "Kit d'embrayage", "accepte", 4, [lignePiece("t-kit-embrayage"), ligneMo("Remplacement embrayage", 5), lignePiece("t-liquide-frein")]);
  nouveauDevis(4, 9, "Kit de distribution et pompe à eau", "en_attente", 2, [
    lignePiece("t-kit-distri"),
    lignePiece("t-liquide-refroid"),
    lignePiece("t-courroie-acc"),
    ligneMo("Distribution + courroie d'accessoires", 3.9),
  ]);
  nouveauDevis(5, 10, "4 pneus et géométrie", "en_attente", 2, [
    lignePiece("t-pneu-205", 4),
    ligneForfait("t-montage-pneu"),
    ligneForfait("t-montage-pneu"),
    ligneForfait("t-montage-pneu"),
    ligneForfait("t-montage-pneu"),
    ligneForfait("t-geometrie"),
  ]);
  nouveauDevis(6, 21, "Amortisseurs avant et biellettes", "en_attente", 5, [
    lignePiece("t-amortisseurs-av"),
    lignePiece("t-coupelles"),
    lignePiece("t-biellette", 2),
    ligneMo("Amortisseurs avant + biellettes", 2.6),
    ligneForfait("t-geometrie"),
  ]);

  // --- atelier (8 voitures)
  const devisTotal = (id: string) => {
    const d = devis.find((x) => x.id === id)!;
    return totauxLignes(d.versions[0].lignes, reglages.tva_pct).ttc;
  };
  const cartes: [number, Etape, string, string, number | null, number | null, string | null, number][] = [
    // [véhicule, étape, travaux, mécano, heure promise (h décimale, aujourd'hui ; +24 = demain), montant TTC, devis, entrée (jours avant)]
    [1, "arrivee", "Bruit au freinage à l'avant et voyant ABS allumé", "Théo", 24 + 12, null, null, 0],
    [2, "diagnostic", "Perte de puissance, voyant moteur orange", "Yanis", 18, null, "d1", 1],
    [3, "attente_piece", "Rétroviseur gauche arraché — pièce de réemploi commandée", "Lucas", 48 + 17, null, "d2", 3],
    [4, "attente_piece", "Kit d'embrayage — livraison prévue demain matin", "Lucas", 24 + 18, null, "d3", 2],
    [5, "reparation", "Kit de distribution et pompe à eau", "Théo", 18.5, 892.4, null, 1],
    [0, "reparation", "Révision 45 000 km et plaquettes avant", "Yanis", 17, 389.9, null, 0],
    [7, "prete", "Disques et plaquettes avant, purge du liquide de frein", "Lucas", 16, 446.6, null, 1],
    [8, "rendue", "2 pneus avant et géométrie", "Théo", 10, 263.8, null, 1],
  ];
  const atelier: CarteAtelier[] = cartes.map(([vi, etape, travaux, mecano, heure, montant, devisId, entree], i) => {
    const v = vehicules[vi];
    let heurePromise: string | null = null;
    if (heure !== null) {
      const jours = Math.floor(heure / 24);
      const h = heure % 24;
      heurePromise = instant(ouvre(jours) === jours ? jours : jours + 1, Math.floor(h), Math.round((h % 1) * 60));
    }
    return {
      id: `a${i + 1}`,
      vehicule_id: v.id,
      client_id: v.client_id,
      etape,
      ordre: i,
      travaux,
      mecanicien: mecano,
      heure_promise: heurePromise,
      montant_estime_ttc: montant ?? (devisId ? devisTotal(devisId) : null),
      photo_url: null,
      devis_id: devisId,
      notes: null,
      entree_le: instant(ouvre(-entree), 8, 15 + i * 4),
      maj_le: instant(0, 8, 30 + i * 3),
    };
  });

  // --- rendez-vous de la semaine (lundi → samedi)
  const lundi = -((auj.js + 6) % 7);
  const motifs: [string, number][] = [
    ["Révision", 120],
    ["Vidange", 60],
    ["Pneus hiver (4)", 90],
    ["Bruit suspension — diagnostic", 60],
    ["Pré-contrôle technique", 45],
    ["Recharge clim", 60],
    ["Plaquettes avant", 90],
    ["Contre-visite CT", 30],
    ["Courroie d'accessoires", 90],
    ["Batterie", 30],
    ["Diagnostic voyant moteur", 60],
    ["Révision + filtre à gazole", 120],
    ["Géométrie", 45],
    ["Changement balais + ampoules", 30],
  ];
  const libres = vehicules.filter((v) => !atelier.some((c) => c.vehicule_id === v.id));
  const rendez_vous: RendezVous[] = motifs.map(([motif, duree], i) => {
    const jour = lundi + (i % 6);
    const heures = [8.5, 9.5, 10.5, 11, 14, 15, 16, 16.5];
    const h = jour - lundi === 5 ? [8.5, 9.5, 10.5][i % 3] : heures[(i * 3) % heures.length];
    const v = libres[(i * 5) % libres.length];
    return {
      id: `r${i + 1}`,
      client_id: v.client_id,
      vehicule_id: v.id,
      nom_libre: null,
      debut: instant(jour, Math.floor(h), Math.round((h % 1) * 60)),
      duree_min: duree,
      motif,
      statut: "confirme",
      source: "garage",
      mecanicien: mecanos[i % mecanos.length],
      rappel_id: null,
      cree_le: instant(lundi - 7 + (i % 5), 9),
    };
  });

  return {
    reglages,
    clients,
    vehicules,
    interventions,
    atelier,
    devis,
    messages: [],
    rappels: [],
    rendez_vous,
    tarifs,
    recherches: [],
  };
}
