import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-sans-condensed/500.css";
import "@fontsource/ibm-plex-sans-condensed/600.css";
import "@fontsource/ibm-plex-sans-condensed/700.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./theme.css";

import type { ModuleDesign } from "../types";
import { Coquille } from "./Coquille";
import { Verrou } from "./Verrou";
import { Demarrage, EntetePage, HeroTableau, Logo } from "./elements";

const blueprint: ModuleDesign = {
  nom: "blueprint",
  libelle: "Blueprint",
  icone: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 44 44'><rect width='44' height='44' fill='#0b2b5c'/><rect x='3' y='3' width='38' height='38' fill='none' stroke='#cfe6ff' stroke-width='1.5'/><circle cx='22' cy='22' r='12.5' fill='none' stroke='#cfe6ff' stroke-width='1.5'/><path d='M14.5 28V16l7.5 8.5 7.5-8.5v12' fill='none' stroke='#ff6b3d' stroke-width='3'/></svg>",
  couleurTheme: "#0b2b5c",
  Logo,
  Coquille,
  Verrou,
  EntetePage,
  HeroTableau,
  Demarrage,
};

export default blueprint;
