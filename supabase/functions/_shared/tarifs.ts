// Conversion des lignes proposées par l'IA en lignes chiffrées AU TARIF DU GARAGE.
// L'IA choisit l'article (tarif_id) et les quantités ; le prix vient toujours du tarif et des réglages.
// Pièce absente du tarif = prix `null` (« prix à saisir »), jamais inventé.

import { nouvelId } from "./http.ts";
import type { Ligne, Reglages, Tarif } from "./types.ts";

export interface LigneBrute {
  type?: string;
  tarif_id?: string | null;
  libelle?: string;
  quantite?: number;
  heures?: number;
  occasion_possible?: boolean;
}

const arrondi2 = (n: number) => Math.round(n * 100) / 100;

export function tarifsTexte(tarifs: Tarif[]): string {
  return tarifs
    .map((t) => `${t.id} | ${t.libelle}${t.reference ? ` (${t.reference})` : ""} | ${t.temps_mo !== null ? `${String(t.temps_mo).replace(".", ",")} h` : "—"}`)
    .join("\n");
}

export function chiffrerLigne(brute: LigneBrute, tarifs: Tarif[], reglages: Reglages): (Ligne & { occasion_possible?: boolean }) | null {
  const marge = 1 + reglages.marge_pieces_pct / 100;
  const taux = reglages.taux_horaire_ht;
  const tarif = brute.tarif_id ? tarifs.find((t) => t.id === brute.tarif_id) : undefined;
  const type = brute.type === "mo" || brute.type === "forfait" ? brute.type : "piece";

  if (type === "mo") {
    const heures = Number(brute.heures ?? brute.quantite ?? 0);
    if (!(heures > 0) || heures > 40) return null;
    return {
      id: nouvelId("l"),
      type: "mo",
      libelle: brute.libelle?.trim() || "Main-d'œuvre",
      quantite: arrondi2(heures),
      prix_unitaire_ht: taux,
      source: "taux horaire du garage",
    };
  }

  if (type === "forfait" && tarif) {
    return {
      id: nouvelId("l"),
      type: "forfait",
      libelle: tarif.libelle,
      quantite: 1,
      prix_unitaire_ht: arrondi2(tarif.prix_achat_ht * marge + (tarif.temps_mo ?? 0) * taux),
      tarif_id: tarif.id,
      source: "tarif du garage",
    };
  }

  const quantite = Number(brute.quantite ?? 1);
  if (!(quantite > 0) || quantite > 50) return null;
  if (tarif) {
    return {
      id: nouvelId("l"),
      type: "piece",
      libelle: tarif.libelle,
      reference: tarif.reference,
      quantite: arrondi2(quantite),
      prix_unitaire_ht: arrondi2(tarif.prix_achat_ht * marge),
      tarif_id: tarif.id,
      source: "tarif du garage",
      occasion_possible: brute.occasion_possible === true,
    };
  }
  if (!brute.libelle?.trim()) return null;
  return {
    id: nouvelId("l"),
    type: "piece",
    libelle: brute.libelle.trim(),
    quantite: arrondi2(quantite),
    prix_unitaire_ht: null,
    source: "prix à saisir",
    occasion_possible: brute.occasion_possible === true,
  };
}
