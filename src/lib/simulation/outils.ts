// Outils du mode démo : pauses annulables, texte qui s'écrit, hasard reproductible
// (la même demande donne toujours le même résultat : pratique pour refaire une prise).

import type { Ligne, Reglages, Tarif } from "@shared/types.ts";
import { arrondi2, id } from "@/lib/utils";

export type Emettre = (evenement: string, donnees: unknown) => void;

export function pause(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((ok, ko) => {
    if (signal?.aborted) return ko(new DOMException("Annulé", "AbortError"));
    const t = setTimeout(ok, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      ko(new DOMException("Annulé", "AbortError"));
    });
  });
}

export function graine(texte: string): () => number {
  let h = 2166136261;
  for (const c of texte) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const choisir = <T,>(rnd: () => number, liste: T[]): T => liste[Math.floor(rnd() * liste.length)];

/** Envoie un texte morceau par morceau, comme un modèle qui écrit en direct. */
export async function ecrire(texte: string, emettre: Emettre, signal?: AbortSignal, vitesse = 1) {
  let i = 0;
  while (i < texte.length) {
    const pas = 2 + Math.floor(Math.random() * 4);
    emettre("texte", { t: texte.slice(i, i + pas) });
    i += pas;
    await pause((16 + Math.random() * 22) / vitesse, signal);
  }
}

export function normaliser(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, " ");
}

/** Même chiffrage que l'Edge Function : prix du tarif + marge, main-d'œuvre au taux horaire. */
export function chiffrer(
  brute: { type: "piece" | "mo" | "forfait"; tarif_id?: string | null; libelle?: string; quantite?: number; heures?: number; occasion_possible?: boolean },
  tarifs: Tarif[],
  r: Reglages,
): Ligne & { occasion_possible?: boolean } {
  const marge = 1 + r.marge_pieces_pct / 100;
  const tarif = brute.tarif_id ? tarifs.find((t) => t.id === brute.tarif_id) : undefined;
  if (brute.type === "mo") {
    return { id: id("l"), type: "mo", libelle: brute.libelle ?? "Main-d'œuvre", quantite: arrondi2(brute.heures ?? 1), prix_unitaire_ht: r.taux_horaire_ht, source: "taux horaire du garage" };
  }
  if (brute.type === "forfait" && tarif) {
    return {
      id: id("l"),
      type: "forfait",
      libelle: tarif.libelle,
      quantite: 1,
      prix_unitaire_ht: arrondi2(tarif.prix_achat_ht * marge + (tarif.temps_mo ?? 0) * r.taux_horaire_ht),
      tarif_id: tarif.id,
      source: "tarif du garage",
    };
  }
  if (tarif) {
    return {
      id: id("l"),
      type: "piece",
      libelle: tarif.libelle,
      reference: tarif.reference,
      quantite: arrondi2(brute.quantite ?? 1),
      prix_unitaire_ht: arrondi2(tarif.prix_achat_ht * marge),
      tarif_id: tarif.id,
      source: "tarif du garage",
      occasion_possible: brute.occasion_possible,
    };
  }
  return { id: id("l"), type: "piece", libelle: brute.libelle ?? "Pièce", quantite: brute.quantite ?? 1, prix_unitaire_ht: null, source: "prix à saisir" };
}
