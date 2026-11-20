// Couleurs du design actif, lues dans les variables CSS (pour les graphiques SVG de Recharts).

import { useMemo } from "react";

function lireVar(nom: string, secours: string): string {
  if (typeof window === "undefined") return secours;
  return getComputedStyle(document.documentElement).getPropertyValue(nom).trim() || secours;
}

export function useCouleursTheme() {
  return useMemo(
    () => ({
      accent: lireVar("--graphique-barre", lireVar("--color-bleu", "#3b82f6")),
      texte: lireVar("--color-texte", "#eef0f4"),
      doux: lireVar("--color-doux", "#9aa1ae"),
      pale: lireVar("--color-pale", "#6b7280"),
      ligne: lireVar("--color-ligne", "#262a33"),
      survol: lireVar("--graphique-survol", "rgba(127,127,127,0.08)"),
    }),
    [],
  );
}
