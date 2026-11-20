// Formats français : euros, dates, heures, kilomètres, plaques, téléphones.

const fmtEuro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const fmtEuroRond = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const fmtNombre = new Intl.NumberFormat("fr-FR");

export const euro = (n: number) => fmtEuro.format(n);
export const euroRond = (n: number) => fmtEuroRond.format(n);
export const nombre = (n: number) => fmtNombre.format(n);
export const km = (n: number) => `${fmtNombre.format(n)} km`;

export function heures(h: number): string {
  const entier = Math.floor(h);
  const min = Math.round((h - entier) * 60);
  if (entier === 0) return `${min} min`;
  return min ? `${entier} h ${String(min).padStart(2, "0")}` : `${entier} h`;
}

const tz = "Europe/Paris";

export function dateCourte(iso: string | Date): string {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: tz, day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));
}

export function dateLongue(iso: string | Date): string {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: tz, weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
}

export function dateMoyenne(iso: string | Date): string {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: tz, day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}

export function jourMois(iso: string | Date): string {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: tz, day: "numeric", month: "short" }).format(new Date(iso));
}

export function heure(iso: string | Date): string {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

/** « 17 h », « 17 h 30 » */
export function heureParlee(iso: string | Date): string {
  const [h, m] = heure(iso).split(":");
  return m === "00" ? `${Number(h)} h` : `${Number(h)} h ${m}`;
}

/** Date du jour à Paris au format AAAA-MM-JJ. */
export function isoJourParis(d: Date = new Date()): string {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  return p;
}

export function joursEntre(a: string | Date, b: string | Date): number {
  const ja = Date.parse(isoJourParis(new Date(a)) + "T00:00:00Z");
  const jb = Date.parse(isoJourParis(new Date(b)) + "T00:00:00Z");
  return Math.round((jb - ja) / 86_400_000);
}

/** « aujourd'hui à 17 h », « demain à 12 h », « vendredi 21 novembre à 17 h » */
export function quandParle(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const ecart = joursEntre(new Date(), iso);
  const h = heureParlee(iso);
  if (ecart === 0) return `aujourd'hui à ${h}`;
  if (ecart === 1) return `demain à ${h}`;
  if (ecart === -1) return `hier à ${h}`;
  return `${dateLongue(iso)} à ${h}`;
}

export function ilYa(iso: string): string {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 45) return "à l'instant";
  if (s < 3600) return `il y a ${Math.round(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.round(s / 3600)} h`;
  const j = Math.round(s / 86400);
  if (j < 31) return `il y a ${j} j`;
  return dateCourte(iso);
}

export function telephone(t: string): string {
  const c = t.replace(/\D/g, "");
  if (c.length === 10) return c.replace(/(\d{2})(?=\d)/g, "$1 ").trim();
  return t;
}

/** Normalise une saisie de plaque : « gk417pt » → « GK-417-PT ». */
export function plaqueSaisie(s: string): string {
  const brut = s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);
  const a = brut.slice(0, 2);
  const b = brut.slice(2, 5);
  const c = brut.slice(5, 7);
  return [a, b, c].filter(Boolean).join("-");
}

export function plaqueValide(s: string): boolean {
  return /^[A-Z]{2}-\d{3}-[A-Z]{2}$/.test(s);
}

export function initiales(prenom: string, nom: string): string {
  return `${prenom[0] ?? ""}${nom[0] ?? ""}`.toUpperCase();
}

export function pluriel(n: number, singulier: string, plurielForme?: string): string {
  return `${n} ${n > 1 ? (plurielForme ?? `${singulier}s`) : singulier}`;
}
