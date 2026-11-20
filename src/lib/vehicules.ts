import type { Carrosserie, Client, Vehicule } from "@shared/types.ts";
import { normaliserTexte } from "./utils";

const SUV = ["duster", "3008", "2008", "5008", "captur", "kadjar", "qashqai", "c-hr", "chr", "sportage", "tucson", "c5 aircross", "c3 aircross", "t-roc", "tiguan", "juke", "x1", "q3", "arkana", "austral", "yaris cross", "kona", "niro", "rav4"];
const UTIL = ["kangoo", "partner", "berlingo", "trafic", "master", "jumpy", "expert", "transit", "vivaro", "caddy", "doblo", "boxer", "jumper"];
const MONO = ["picasso", "spacetourer", "scenic", "touran", "zafira", "c4 grand", "s-max", "galaxy", "sharan"];
const BREAK = ["break", "estate", "sw", "combi", "touring", "mcv", "avant", "variant"];
const BERLINE = ["508", "talisman", "passat", "a4", "a6", "serie 3", "série 3", "classe c", "octavia", "insignia", "mondeo", "laguna", "c5 x", "model 3"];
const CITADINE = ["clio", "208", "c3", "sandero", "yaris", "fiesta", "polo", "corsa", "500", "i20", "twingo", "zoe", "c1", "108", "aygo", "picanto", "up", "ibiza", "fabia", "micra"];

export function devinerCarrosserie(modele: string | null | undefined, version?: string | null): Carrosserie {
  const m = normaliserTexte(`${modele ?? ""} ${version ?? ""}`);
  if (UTIL.some((x) => m.includes(x))) return "utilitaire";
  if (MONO.some((x) => m.includes(x))) return "monospace";
  if (SUV.some((x) => m.includes(x))) return "suv";
  if (BREAK.some((x) => m.includes(` ${x}`) || m.endsWith(x))) return "break";
  if (BERLINE.some((x) => m.includes(x))) return "berline";
  if (CITADINE.some((x) => m.includes(x))) return "citadine";
  return "compacte";
}

/** « RENAULT CLIO » → « Renault Clio », « C4 PICASSO » → « C4 Picasso ». */
export function casseNom(s: string): string {
  return s
    .trim()
    .split(/\s+/)
    .map((mot) => (/\d/.test(mot) ? mot.toUpperCase() : mot.charAt(0).toUpperCase() + mot.slice(1).toLowerCase()))
    .join(" ")
    .replace(/Bmw/g, "BMW")
    .replace(/Ds\b/g, "DS")
    .replace(/Mg\b/g, "MG");
}

export function nomVehicule(v: Pick<Vehicule, "marque" | "modele">): string {
  return `${v.marque} ${v.modele}`;
}

export function nomClient(c: Pick<Client, "prenom" | "nom"> | null | undefined): string {
  return c ? `${c.prenom} ${c.nom}` : "Client de passage";
}

export function trouverParPlaque(vehicules: Vehicule[], plaque: string): Vehicule | null {
  const cible = plaque.replace(/[^A-Z0-9]/gi, "").toUpperCase();
  return vehicules.find((v) => v.immatriculation.replace(/[^A-Z0-9]/gi, "").toUpperCase() === cible) ?? null;
}

export function trouverParVin(vehicules: Vehicule[], vin: string | null | undefined): Vehicule | null {
  if (!vin) return null;
  const cible = vin.replace(/[^A-Z0-9]/gi, "").toUpperCase();
  return vehicules.find((v) => (v.vin ?? "").toUpperCase() === cible) ?? null;
}
