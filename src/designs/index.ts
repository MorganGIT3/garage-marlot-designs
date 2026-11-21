// Choix du design au démarrage. En production : variable VITE_DESIGN (un projet Vercel par design).
// En développement : ?design=edition|grandprix|blueprint|email|carbone dans l'adresse.

import type { ModuleDesign, NomDesign } from "./types";

const CHARGEURS: Record<NomDesign, () => Promise<{ default: ModuleDesign }>> = {
  edition: () => import("./edition"),
  grandprix: () => import("./grandprix"),
  blueprint: () => import("./blueprint"),
  email: () => import("./email"),
  carbone: () => import("./carbone"),
};

function estNom(n: string | null | undefined): n is NomDesign {
  return Boolean(n && n in CHARGEURS);
}

export function nomDesign(): NomDesign {
  if (import.meta.env.DEV) {
    const parametre = new URLSearchParams(window.location.search).get("design");
    if (estNom(parametre)) sessionStorage.setItem("garage-design", parametre);
    const memo = sessionStorage.getItem("garage-design");
    if (estNom(memo)) return memo;
  }
  const env = import.meta.env.VITE_DESIGN as string | undefined;
  return estNom(env) ? env : "edition";
}

export async function chargerDesign(): Promise<ModuleDesign> {
  const nom = nomDesign();
  const module = (await CHARGEURS[nom]()).default;
  document.documentElement.dataset.design = nom;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", module.couleurTheme);
  const icone = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (icone) icone.href = `data:image/svg+xml,${encodeURIComponent(module.icone)}`;
  return module;
}
