// Mode démo : l'app « fait semblant » de marcher, sans serveur ni clé.
// Mêmes événements que l'Edge Function (champs, sites, offres, texte qui s'écrit…), avec un rythme réaliste.
// Activé automatiquement quand VITE_SUPABASE_URL n'est pas renseigné.

import type { Message, Rappel, RendezVous } from "@shared/types.ts";
import { heureParis, jourParis } from "@shared/demo.ts";
import { useDonnees } from "@/store/donnees";
import { id } from "@/lib/utils";
import { pause, type Emettre } from "./outils";
import { simulerCarteGrise, simulerPlaque, simulerPv } from "./documents";
import { simulerFacture } from "./facture";
import { simulerPieces } from "./pieces";
import { simulerMessage, simulerRappel, simulerReponse } from "./textes";

export const STATUT_DEMO = { pin: true, anthropic: true, sms: "brevo" as const, entrant: true };

export async function simulerFlux(chemin: string, corps: any, emettre: Emettre, signal?: AbortSignal): Promise<void> {
  switch (chemin) {
    case "/ia/carte-grise":
      return simulerCarteGrise(emettre, signal);
    case "/ia/plaque":
      return simulerPlaque(corps.plaque, emettre, signal);
    case "/ia/pieces":
      return simulerPieces(corps, emettre, signal);
    case "/ia/pv":
      return simulerPv(emettre, signal);
    case "/ia/facture":
      return simulerFacture(corps, emettre, signal);
    case "/ia/message":
      return simulerMessage(corps, emettre, signal);
    case "/ia/reponse":
      return simulerReponse(corps, emettre, signal);
    case "/ia/rappel":
      return simulerRappel(corps, emettre, signal);
  }
  throw new Error(`Fonction de démo inconnue : ${chemin}`);
}

export async function simulerAppel<T>(chemin: string): Promise<T> {
  if (chemin === "/sms/envoyer") {
    await pause(650 + Math.random() * 500);
    return { ok: true, fournisseur: "sms", id: id("sim"), envoye_le: new Date().toISOString() } as T;
  }
  await pause(150);
  return { ok: true } as T;
}

/** Photo gardée dans le navigateur (version légère) au lieu d'être envoyée au serveur. */
export async function photoDemo(blob: Blob): Promise<string> {
  const bmp = await createImageBitmap(blob);
  const ratio = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * ratio);
  c.height = Math.round(bmp.height * ratio);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  await pause(450);
  return c.toDataURL("image/jpeg", 0.72);
}

// ------------------------------------------------------------------ pages publiques (même appareil)

const OUVERTURE: Record<number, [number, number][]> = { 1: [[8, 12], [14, 18]], 2: [[8, 12], [14, 18]], 3: [[8, 12], [14, 18]], 4: [[8, 12], [14, 18]], 5: [[8, 12], [14, 18]], 6: [[8.5, 12]] };

function creneaux(rdvs: RendezVous[]): string[] {
  const libres: string[] = [];
  const auj = jourParis(new Date());
  for (let j = 1; libres.length < 60 && j < 16; j++) {
    const d = new Date(Date.UTC(auj.a, auj.m, auj.j + j));
    for (const [debut, fin] of OUVERTURE[d.getUTCDay()] ?? []) {
      for (let h = debut; h + 1 <= fin; h += 1) {
        const instant = heureParis(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), Math.floor(h), (h % 1) * 60);
        const t0 = instant.getTime();
        const occupes = rdvs.filter((r) => r.statut !== "annule" && new Date(r.debut).getTime() < t0 + 3600_000 && new Date(r.debut).getTime() + r.duree_min * 60_000 > t0).length;
        if (occupes < 2) libres.push(instant.toISOString());
      }
    }
  }
  return libres;
}

export async function simulerPublic<T>(chemin: string, params: Record<string, string>, corps?: any): Promise<T> {
  const store = useDonnees.getState();
  if (!store.pret) await store.charger();
  const d = useDonnees.getState();
  const garage = d.reglages.garage;
  await pause(300);
  const vehiculePublic = (vid: string | null) => {
    const v = d.vehicules.find((x) => x.id === vid);
    return v ? { marque: v.marque, modele: v.modele, couleur: v.couleur, couleur_hex: v.couleur_hex, carrosserie: v.carrosserie, immatriculation: v.immatriculation, departement: v.departement } : null;
  };

  if (chemin === "/message") {
    const m = d.messages.find((x: Message) => x.jeton === params.jeton);
    if (!m) throw new Error("Ce lien n'existe pas ou a expiré.");
    return {
      message: { texte: m.texte, photo_url: m.photo_url, cree_le: m.cree_le },
      client: { prenom: d.clients.find((c) => c.id === m.client_id)?.prenom ?? "" },
      vehicule: vehiculePublic(m.vehicule_id),
      garage,
    } as T;
  }

  const jeton = params.jeton ?? corps?.jeton;
  const r = d.rappels.find((x: Rappel) => x.jeton === jeton);
  if (!r) throw new Error("Ce lien n'existe pas ou a expiré.");
  const client = d.clients.find((c) => c.id === r.client_id);

  if (chemin === "/stop") {
    if (client) d.enregistrer("clients", { ...client, sms_optout: true });
    return { ok: true } as T;
  }
  if (chemin === "/rappel" && corps?.debut) {
    const rdv: RendezVous = {
      id: id("r"),
      client_id: r.client_id,
      vehicule_id: r.vehicule_id,
      nom_libre: null,
      debut: corps.debut,
      duree_min: r.motif === "ct" ? 45 : 90,
      motif: r.motif === "ct" ? "Pré-contrôle technique (réservé par SMS)" : "Révision (réservée par SMS)",
      statut: "demande",
      source: "lien_sms",
      mecanicien: null,
      rappel_id: r.id,
      cree_le: new Date().toISOString(),
    };
    d.enregistrer("rendez_vous", rdv);
    d.enregistrer("rappels", { ...r, statut: "reserve" });
    return { ok: true, rendez_vous: { debut: rdv.debut, statut: rdv.statut } } as T;
  }
  const deja = d.rendez_vous.find((x) => x.rappel_id === r.id && x.statut !== "annule") ?? null;
  return {
    rappel: { motif: r.motif, echeance: r.echeance, statut: r.statut },
    client: { prenom: client?.prenom ?? "", desinscrit: client?.sms_optout ?? false },
    vehicule: vehiculePublic(r.vehicule_id),
    garage,
    rendez_vous: deja ? { debut: deja.debut, statut: deja.statut } : null,
    creneaux: deja ? [] : creneaux(d.rendez_vous.filter((x) => new Date(x.debut).getTime() > Date.now())),
  } as T;
}
