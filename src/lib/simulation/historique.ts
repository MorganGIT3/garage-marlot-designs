// Mode démo : quelques recherches de pièces déjà faites ce mois-ci, pour que l'historique
// et les chiffres du tableau de bord ne partent pas de zéro. Sites et prix inventés.

import type { Donnees, Offre, Recherche } from "@shared/types.ts";
import { arrondi2 } from "@/lib/utils";
import { graine } from "./outils";

const EXEMPLES: { piece: string; neuf: number; occasion: [number, number]; mo: number }[] = [
  { piece: "rétroviseur gauche", neuf: 189.9, occasion: [42, 98], mo: 0.8 },
  { piece: "alternateur", neuf: 289, occasion: [79, 165], mo: 1.5 },
  { piece: "phare avant droit", neuf: 329, occasion: [89, 189], mo: 0.8 },
  { piece: "compresseur de clim", neuf: 449, occasion: [139, 259], mo: 2.5 },
  { piece: "démarreur", neuf: 219, occasion: [65, 129], mo: 1.2 },
  { piece: "feu arrière gauche", neuf: 119, occasion: [32, 69], mo: 0.4 },
  { piece: "pare-chocs avant", neuf: 279, occasion: [85, 169], mo: 1.2 },
  { piece: "moteur d'essuie-glace", neuf: 139, occasion: [39, 79], mo: 1 },
  { piece: "turbo", neuf: 890, occasion: [319, 529], mo: 3.5 },
];

const SITES = ["casse-des-tilleuls.fr", "reemploi-autopieces.fr", "occazpieces-idf.fr", "vhu-valdemarne.fr", "secondevie-pieces.fr", "labonnecasse-auto.fr"];
const SITES_NEUF = ["pieces-neuves-direct.fr", "neuf-auto-pieces.fr", "equipauto-neuf.fr"];

export function historiqueDemo(d: Donnees, maintenant = new Date()): Recherche[] {
  const rnd = graine("historique-garage-marlot");
  const pick = <T,>(t: T[]) => t[Math.floor(rnd() * t.length)];
  const jourDuMois = maintenant.getDate();
  const nombre = Math.min(EXEMPLES.length, Math.max(3, jourDuMois));
  const recherches: Recherche[] = [];

  for (let i = 0; i < nombre; i++) {
    const ex = EXEMPLES[i];
    const v = d.vehicules[(i * 3 + 1) % Math.max(1, d.vehicules.length)];
    // Réparties sur le mois en cours, la plus récente hier.
    const ilYaJours = Math.min(jourDuMois - 1, 1 + Math.floor((i * (jourDuMois - 1)) / nombre));
    const date = new Date(maintenant.getTime() - Math.max(0, ilYaJours) * 86400000 - (2 + i) * 3600000);
    const vuA = date.toISOString();
    const slug = ex.piece.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    const nb = 4 + Math.floor(rnd() * 3);
    const offres: Offre[] = Array.from({ length: nb }, (_, k): Offre => {
      const [min, max] = ex.occasion;
      const prix = arrondi2(Math.round((min + rnd() * (max - min)) * 10) / 10 - 0.1);
      const port = pick([0, 6.9, 9.9, 12.5, 7.5]);
      const site = SITES[(i + k) % SITES.length];
      return {
        id: `oh${i}-${k}`,
        site,
        url: `https://www.${site}/${slug}-${100 + k}`,
        titre: `${ex.piece.charAt(0).toUpperCase()}${ex.piece.slice(1)} ${v?.marque ?? ""} ${v?.modele ?? ""} — pièce d'occasion garantie`.replace(/\s+/g, " "),
        prix,
        port,
        total: arrondi2(prix + port),
        etat: pick(["Occasion — très bon état", "Occasion — bon état", "Reconditionné"]),
        garantie: pick(["3 mois", "6 mois", "1 an"]),
        delai: pick(["24-48 h", "48-72 h", "3-5 jours"]),
        photo: null,
        compatibilite: k < 2 ? "sure" : "a_verifier",
        raison_compatibilite: k < 2 ? "Même référence constructeur que la voiture." : "Années de compatibilité larges : comparer la référence constructeur.",
        reference: null,
        vendeur: null,
        vu_a: vuA,
        prix_verifie: true,
      };
    }).sort((a, b) => a.total - b.total);
    const neufPrix = arrondi2(ex.neuf * (0.95 + rnd() * 0.1));
    const siteNeuf = pick(SITES_NEUF);
    recherches.push({
      id: `rh${i + 1}`,
      vehicule: v
        ? { immatriculation: v.immatriculation, marque: v.marque, modele: v.modele, version: v.version, motorisation: v.motorisation, energie: v.energie }
        : { marque: "Renault", modele: "Clio" },
      vehicule_id: v?.id ?? null,
      piece: ex.piece,
      cree_le: vuA,
      resultat: {
        offres,
        neuf: { site: siteNeuf, url: `https://www.${siteNeuf}/${slug}`, titre: `${ex.piece} neuf`, prix: neufPrix, port: 0, total: neufPrix, reference: null, vu_a: vuA, prix_verifie: true },
        mo_heures: ex.mo,
        mo_justification: `Estimation au barème habituel, environ ${String(ex.mo).replace(".", ",")} h.`,
        remarque: null,
        requetes: [`${ex.piece} ${v?.marque ?? ""} ${v?.modele ?? ""} occasion`.toLowerCase()],
        sources: offres.map((o) => ({ url: o.url, site: o.site, titre: o.titre })),
        rejetees: Math.floor(rnd() * 4),
        termine_le: vuA,
      },
    });
  }
  return recherches;
}
