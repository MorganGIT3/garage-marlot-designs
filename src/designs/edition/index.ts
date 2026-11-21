import "@fontsource-variable/schibsted-grotesk";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "./theme.css";

import type { ModuleDesign } from "../types";
import { Coquille } from "./Coquille";
import { Verrou } from "./Verrou";
import { Demarrage, EntetePage, HeroTableau, Logo } from "./elements";

const edition: ModuleDesign = {
  nom: "edition",
  libelle: "Édition",
  icone: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='#f2efe8'/><text x='29' y='48' font-family='Georgia,serif' font-style='italic' font-size='46' text-anchor='middle' fill='#141414'>M</text><rect x='48' y='41' width='7' height='7' fill='#ff4f1a'/></svg>",
  couleurTheme: "#f2efe8",
  Logo,
  Coquille,
  Verrou,
  EntetePage,
  HeroTableau,
  Demarrage,
};

export default edition;
