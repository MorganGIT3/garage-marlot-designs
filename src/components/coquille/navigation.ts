import {
  AudioLines,
  BellRing,
  CalendarDays,
  ClipboardCheck,
  LayoutDashboard,
  PackageSearch,
  Settings,
  SquareKanban,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface EntreeNav {
  chemin: string;
  libelle: string;
  court: string;
  icone: LucideIcon;
}

export const NAVIGATION: EntreeNav[] = [
  { chemin: "/pieces", libelle: "Pièces d'occasion", court: "Pièces", icone: PackageSearch },
  { chemin: "/tableau-de-bord", libelle: "Tableau de bord", court: "Tableau", icone: LayoutDashboard },
  { chemin: "/controle-technique", libelle: "Contrôle technique", court: "CT", icone: ClipboardCheck },
  { chemin: "/atelier", libelle: "Atelier", court: "Atelier", icone: SquareKanban },
  { chemin: "/factures", libelle: "Factures en vocal", court: "Factures", icone: AudioLines },
  { chemin: "/rappels", libelle: "Rappels", court: "Rappels", icone: BellRing },
  { chemin: "/agenda", libelle: "Agenda", court: "Agenda", icone: CalendarDays },
  { chemin: "/clients", libelle: "Clients et véhicules", court: "Clients", icone: Users },
  { chemin: "/reglages", libelle: "Réglages", court: "Réglages", icone: Settings },
];
