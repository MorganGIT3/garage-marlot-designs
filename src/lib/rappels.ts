// Échéances d'entretien calculées depuis l'historique et la règle du garage
// (révision : tous les N mois ou N km, au premier des deux ; contrôle technique : tous les 2 ans, premier avant 4 ans).

import type { CarteAtelier, Client, Rappel, Reglages, Vehicule } from "@shared/types.ts";
import { dateCourte, isoJourParis, joursEntre, nombre } from "./format";

export interface Echeance {
  cle: string;
  vehicule: Vehicule;
  client: Client;
  motif: "revision" | "ct";
  echeance: string;
  joursRestants: number;
  raison: string;
  rappel: Rappel | null;
}

function ajouterJours(iso: string, jours: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + Math.round(jours));
  return d.toISOString().slice(0, 10);
}

function ajouterMois(iso: string, mois: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + mois);
  return d.toISOString().slice(0, 10);
}

export function calculerEcheances(
  donnees: { vehicules: Vehicule[]; clients: Client[]; rappels: Rappel[]; atelier: CarteAtelier[]; reglages: Reglages },
  maintenant: Date = new Date(),
): Echeance[] {
  const { vehicules, clients, rappels, atelier, reglages } = donnees;
  const auj = isoJourParis(maintenant);
  const aLAtelier = new Set(atelier.filter((c) => c.etape !== "rendue").map((c) => c.vehicule_id));
  const resultat: Echeance[] = [];

  for (const v of vehicules) {
    if (aLAtelier.has(v.id)) continue;
    const client = clients.find((c) => c.id === v.client_id);
    if (!client) continue;

    // Révision
    const base = v.date_derniere_revision ?? v.date_mise_circulation;
    if (base) {
      const parDate = ajouterMois(base, reglages.regle_revision_mois);
      const kmAn = Math.max(1000, v.km_par_an);
      const parKm = ajouterJours(base, (reglages.regle_revision_km / kmAn) * 365);
      const echeance = parKm < parDate ? parKm : parDate;
      const jours = joursEntre(auj, echeance);
      if (jours <= reglages.rappel_avance_jours) {
        const kmBase = v.km_derniere_revision ?? v.kilometrage;
        const kmEstime = Math.round((kmBase + (kmAn * Math.max(0, joursEntre(base, auj))) / 365) / 100) * 100;
        const raison =
          parKm < parDate
            ? `Environ ${nombre(kmEstime)} km estimés aujourd'hui (≈ ${nombre(kmAn)} km/an) : la règle des ${nombre(reglages.regle_revision_km)} km arrive avant les ${reglages.regle_revision_mois} mois.`
            : `Dernière révision le ${dateCourte(base)} : la règle est d'en faire une tous les ${reglages.regle_revision_mois} mois.`;
        resultat.push({
          cle: `${v.id}-revision-${echeance}`,
          vehicule: v,
          client,
          motif: "revision",
          echeance,
          joursRestants: jours,
          raison,
          rappel: rappels.find((r) => r.vehicule_id === v.id && r.motif === "revision" && r.echeance === echeance) ?? null,
        });
      }
    }

    // Contrôle technique
    let echeanceCt: string | null = null;
    let raisonCt = "";
    if (v.date_dernier_ct) {
      echeanceCt = ajouterMois(v.date_dernier_ct, 24);
      raisonCt = `Dernier contrôle technique le ${dateCourte(v.date_dernier_ct)} : à refaire tous les 2 ans.`;
    } else if (v.date_mise_circulation) {
      echeanceCt = ajouterMois(v.date_mise_circulation, 48);
      raisonCt = `Premier contrôle technique à faire avant les 4 ans de la voiture (mise en circulation le ${dateCourte(v.date_mise_circulation)}).`;
    }
    if (echeanceCt) {
      const jours = joursEntre(auj, echeanceCt);
      if (jours <= reglages.rappel_avance_jours) {
        resultat.push({
          cle: `${v.id}-ct-${echeanceCt}`,
          vehicule: v,
          client,
          motif: "ct",
          echeance: echeanceCt,
          joursRestants: jours,
          raison: raisonCt,
          rappel: rappels.find((r) => r.vehicule_id === v.id && r.motif === "ct" && r.echeance === echeanceCt) ?? null,
        });
      }
    }
  }
  return resultat.sort((a, b) => a.joursRestants - b.joursRestants);
}

export function rappelAFaire(e: Echeance): boolean {
  if (e.client.sms_optout) return false;
  return !e.rappel || e.rappel.statut === "a_valider" || e.rappel.statut === "echec";
}
