import type { Client, Devis, Donnees, Intervention, Vehicule } from "@shared/types.ts";
import type { DonneesDocument } from "@/pdf";

export function prochainNumero(prefixe: "D" | "F", existants: string[]): string {
  const annee = new Date().getFullYear();
  const debut = `${prefixe}-${annee}-`;
  const max = existants.filter((n) => n.startsWith(debut)).reduce((m, n) => Math.max(m, parseInt(n.slice(debut.length), 10) || 0), 0);
  return `${debut}${String(max + 1).padStart(4, "0")}`;
}

function clientDoc(c: Client | null | undefined): DonneesDocument["client"] {
  if (!c) return null;
  return {
    nom: `${c.civilite ? `${c.civilite} ` : ""}${c.prenom} ${c.nom}`,
    adresse: c.adresse ? `${c.adresse}, ${c.code_postal ?? ""} ${c.ville ?? ""}`.trim() : null,
    telephone: c.telephone,
    email: c.email,
  };
}

function vehiculeDoc(v: Vehicule | null | undefined, info?: Devis["vehicule_info"], km?: number | null): DonneesDocument["vehicule"] {
  if (v) return { libelle: `${v.marque} ${v.modele}${v.version ? ` — ${v.version}` : ""}`, immatriculation: v.immatriculation, vin: v.vin, km: km ?? v.kilometrage };
  if (info && (info.marque || info.modele)) {
    return {
      libelle: [info.marque, info.modele, info.version ? `— ${info.version}` : null].filter(Boolean).join(" "),
      immatriculation: info.immatriculation ?? null,
      vin: info.vin ?? null,
      km: null,
    };
  }
  return null;
}

export function documentDevis(devis: Devis, d: Pick<Donnees, "clients" | "vehicules" | "reglages">): DonneesDocument {
  const client = d.clients.find((c) => c.id === devis.client_id);
  const vehicule = d.vehicules.find((v) => v.id === devis.vehicule_id);
  const avecOccasion = devis.versions.some((v) => v.type === "occasion" || v.lignes.some((l) => l.occasion));
  return {
    type: "devis",
    numero: devis.numero,
    date: devis.cree_le,
    validiteJours: devis.validite_jours,
    garage: d.reglages.garage,
    client: clientDoc(client),
    vehicule: vehiculeDoc(vehicule, devis.vehicule_info),
    titre: devis.titre,
    versions: devis.versions,
    tvaPct: d.reglages.tva_pct,
    mentions: d.reglages.mentions_devis,
    mentionOccasion: avecOccasion || devis.source === "pieces" || devis.source === "ct" ? d.reglages.mention_occasion : null,
  };
}

export function documentFacture(it: Intervention, d: Pick<Donnees, "clients" | "vehicules" | "reglages">): DonneesDocument {
  const client = d.clients.find((c) => c.id === it.client_id);
  const vehicule = d.vehicules.find((v) => v.id === it.vehicule_id);
  return {
    type: "facture",
    numero: it.facture_numero,
    date: it.cree_le,
    garage: d.reglages.garage,
    client: clientDoc(client),
    vehicule: vehiculeDoc(vehicule, null, it.km),
    titre: it.titre,
    versions: [{ nom: "Facture", type: "standard", lignes: it.lignes }],
    tvaPct: d.reglages.tva_pct,
    mentions: "",
    mentionOccasion: it.lignes.some((l) => l.occasion) ? d.reglages.mention_occasion : null,
    piedFacture: `Travaux réalisés par ${it.mecanicien || "l'atelier"}. Paiement à réception. En cas de retard, pénalités au taux légal et indemnité forfaitaire de 40 € pour frais de recouvrement (professionnels).`,
  };
}
