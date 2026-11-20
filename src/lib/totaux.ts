import type { Devis, Ligne, Offre, OffreNeuf, Reglages, VersionDevis } from "@shared/types.ts";
import { arrondi2, id } from "./utils";

export interface Totaux {
  ht: number;
  tva: number;
  ttc: number;
  aSaisir: number;
}

export function totaux(lignes: Ligne[], tvaPct: number): Totaux {
  const ht = arrondi2(lignes.reduce((s, l) => s + (l.prix_unitaire_ht ?? 0) * l.quantite, 0));
  const tva = arrondi2((ht * tvaPct) / 100);
  return { ht, tva, ttc: arrondi2(ht + tva), aSaisir: lignes.filter((l) => l.prix_unitaire_ht === null).length };
}

export function totalLigne(l: Ligne): number {
  return arrondi2((l.prix_unitaire_ht ?? 0) * l.quantite);
}

export function totalDevisTtc(d: Devis, tvaPct: number): number {
  const v = d.versions.find((x) => x.type === "occasion") ?? d.versions[0];
  return v ? totaux(v.lignes, tvaPct).ttc : 0;
}

/**
 * Prix de vente HT d'une pièce achetée en ligne : prix payé TTC (port compris) ramené en HT,
 * puis marge du garage. Le même calcul s'applique au neuf et à l'occasion : la comparaison est juste.
 */
export function prixVentePiece(achatTtcPortCompris: number, r: Reglages): number {
  const ht = achatTtcPortCompris / (1 + r.tva_pct / 100);
  return arrondi2(ht * (1 + r.marge_pieces_pct / 100));
}

function heureVue(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function versionsDepuisRecherche(
  pieceSaisie: string,
  occasion: Offre,
  neuf: OffreNeuf | null,
  moHeures: number,
  r: Reglages,
): VersionDevis[] {
  const piece = pieceSaisie.trim().charAt(0).toUpperCase() + pieceSaisie.trim().slice(1);
  const mo = (): Ligne => ({
    id: id("l"),
    type: "mo",
    libelle: `Dépose et pose — ${piece}`,
    quantite: moHeures,
    prix_unitaire_ht: r.taux_horaire_ht,
    source: "taux horaire du garage",
  });
  const versions: VersionDevis[] = [];
  if (neuf) {
    versions.push({
      id: id("v"),
      nom: "Pièce neuve",
      type: "neuf",
      lignes: [
        {
          id: id("l"),
          type: "piece",
          libelle: `${piece} — pièce neuve`,
          reference: neuf.reference,
          quantite: 1,
          prix_unitaire_ht: prixVentePiece(neuf.total, r),
          occasion: false,
          source: `${neuf.site}, vu à ${heureVue(neuf.vu_a)}`,
        },
        mo(),
      ],
    });
  }
  versions.push({
    id: id("v"),
    nom: "Pièce d'occasion",
    type: "occasion",
    lignes: [
      {
        id: id("l"),
        type: "piece",
        libelle: `${piece} — pièce issue de l'économie circulaire (${occasion.etat.toLowerCase()})`,
        reference: occasion.reference,
        quantite: 1,
        prix_unitaire_ht: prixVentePiece(occasion.total, r),
        occasion: true,
        source: `${occasion.site}, vu à ${heureVue(occasion.vu_a)}`,
        note: occasion.garantie ? `Garantie : ${occasion.garantie}` : null,
      },
      mo(),
    ],
  });
  return versions;
}
