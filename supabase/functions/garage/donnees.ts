// Lecture / écriture des données (tables verrouillées par RLS, accès par la clé service uniquement).

import { db, lireReglages, urlPublique, verifier } from "../_shared/db.ts";
import { genererDonneesDemo } from "../_shared/demo.ts";
import { HttpError, json, lireJson } from "../_shared/http.ts";
import type { Donnees, NomTable, Reglages } from "../_shared/types.ts";
import { TABLES } from "../_shared/types.ts";

function tableValide(nom: string): NomTable {
  if (!(TABLES as string[]).includes(nom)) throw new HttpError(400, "table", `Table inconnue : ${nom}`);
  return nom as NomTable;
}

async function toutLire(table: NomTable): Promise<unknown[]> {
  const lignes: unknown[] = [];
  const pas = 1000;
  for (let debut = 0; ; debut += pas) {
    const res = await db().from(table).select("*").range(debut, debut + pas - 1);
    const page = verifier(res, `Lecture ${table}`) as unknown[];
    lignes.push(...page);
    if (page.length < pas) break;
  }
  return lignes;
}

export async function charger(): Promise<Response> {
  const reglages = await lireReglages();
  const resultats = await Promise.all(TABLES.map((t) => toutLire(t)));
  const donnees = { reglages } as Donnees;
  TABLES.forEach((t, i) => {
    (donnees as unknown as Record<string, unknown[]>)[t] = resultats[i];
  });
  // Postgres renvoie les numeric en texte : on les remet en nombres.
  for (const it of donnees.interventions) {
    it.total_ht = Number(it.total_ht);
    it.total_ttc = Number(it.total_ttc);
  }
  for (const t of donnees.tarifs) {
    t.prix_achat_ht = Number(t.prix_achat_ht);
    t.temps_mo = t.temps_mo === null ? null : Number(t.temps_mo);
  }
  for (const c of donnees.atelier) c.montant_estime_ttc = c.montant_estime_ttc === null ? null : Number(c.montant_estime_ttc);
  return json({ donnees, vide: donnees.clients.length === 0 });
}

/** Relit une seule table (ex. les messages, pour voir arriver les réponses des clients). */
export async function lireTable(req: Request): Promise<Response> {
  const { table } = await lireJson<{ table: string }>(req);
  return json({ lignes: await toutLire(tableValide(table)) });
}

export async function enregistrer(req: Request): Promise<Response> {
  const { table, lignes } = await lireJson<{ table: string; lignes: Record<string, unknown>[] }>(req);
  const nom = tableValide(table);
  if (!Array.isArray(lignes) || lignes.length === 0) return json({ ok: true });
  verifier(await db().from(nom).upsert(lignes), `Enregistrement ${nom}`);
  return json({ ok: true });
}

export async function supprimer(req: Request): Promise<Response> {
  const { table, ids } = await lireJson<{ table: string; ids: string[] }>(req);
  const nom = tableValide(table);
  if (!Array.isArray(ids) || ids.length === 0) return json({ ok: true });
  verifier(await db().from(nom).delete().in("id", ids), `Suppression ${nom}`);
  return json({ ok: true });
}

export async function enregistrerReglages(req: Request): Promise<Response> {
  const { valeur } = await lireJson<{ valeur: Reglages }>(req);
  verifier(await db().from("reglages").upsert({ id: "garage", valeur, maj_le: new Date().toISOString() }), "Enregistrement des réglages");
  return json({ ok: true });
}

/** Efface tout et recharge les données de démo, datées par rapport à aujourd'hui. */
export async function reinitialiser(): Promise<Response> {
  const donnees = genererDonneesDemo(new Date());
  // Garde l'URL publique déjà réglée (liens des SMS).
  const actuels = await lireReglages();
  donnees.reglages.url_publique = actuels.url_publique ?? "";

  for (const t of [...TABLES].reverse()) {
    verifier(await db().from(t).delete().neq("id", ""), `Vidage ${t}`);
  }
  verifier(await db().from("reglages").upsert({ id: "garage", valeur: donnees.reglages, maj_le: new Date().toISOString() }), "Réglages");
  for (const t of TABLES) {
    const lignes = (donnees as unknown as Record<string, unknown[]>)[t];
    for (let i = 0; i < lignes.length; i += 500) {
      verifier(await db().from(t).insert(lignes.slice(i, i + 500)), `Insertion ${t}`);
    }
  }
  return json({ donnees, vide: false });
}

const TYPES_IMAGE: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Reçoit une photo (corps binaire) et la range dans le bucket public « photos ». */
export async function televerserPhoto(req: Request): Promise<Response> {
  const type = (req.headers.get("content-type") ?? "").split(";")[0].trim();
  const ext = TYPES_IMAGE[type];
  if (!ext) throw new HttpError(415, "format", "Format de photo non accepté (JPEG, PNG ou WebP).");
  const octets = new Uint8Array(await req.arrayBuffer());
  if (octets.byteLength > 9 * 1024 * 1024) throw new HttpError(413, "taille", "Photo trop lourde (9 Mo maximum).");
  const dossier = new URL(req.url).searchParams.get("dossier")?.replace(/[^a-z-]/g, "") || "atelier";
  const mois = new Date().toISOString().slice(0, 7);
  const chemin = `${dossier}/${mois}/${crypto.randomUUID()}.${ext}`;
  const res = await db().storage.from("photos").upload(chemin, octets, { contentType: type, upsert: false, cacheControl: "31536000" });
  if (res.error) throw new HttpError(500, "stockage", `Envoi de la photo impossible : ${res.error.message}`);
  return json({ url: urlPublique(chemin), chemin });
}
