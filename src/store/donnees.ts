// Données du garage, gardées en mémoire pour une interface instantanée (idéal pour filmer).
// Mode serveur : chargées depuis Supabase via l'Edge Function, chaque modification est écrite en arrière-plan.
// Mode local (pas de VITE_SUPABASE_URL) : mêmes données de démo, conservées dans ce navigateur.

import { create } from "zustand";
import { toast } from "sonner";
import { genererDonneesDemo } from "@shared/demo.ts";
import { historiqueDemo } from "@/lib/simulation/historique";
import type { Donnees, NomTable, Reglages } from "@shared/types.ts";
import { appel, avecServeur, ErreurApi } from "@/lib/api";

const CLE_LOCALE = "garage-marlot-donnees-v1";

type Ligne<T extends NomTable> = Donnees[T][number];

interface EtatDonnees extends Donnees {
  pret: boolean;
  erreur: string | null;
  vide: boolean;
  mode: "serveur" | "local";
  charger(): Promise<void>;
  enregistrer<T extends NomTable>(table: T, lignes: Ligne<T> | Ligne<T>[]): void;
  supprimer<T extends NomTable>(table: T, ids: string[]): void;
  /** Applique une ligne déjà écrite par le serveur (ex. statut d'un SMS), sans la renvoyer. */
  appliquer<T extends NomTable>(table: T, lignes: Ligne<T> | Ligne<T>[]): void;
  majReglages(patch: Partial<Reglages>): void;
  reinitialiser(): Promise<void>;
  rafraichirTable<T extends NomTable>(table: T): Promise<void>;
}

/** Démo : ajoute quelques recherches de pièces déjà faites ce mois-ci. */
function avecHistorique(d: Donnees): Donnees {
  return { ...d, recherches: d.recherches.length ? d.recherches : historiqueDemo(d) };
}

const VIDE: Donnees = {
  reglages: genererDonneesDemo().reglages,
  clients: [],
  vehicules: [],
  interventions: [],
  atelier: [],
  devis: [],
  messages: [],
  rappels: [],
  rendez_vous: [],
  tarifs: [],
  recherches: [],
};

let fileEcriture: Promise<void> = Promise.resolve();
function enFile(tache: () => Promise<unknown>) {
  fileEcriture = fileEcriture
    .then(() => tache())
    .then(() => undefined)
    .catch((e: unknown) => {
      const message = e instanceof ErreurApi ? e.message : "Enregistrement impossible.";
      toast.error("Modification non enregistrée sur le serveur", { description: message });
    });
}

let minuteurLocal: ReturnType<typeof setTimeout> | null = null;
function sauverLocal(etat: Donnees) {
  if (minuteurLocal) clearTimeout(minuteurLocal);
  minuteurLocal = setTimeout(() => {
    try {
      const { reglages, clients, vehicules, interventions, atelier, devis, messages, rappels, rendez_vous, tarifs, recherches } = etat;
      localStorage.setItem(
        CLE_LOCALE,
        JSON.stringify({ reglages, clients, vehicules, interventions, atelier, devis, messages, rappels, rendez_vous, tarifs, recherches }),
      );
    } catch {
      // stockage plein ou indisponible : les données restent en mémoire
    }
  }, 300);
}

let minuteurReglages: ReturnType<typeof setTimeout> | null = null;

function fusionner<T extends { id: string }>(liste: T[], ajouts: T[]): T[] {
  const parId = new Map(ajouts.map((l) => [l.id, l]));
  const resultat = liste.map((l) => parId.get(l.id) ?? l);
  for (const l of ajouts) if (!liste.some((x) => x.id === l.id)) resultat.push(l);
  return resultat;
}

export const useDonnees = create<EtatDonnees>()((set, get) => ({
  ...VIDE,
  pret: false,
  erreur: null,
  vide: false,
  mode: avecServeur ? "serveur" : "local",

  async charger() {
    if (!avecServeur) {
      let donnees: Donnees | null = null;
      try {
        const brut = localStorage.getItem(CLE_LOCALE);
        if (brut) donnees = JSON.parse(brut) as Donnees;
      } catch {
        donnees = null;
      }
      if (!donnees) donnees = avecHistorique(genererDonneesDemo(new Date()));
      set({ ...donnees, reglages: { ...VIDE.reglages, ...donnees.reglages }, pret: true, erreur: null });
      return;
    }
    try {
      const { donnees, vide } = await appel<{ donnees: Donnees; vide: boolean }>("/donnees/charger");
      set({ ...donnees, pret: true, erreur: null, vide });
    } catch (e) {
      set({ pret: true, erreur: e instanceof ErreurApi ? e.message : "Chargement impossible." });
    }
  },

  enregistrer(table, lignes) {
    const liste = (Array.isArray(lignes) ? lignes : [lignes]) as { id: string }[];
    set({ [table]: fusionner(get()[table] as { id: string }[], liste) } as Partial<EtatDonnees>);
    if (get().mode === "local") sauverLocal(get());
    else enFile(() => appel("/donnees/enregistrer", { table, lignes: liste }));
  },

  supprimer(table, ids) {
    set({ [table]: (get()[table] as { id: string }[]).filter((l) => !ids.includes(l.id)) } as Partial<EtatDonnees>);
    if (get().mode === "local") sauverLocal(get());
    else enFile(() => appel("/donnees/supprimer", { table, ids }));
  },

  appliquer(table, lignes) {
    const liste = (Array.isArray(lignes) ? lignes : [lignes]) as { id: string }[];
    set({ [table]: fusionner(get()[table] as { id: string }[], liste) } as Partial<EtatDonnees>);
    if (get().mode === "local") sauverLocal(get());
  },

  majReglages(patch) {
    const reglages = { ...get().reglages, ...patch };
    set({ reglages });
    if (get().mode === "local") {
      sauverLocal(get());
      return;
    }
    if (minuteurReglages) clearTimeout(minuteurReglages);
    minuteurReglages = setTimeout(() => enFile(() => appel("/donnees/reglages", { valeur: get().reglages })), 500);
  },

  async reinitialiser() {
    if (get().mode === "local") {
      const donnees = avecHistorique(genererDonneesDemo(new Date()));
      set({ ...donnees, vide: false });
      sauverLocal(get());
      return;
    }
    const { donnees } = await appel<{ donnees: Donnees }>("/donnees/reinitialiser");
    set({ ...donnees, vide: false });
  },

  async rafraichirTable(table) {
    if (get().mode === "local") return;
    try {
      const { lignes } = await appel<{ lignes: Donnees[typeof table] }>("/donnees/table", { table });
      set({ [table]: lignes } as Partial<EtatDonnees>);
    } catch {
      // silencieux : nouvelle tentative au prochain cycle
    }
  },
}));

// ------------------------------------------------------------------ accès rapides

export function useParId() {
  const clients = useDonnees((s) => s.clients);
  const vehicules = useDonnees((s) => s.vehicules);
  return {
    client: (id: string | null | undefined) => clients.find((c) => c.id === id) ?? null,
    vehicule: (id: string | null | undefined) => vehicules.find((v) => v.id === id) ?? null,
  };
}
