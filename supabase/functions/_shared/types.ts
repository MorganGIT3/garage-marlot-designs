// Types partagés entre le front (Vite) et les Edge Functions (Deno).
// Les noms de champs sont ceux des colonnes Postgres (snake_case) : aucune conversion.

export type Etape = "arrivee" | "diagnostic" | "attente_piece" | "reparation" | "prete" | "rendue";

export const ETAPES: Etape[] = ["arrivee", "diagnostic", "attente_piece", "reparation", "prete", "rendue"];

export const ETAPE_LIBELLE: Record<Etape, string> = {
  arrivee: "Arrivée",
  diagnostic: "Diagnostic",
  attente_piece: "Attente pièce",
  reparation: "En réparation",
  prete: "Prête",
  rendue: "Rendue",
};

export type Carrosserie = "citadine" | "compacte" | "berline" | "suv" | "break" | "utilitaire" | "monospace";

export interface Garage {
  nom: string;
  slogan: string;
  patron: string;
  adresse: string;
  code_postal: string;
  ville: string;
  telephone: string;
  email: string;
  siret: string;
  tva_intra: string;
  horaires: string;
}

export interface Reglages {
  garage: Garage;
  taux_horaire_ht: number;
  marge_pieces_pct: number;
  tva_pct: number;
  validite_devis_jours: number;
  mentions_devis: string;
  mention_occasion: string;
  envoi_auto: boolean;
  etapes_messages: Record<Etape, boolean>;
  modeles_messages: Record<Etape, string>;
  signature_sms: string;
  regle_revision_mois: number;
  regle_revision_km: number;
  rappel_avance_jours: number;
  mecaniciens: string[];
  url_publique: string;
}

export interface Client {
  id: string;
  civilite: "M." | "Mme" | null;
  prenom: string;
  nom: string;
  telephone: string;
  email: string | null;
  adresse: string | null;
  code_postal: string | null;
  ville: string | null;
  sms_optout: boolean;
  notes: string | null;
  cree_le: string;
}

export interface Vehicule {
  id: string;
  client_id: string;
  marque: string;
  modele: string;
  version: string | null;
  motorisation: string | null;
  energie: string | null;
  couleur: string;
  couleur_hex: string;
  carrosserie: Carrosserie;
  immatriculation: string;
  departement: string;
  vin: string | null;
  date_mise_circulation: string | null;
  kilometrage: number;
  km_par_an: number;
  date_dernier_ct: string | null;
  date_derniere_revision: string | null;
  km_derniere_revision: number | null;
  photo_url: string | null;
  cree_le: string;
}

export type TypeLigne = "piece" | "mo" | "forfait" | "divers";

export interface Ligne {
  id: string;
  type: TypeLigne;
  libelle: string;
  reference?: string | null;
  quantite: number;
  /** Prix unitaire HT. `null` = prix à saisir (jamais inventé). */
  prix_unitaire_ht: number | null;
  tarif_id?: string | null;
  occasion?: boolean;
  /** D'où vient le prix : « tarif garage », « opisto.fr vu à 14:32 »… */
  source?: string | null;
  note?: string | null;
}

export type TypeIntervention =
  | "revision"
  | "vidange"
  | "freinage"
  | "pneus"
  | "distribution"
  | "embrayage"
  | "climatisation"
  | "batterie"
  | "suspension"
  | "diagnostic"
  | "carrosserie"
  | "ct"
  | "reparation";

export interface Intervention {
  id: string;
  vehicule_id: string;
  client_id: string;
  date: string;
  km: number;
  titre: string;
  type: TypeIntervention;
  lignes: Ligne[];
  total_ht: number;
  total_ttc: number;
  mecanicien: string;
  facture_numero: string;
  statut_facture: "brouillon" | "emise" | "payee";
  dictee: string | null;
  cree_le: string;
}

export interface CarteAtelier {
  id: string;
  vehicule_id: string;
  client_id: string;
  etape: Etape;
  ordre: number;
  travaux: string;
  mecanicien: string;
  heure_promise: string | null;
  montant_estime_ttc: number | null;
  photo_url: string | null;
  devis_id: string | null;
  notes: string | null;
  entree_le: string;
  maj_le: string;
}

