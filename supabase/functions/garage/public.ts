// Pages publiques (sans PIN, accès par jeton aléatoire) :
//  - /v/:jeton : la photo et le message envoyés au client ;
//  - /r/:jeton : réservation d'un créneau depuis un rappel, et désinscription.

import { db, lireReglages, verifier } from "../_shared/db.ts";
import { heureParis, jourParis } from "../_shared/demo.ts";
import { HttpError, json, lireJson, nouvelId } from "../_shared/http.ts";
import type { Client, Message, Rappel, RendezVous, Vehicule } from "../_shared/types.ts";

function vehiculePublic(v: Vehicule | null) {
  if (!v) return null;
  return { marque: v.marque, modele: v.modele, couleur: v.couleur, couleur_hex: v.couleur_hex, carrosserie: v.carrosserie, immatriculation: v.immatriculation, departement: v.departement };
}

async function garagePublic() {
  const r = await lireReglages();
  return { nom: r.garage.nom, slogan: r.garage.slogan, adresse: r.garage.adresse, code_postal: r.garage.code_postal, ville: r.garage.ville, telephone: r.garage.telephone, horaires: r.garage.horaires };
}

export async function messagePublic(jeton: string): Promise<Response> {
  if (!jeton || jeton.length < 8) throw new HttpError(404, "introuvable", "Lien invalide.");
  const m = verifier(await db().from("messages").select("*").eq("jeton", jeton).maybeSingle(), "Lecture du message") as Message | null;
  if (!m) throw new HttpError(404, "introuvable", "Ce lien n'existe pas ou a expiré.");
  const v = m.vehicule_id ? (verifier(await db().from("vehicules").select("*").eq("id", m.vehicule_id).maybeSingle(), "Lecture véhicule") as Vehicule | null) : null;
  const c = verifier(await db().from("clients").select("prenom").eq("id", m.client_id).maybeSingle(), "Lecture client") as Pick<Client, "prenom"> | null;
  return json({ message: { texte: m.texte, photo_url: m.photo_url, cree_le: m.cree_le }, client: { prenom: c?.prenom ?? "" }, vehicule: vehiculePublic(v), garage: await garagePublic() });
}

const OUVERTURE: Record<number, [number, number][]> = {
  1: [[8, 12], [14, 18]],
  2: [[8, 12], [14, 18]],
  3: [[8, 12], [14, 18]],
  4: [[8, 12], [14, 18]],
  5: [[8, 12], [14, 18]],
  6: [[8.5, 12]],
};

/** Créneaux d'1 h libres sur les 10 prochains jours ouvrés (au plus 2 voitures en même temps). */
function creneauxLibres(rdvs: RendezVous[], maintenant: Date): string[] {
  const libres: string[] = [];
  const auj = jourParis(maintenant);
  for (let j = 1; libres.length < 60 && j < 16; j++) {
    const d = new Date(Date.UTC(auj.a, auj.m, auj.j + j));
    const plages = OUVERTURE[d.getUTCDay()];
    if (!plages) continue;
    for (const [debut, fin] of plages) {
      for (let h = debut; h + 1 <= fin; h += 1) {
        const instant = heureParis(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), Math.floor(h), (h % 1) * 60);
        const t0 = instant.getTime();
        const t1 = t0 + 3600_000;
        const occupes = rdvs.filter((r) => {
          if (r.statut === "annule") return false;
          const r0 = new Date(r.debut).getTime();
          const r1 = r0 + r.duree_min * 60_000;
          return r0 < t1 && r1 > t0;
        }).length;
        if (occupes < 2) libres.push(instant.toISOString());
      }
    }
  }
  return libres;
}

async function rappelParJeton(jeton: string): Promise<Rappel> {
  if (!jeton || jeton.length < 8) throw new HttpError(404, "introuvable", "Lien invalide.");
  const r = verifier(await db().from("rappels").select("*").eq("jeton", jeton).maybeSingle(), "Lecture du rappel") as Rappel | null;
  if (!r) throw new HttpError(404, "introuvable", "Ce lien n'existe pas ou a expiré.");
  return r;
}

export async function rappelPublic(jeton: string): Promise<Response> {
  const r = await rappelParJeton(jeton);
  const [v, c, rdvs] = await Promise.all([
    db().from("vehicules").select("*").eq("id", r.vehicule_id).maybeSingle(),
    db().from("clients").select("prenom, sms_optout").eq("id", r.client_id).maybeSingle(),
    db().from("rendez_vous").select("*").gte("debut", new Date().toISOString()),
  ]);
  const vehicule = verifier(v, "Lecture véhicule") as Vehicule | null;
  const client = verifier(c, "Lecture client") as Pick<Client, "prenom" | "sms_optout"> | null;
  const deja = (verifier(rdvs, "Lecture agenda") as RendezVous[]).find((x) => x.rappel_id === r.id && x.statut !== "annule") ?? null;
  return json({
    rappel: { motif: r.motif, echeance: r.echeance, statut: r.statut },
    client: { prenom: client?.prenom ?? "", desinscrit: client?.sms_optout ?? false },
    vehicule: vehiculePublic(vehicule),
    garage: await garagePublic(),
    rendez_vous: deja ? { debut: deja.debut, statut: deja.statut } : null,
    creneaux: deja ? [] : creneauxLibres(verifier(rdvs, "Lecture agenda") as RendezVous[], new Date()),
  });
}

export async function reserverPublic(req: Request): Promise<Response> {
  const { jeton, debut } = await lireJson<{ jeton: string; debut: string }>(req);
  const r = await rappelParJeton(jeton);
  const rdvs = verifier(await db().from("rendez_vous").select("*").gte("debut", new Date().toISOString()), "Lecture agenda") as RendezVous[];
  if (rdvs.some((x) => x.rappel_id === r.id && x.statut !== "annule")) throw new HttpError(409, "deja", "Un rendez-vous est déjà demandé pour ce rappel.");
  if (!creneauxLibres(rdvs, new Date()).includes(debut)) throw new HttpError(409, "pris", "Ce créneau vient d'être pris. Choisissez-en un autre.");
  const rdv: RendezVous = {
    id: nouvelId("r"),
    client_id: r.client_id,
    vehicule_id: r.vehicule_id,
    nom_libre: null,
    debut,
    duree_min: r.motif === "ct" ? 45 : 90,
    motif: r.motif === "ct" ? "Pré-contrôle technique (réservé par SMS)" : "Révision (réservée par SMS)",
    statut: "demande",
    source: "lien_sms",
    mecanicien: null,
    rappel_id: r.id,
    cree_le: new Date().toISOString(),
  };
  verifier(await db().from("rendez_vous").insert(rdv), "Création du rendez-vous");
  verifier(await db().from("rappels").update({ statut: "reserve" }).eq("id", r.id), "Mise à jour du rappel");
  return json({ ok: true, rendez_vous: { debut: rdv.debut, statut: rdv.statut } });
}

export async function stopPublic(req: Request): Promise<Response> {
  const { jeton } = await lireJson<{ jeton: string }>(req);
  const r = await rappelParJeton(jeton);
  verifier(await db().from("clients").update({ sms_optout: true }).eq("id", r.client_id), "Désinscription");
  return json({ ok: true });
}
