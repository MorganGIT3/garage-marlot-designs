// État de la recherche de pièces. Il vit hors des composants : une lecture ou une recherche
// en cours continue même si on change de page, et on retrouve tout en revenant.

import { create } from "zustand";
import type { Recherche, ResultatRecherche, SourceVue, VehiculeInfo } from "@shared/types.ts";
import { flux } from "@/lib/api";
import type { ImagePrete } from "@/lib/image";
import { useDonnees } from "@/store/donnees";
import { trouverParPlaque, trouverParVin } from "@/lib/vehicules";
import { id } from "@/lib/utils";

export type CleChamp =
  | "immatriculation"
  | "marque"
  | "modele"
  | "version"
  | "motorisation"
  | "energie"
  | "vin"
  | "date_premiere_immatriculation"
  | "puissance_fiscale";

export const CHAMPS_AFFICHES: { cle: CleChamp; libelle: string }[] = [
  { cle: "immatriculation", libelle: "Immatriculation" },
  { cle: "marque", libelle: "Marque" },
  { cle: "modele", libelle: "Modèle" },
  { cle: "version", libelle: "Version" },
  { cle: "motorisation", libelle: "Motorisation" },
  { cle: "vin", libelle: "N° VIN" },
  { cle: "date_premiere_immatriculation", libelle: "1re immatriculation" },
];

export interface Champ {
  valeur: string | null;
  alerte: string | null;
}

export type Etape = "vehicule" | "piece" | "recherche" | "offres";

interface EtatRecherche {
  statut: "inactif" | "en_cours" | "fini" | "erreur";
  phase: "recherche" | "redaction" | "verification";
  sites: SourceVue[];
  requetes: string[];
  ouvertures: string[];
  note: string;
  debut: number;
  fin: number | null;
  erreur: unknown;
  resultat: ResultatRecherche | null;
  id: string | null;
}

interface EtatPieces {
  etape: Etape;
  mode: "choix" | "photo" | "plaque" | "manuel";
  photo: string | null;
  lecture: "inactif" | "en_cours" | "fini" | "erreur";
  erreurLecture: unknown;
  champs: Partial<Record<CleChamp, Champ>>;
  origine: "carte_grise" | "fiche" | "manuel" | "plaque" | null;
  vehiculeId: string | null;
  piece: string;
  recherche: EtatRecherche;
  choix: string | null;
  mo: number;
  devisOuvert: boolean;
  devisId: string | null;

  definir(p: Partial<EtatPieces>): void;
  reinitialiser(): void;
  choisirMode(m: EtatPieces["mode"]): void;
  lireCarteGrise(image: ImagePrete): Promise<void>;
  remplirDepuisFiche(vehiculeId: string): void;
  /** Plaque absente des fiches : identification du véhicule par la plaque. */
  chercherPlaque(plaque: string): Promise<void>;
  modifierChamp(cle: CleChamp, valeur: string): void;
  lancerRecherche(): Promise<void>;
  rouvrirRecherche(r: Recherche): void;
  /** Ouvre la recherche pour une voiture et une pièce déjà connues (depuis le CT par exemple). */
  preparer(vehiculeId: string | null, info: VehiculeInfo, piece: string): void;
}

const RECHERCHE_VIDE: EtatRecherche = {
  statut: "inactif",
  phase: "recherche",
  sites: [],
  requetes: [],
  ouvertures: [],
  note: "",
  debut: 0,
  fin: null,
  erreur: null,
  resultat: null,
  id: null,
};

const DEPART = {
  etape: "vehicule" as Etape,
  mode: "choix" as const,
  photo: null,
  lecture: "inactif" as const,
  erreurLecture: null,
  champs: {},
  origine: null,
  vehiculeId: null,
  piece: "",
  recherche: RECHERCHE_VIDE,
  choix: null,
  mo: 1,
  devisOuvert: false,
  devisId: null,
};

/** File d'affichage : les éléments reçus d'un coup s'affichent l'un après l'autre (lisible à l'écran). */
function fileAffichage<T>(intervalle: number, appliquer: (x: T) => void) {
  const file: T[] = [];
  let minuteur: ReturnType<typeof setTimeout> | null = null;
  let surVide: (() => void) | null = null;
  const tic = () => {
    const x = file.shift();
    if (x === undefined) {
      minuteur = null;
      surVide?.();
      surVide = null;
      return;
    }
    appliquer(x);
    minuteur = setTimeout(tic, intervalle);
  };
  return {
    ajouter(x: T) {
      file.push(x);
      if (!minuteur) tic();
    },
    attendre(): Promise<void> {
      if (!minuteur && file.length === 0) return Promise.resolve();
      return new Promise((ok) => {
        surVide = ok;
      });
    },
    vider() {
      file.length = 0;
      if (minuteur) clearTimeout(minuteur);
      minuteur = null;
    },
  };
}

