// Accès au design chargé au démarrage. Les pages importent d'ici leurs en-têtes et conteneurs :
// le même code de page prend l'allure de chaque design.

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { ModuleDesign, PropsEntete, PropsHero, PropsLogo } from "./types";

let actif: ModuleDesign | null = null;

export function definirDesign(m: ModuleDesign) {
  actif = m;
}

export function design(): ModuleDesign {
  if (!actif) throw new Error("Design non chargé");
  return actif;
}

export function EntetePage(p: PropsEntete) {
  const D = design().EntetePage;
  return <D {...p} />;
}

export function HeroTableau(p: PropsHero) {
  const D = design().HeroTableau;
  return <D {...p} />;
}

export function Logo(p: PropsLogo) {
  const D = design().Logo;
  return <D {...p} />;
}

export function ConteneurPage({ children, className, large }: { children: ReactNode; className?: string; large?: boolean }) {
  return (
    <div className={cn("page-conteneur mx-auto w-full px-4 pb-28 pt-5 sm:px-6 lg:px-10 lg:pb-24 lg:pt-9", large ? "max-w-[1600px]" : "max-w-6xl", className)}>
      {children}
    </div>
  );
}
