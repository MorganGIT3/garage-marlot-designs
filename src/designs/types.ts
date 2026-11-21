import type { ComponentType, ReactNode } from "react";

export type NomDesign = "edition" | "grandprix" | "blueprint" | "email" | "carbone";

export interface PropsEntete {
  titre: ReactNode;
  sousTitre?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export interface PropsHero {
  recherchesMois: number;
  economies: number;
  surTrouver: () => void;
}

export interface PropsLogo {
  compact?: boolean;
  className?: string;
}

/** Ce qu'un design fournit : sa coquille (navigation), son écran de code, ses en-têtes, son logo… */
export interface ModuleDesign {
  nom: NomDesign;
  libelle: string;
  couleurTheme: string;
  /** Icône d'onglet (SVG). */
  icone: string;
  Logo: ComponentType<PropsLogo>;
  Coquille: ComponentType;
  Verrou: ComponentType;
  EntetePage: ComponentType<PropsEntete>;
  HeroTableau: ComponentType<PropsHero>;
  Demarrage: ComponentType;
}