let controleurLecture: AbortController | null = null;
let controleurRecherche: AbortController | null = null;

export function vehiculeInfo(champs: Partial<Record<CleChamp, Champ>>): VehiculeInfo {
  const v = (c: CleChamp) => champs[c]?.valeur ?? null;
  return {
    immatriculation: v("immatriculation"),
    marque: v("marque"),
    modele: v("modele"),
    version: v("version"),
    motorisation: v("motorisation"),
    energie: v("energie"),
    vin: v("vin"),
    date_premiere_immatriculation: v("date_premiere_immatriculation"),
    puissance_fiscale: v("puissance_fiscale"),
  };
}

export const usePieces = create<EtatPieces>()((set, get) => ({
  ...DEPART,

  definir: (p) => set(p),

  reinitialiser() {
    controleurLecture?.abort();
    controleurRecherche?.abort();
    set({ ...DEPART, recherche: { ...RECHERCHE_VIDE } });
  },

  choisirMode(mode) {
    controleurLecture?.abort();
    set({ mode, lecture: "inactif", champs: {}, photo: null, erreurLecture: null, vehiculeId: null, origine: mode === "manuel" ? "manuel" : null });
  },

  async lireCarteGrise(image) {
    controleurLecture?.abort();
    const ctrl = new AbortController();
    controleurLecture = ctrl;
    set({ mode: "photo", photo: image.dataUrl, lecture: "en_cours", champs: {}, erreurLecture: null, vehiculeId: null, origine: "carte_grise" });
    const file = fileAffichage<{ cle: CleChamp; valeur: string | null; alerte: string | null }>(170, (c) =>
      set((s) => ({ champs: { ...s.champs, [c.cle]: { valeur: c.valeur, alerte: c.alerte } } })),
    );
    try {
      await flux(
        "/ia/carte-grise",
        { image: image.base64, media_type: image.mediaType },
        (ev, d) => {
          if (ev === "champ") file.ajouter(d);
        },
        ctrl.signal,
      );
      await file.attendre();
      if (ctrl.signal.aborted) return;
      const { vehicules } = useDonnees.getState();
      const champs = get().champs;
      const connu = trouverParPlaque(vehicules, champs.immatriculation?.valeur ?? "") ?? trouverParVin(vehicules, champs.vin?.valeur);
      set({ lecture: "fini", vehiculeId: connu?.id ?? null });
    } catch (e) {
      file.vider();
      if (e instanceof DOMException && e.name === "AbortError") return;
      set({ lecture: "erreur", erreurLecture: e });
    }
  },

  remplirDepuisFiche(vehiculeId) {
    const v = useDonnees.getState().vehicules.find((x) => x.id === vehiculeId);
    if (!v) return;
    set({ mode: "plaque", lecture: "en_cours", champs: {}, vehiculeId: v.id, origine: "fiche", erreurLecture: null });
    const valeurs: [CleChamp, string | null][] = [
      ["immatriculation", v.immatriculation],
      ["marque", v.marque],
      ["modele", v.modele],
      ["version", v.version],
      ["motorisation", v.motorisation],
      ["energie", v.energie],
      ["vin", v.vin],
      ["date_premiere_immatriculation", v.date_mise_circulation ? v.date_mise_circulation.split("-").reverse().join("/") : null],
    ];
    const file = fileAffichage<[CleChamp, string | null]>(130, ([cle, valeur]) =>
      set((s) => ({ champs: { ...s.champs, [cle]: { valeur, alerte: valeur ? null : "Pas dans la fiche" } } })),
    );
    valeurs.forEach((x) => file.ajouter(x));
    void file.attendre().then(() => set({ lecture: "fini" }));
  },

  async chercherPlaque(plaque) {
    controleurLecture?.abort();
    const ctrl = new AbortController();
    controleurLecture = ctrl;
    set({ mode: "plaque", photo: null, lecture: "en_cours", champs: {}, erreurLecture: null, vehiculeId: null, origine: "plaque" });
    const file = fileAffichage<{ cle: CleChamp; valeur: string | null; alerte: string | null }>(150, (c) =>
      set((s) => ({ champs: { ...s.champs, [c.cle]: { valeur: c.valeur, alerte: c.alerte } } })),
    );
    try {
      await flux("/ia/plaque", { plaque }, (ev, d) => ev === "champ" && file.ajouter(d), ctrl.signal);
      await file.attendre();
      if (!ctrl.signal.aborted) set({ lecture: "fini" });
    } catch (e) {
      file.vider();
      if (e instanceof DOMException && e.name === "AbortError") return;
      set({ lecture: "erreur", erreurLecture: e });
    }
  },

  modifierChamp(cle, valeur) {
    set((s) => ({ champs: { ...s.champs, [cle]: { valeur: valeur.trim() || null, alerte: null } } }));
  },

  async lancerRecherche() {
    controleurRecherche?.abort();
    const ctrl = new AbortController();
    controleurRecherche = ctrl;
    const { champs, piece, vehiculeId } = get();
    set({
      etape: "recherche",
      choix: null,
      devisId: null,
      recherche: { ...RECHERCHE_VIDE, statut: "en_cours", debut: Date.now() },
    });
    const majRecherche = (f: (r: EtatRecherche) => Partial<EtatRecherche>) => set((s) => ({ recherche: { ...s.recherche, ...f(s.recherche) } }));
    const fileSites = fileAffichage<SourceVue>(120, (site) =>
      majRecherche((r) => (r.sites.some((x) => x.url === site.url) ? {} : { sites: [site, ...r.sites] })),
    );
    try {
      await flux(
        "/ia/pieces",
        { vehicule: vehiculeInfo(champs), piece: piece.trim(), vehicule_id: vehiculeId },
        (ev, d) => {
          if (ev === "site") fileSites.ajouter(d as SourceVue);
          else if (ev === "requete") majRecherche((r) => ({ requetes: [...r.requetes, String(d.texte)] }));
          else if (ev === "ouverture") majRecherche((r) => ({ ouvertures: [...r.ouvertures, String(d.url)] }));
          else if (ev === "note") majRecherche((r) => ({ note: (r.note + String(d.texte)).slice(-220) }));
          else if (ev === "etape") majRecherche(() => ({ phase: d.etape }));
          else if (ev === "resultat") {
            const resultat = d.resultat as ResultatRecherche;
            majRecherche(() => ({ resultat, id: d.id }));
            useDonnees.getState().appliquer("recherches", {
              id: d.id ?? id("s"),
              vehicule: vehiculeInfo(champs),
              vehicule_id: vehiculeId,
              piece: piece.trim(),
              resultat,
              cree_le: resultat.termine_le,
            });
          }
        },
        ctrl.signal,
      );
      await fileSites.attendre();
      if (ctrl.signal.aborted) return;
      const resultat = get().recherche.resultat;
      const meilleure = resultat?.offres.find((o) => o.compatibilite === "sure") ?? resultat?.offres[0] ?? null;
      majRecherche(() => ({ statut: "fini", fin: Date.now() }));
      set({ etape: "offres", choix: meilleure?.id ?? null, mo: resultat?.mo_heures ?? 1 });
    } catch (e) {
      fileSites.vider();
      if (e instanceof DOMException && e.name === "AbortError") return;
      majRecherche(() => ({ statut: "erreur", erreur: e, fin: Date.now() }));
    }
  },

  preparer(vehiculeId, info, piece) {
    controleurLecture?.abort();
    controleurRecherche?.abort();
    const v = vehiculeId ? useDonnees.getState().vehicules.find((x) => x.id === vehiculeId) : null;
    const source: VehiculeInfo = v
      ? {
          immatriculation: v.immatriculation,
          marque: v.marque,
          modele: v.modele,
          version: v.version,
          motorisation: v.motorisation,
          energie: v.energie,
          vin: v.vin,
          date_premiere_immatriculation: v.date_mise_circulation ? v.date_mise_circulation.split("-").reverse().join("/") : null,
        }
      : info;
    const champs: Partial<Record<CleChamp, Champ>> = {};
    for (const [cle, valeur] of Object.entries(source)) champs[cle as CleChamp] = { valeur: (valeur as string | null) ?? null, alerte: null };
    set({
      ...DEPART,
      recherche: { ...RECHERCHE_VIDE },
      etape: "piece",
      mode: "manuel",
      lecture: "fini",
      champs,
      origine: v ? "fiche" : "manuel",
      vehiculeId: v?.id ?? null,
      piece,
    });
  },

  rouvrirRecherche(r) {
    const champs: Partial<Record<CleChamp, Champ>> = {};
    for (const [cle, valeur] of Object.entries(r.vehicule)) champs[cle as CleChamp] = { valeur: (valeur as string | null) ?? null, alerte: null };
    const meilleure = r.resultat.offres.find((o) => o.compatibilite === "sure") ?? r.resultat.offres[0] ?? null;
    set({
      ...DEPART,
      etape: "offres",
      mode: "manuel",
      lecture: "fini",
      champs,
      origine: "fiche",
      vehiculeId: r.vehicule_id,
      piece: r.piece,
      recherche: { ...RECHERCHE_VIDE, statut: "fini", resultat: r.resultat, id: r.id, sites: r.resultat.sources, requetes: r.resultat.requetes },
      choix: meilleure?.id ?? null,
      mo: r.resultat.mo_heures ?? 1,
    });
  },
}));
