// Remplit la base Supabase avec les données de démo (dates calculées par rapport à aujourd'hui).
// Passe par l'Edge Function « garage » (route protégée par le code PIN) : aucune clé service sur ton ordinateur.
// Usage : npm run seed            (lit .env.local : VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, GARAGE_PIN)
//         npm run seed -- 482915  (PIN en argument)

import { existsSync } from "node:fs";

for (const fichier of [".env.local", ".env"]) if (existsSync(fichier)) process.loadEnvFile(fichier);

const url = process.env.VITE_SUPABASE_URL?.replace(/\/+$/, "");
const cle = process.env.VITE_SUPABASE_ANON_KEY;
const pin = process.argv[2] ?? process.env.GARAGE_PIN;

if (!url || !pin) {
  console.error("Il manque VITE_SUPABASE_URL (dans .env.local) ou le code PIN (GARAGE_PIN dans .env.local, ou en argument : npm run seed -- 123456).");
  process.exit(1);
}

const entetes: Record<string, string> = { "content-type": "application/json", "x-garage-pin": pin };
if (cle) {
  entetes.apikey = cle;
  if (cle.startsWith("eyJ")) entetes.authorization = `Bearer ${cle}`;
}

const rep = await fetch(`${url}/functions/v1/garage/donnees/reinitialiser`, { method: "POST", headers: entetes, body: "{}" });
const corps = (await rep.json().catch(() => ({}))) as {
  erreur?: string;
  donnees?: { clients: unknown[]; vehicules: unknown[]; interventions: unknown[]; atelier: unknown[]; devis: unknown[]; rendez_vous: unknown[] };
};

if (!rep.ok || !corps.donnees) {
  console.error(`Échec (${rep.status}) : ${corps.erreur ?? "réponse inattendue"}`);
  process.exit(1);
}

const d = corps.donnees;
console.log(
  `Données de démo chargées : ${d.clients.length} clients, ${d.vehicules.length} voitures, ${d.interventions.length} interventions, ` +
    `${d.atelier.length} voitures à l'atelier, ${d.devis.length} devis, ${d.rendez_vous.length} rendez-vous.`,
);
