import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function id(prefixe: string): string {
  const alea =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "")
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `${prefixe}${alea.slice(0, 12)}`;
}

export function jeton(): string {
  const octets = new Uint8Array(12);
  crypto.getRandomValues(octets);
  return btoa(String.fromCharCode(...octets)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function arrondi2(n: number) {
  return Math.round(n * 100) / 100;
}

export function normaliserTexte(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();
}