export interface VehiculeInfo {
  immatriculation?: string | null;
  marque?: string | null;
  modele?: string | null;
  version?: string | null;
  motorisation?: string | null;
  energie?: string | null;
  vin?: string | null;
  date_premiere_immatriculation?: string | null;
  puissance_fiscale?: string | null;
}

export interface VersionDevis {
  id: string;
  nom: string;
  type: "neuf" | "occasion" | "standard";
  lignes: Ligne[];
}

export interface Devis {
  id: string;
  numero: string;
  client_id: string | null;
  vehicule_id: string | null;
  vehicule_info: VehiculeInfo | null;
  statut: "brouillon" | "en_attente" | "accepte" | "refuse";
  source: "pieces" | "ct" | "manuel";
  titre: string;
  versions: VersionDevis[];
  validite_jours: number;
  notes: string | null;
  recherche_id: string | null;
  cree_le: string;
}

export type StatutMessage = "brouillon" | "a_valider" | "envoye" | "echec" | "recu" | "transfere";

export interface Message {
  id: string;
  client_id: string;
  vehicule_id: string | null;
  carte_id: string | null;
  sens: "sortant" | "entrant";
  canal: "sms" | "whatsapp" | "note";
  texte: string;
  photo_url: string | null;
  statut: StatutMessage;
  auteur: "ia" | "patron" | "client";
  fournisseur: string | null;
  fournisseur_id: string | null;
  erreur: string | null;
  jeton: string | null;
  saisi_test: boolean;
  cree_le: string;
}

export interface Rappel {
  id: string;
  client_id: string;
  vehicule_id: string;
  motif: "revision" | "ct";
  echeance: string;
  raison: string;
  texte: string | null;
  statut: "a_valider" | "envoye" | "echec" | "reserve" | "ignore";
  jeton: string;
  canal: "sms" | "whatsapp" | null;
  envoye_le: string | null;
  erreur: string | null;
  cree_le: string;
}

export interface RendezVous {
  id: string;
  client_id: string | null;
  vehicule_id: string | null;
  nom_libre: string | null;
  debut: string;
  duree_min: number;
  motif: string;
  statut: "confirme" | "demande" | "annule";
  source: "garage" | "lien_sms";
  mecanicien: string | null;
  rappel_id: string | null;
  cree_le: string;
}

export interface Tarif {
  id: string;
  categorie: string;
  libelle: string;
  reference: string | null;
  type: "piece" | "forfait";
  prix_achat_ht: number;
  temps_mo: number | null;
}

export interface Offre {
  id: string;
  site: string;
  url: string;
  titre: string;
  prix: number;
  port: number | null;
  total: number;
  etat: string;
  garantie: string | null;
  delai: string | null;
  photo: string | null;
  compatibilite: "sure" | "a_verifier";
  raison_compatibilite: string;
  reference: string | null;
  vendeur: string | null;
  vu_a: string;
  prix_verifie: boolean;
}

export interface OffreNeuf {
  site: string;
  url: string;
  titre: string;
  prix: number;
  port: number | null;
  total: number;
  reference: string | null;
  vu_a: string;
  prix_verifie: boolean;
}

export interface SourceVue {
  url: string;
  site: string;
  titre: string;
}

export interface ResultatRecherche {
  offres: Offre[];
  neuf: OffreNeuf | null;
  mo_heures: number | null;
  mo_justification: string | null;
  remarque: string | null;
  requetes: string[];
  sources: SourceVue[];
  rejetees: number;
  termine_le: string;
}

export interface Recherche {
  id: string;
  vehicule: VehiculeInfo;
  vehicule_id: string | null;
  piece: string;
  resultat: ResultatRecherche;
  cree_le: string;
}

export interface Donnees {
  reglages: Reglages;
  clients: Client[];
  vehicules: Vehicule[];
  interventions: Intervention[];
  atelier: CarteAtelier[];
  devis: Devis[];
  messages: Message[];
  rappels: Rappel[];
  rendez_vous: RendezVous[];
  tarifs: Tarif[];
  recherches: Recherche[];
}

export type NomTable = Exclude<keyof Donnees, "reglages">;

/** Ordre d'insertion (les clés étrangères pointent toujours vers une table plus haut). */
export const TABLES: NomTable[] = [
  "clients",
  "vehicules",
  "tarifs",
  "interventions",
  "devis",
  "atelier",
  "messages",
  "rappels",
  "rendez_vous",
  "recherches",
];
