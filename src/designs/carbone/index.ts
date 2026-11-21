import "@fontsource-variable/archivo/wdth.css";
import "./theme.css";

import type { ModuleDesign } from "../types";
import { Coquille } from "./Coquille";
import { Verrou } from "./Verrou";
import { Demarrage, EntetePage, HeroTableau, Logo } from "./elements";

const carbone: ModuleDesign = {
  nom: "carbone",
  libelle: "Carbone",
  icone: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='#0a0a0a'/><path d='M15 45V19l17 17 17-17v26' fill='none' stroke='#e2ae52' stroke-width='3.2'/></svg>",
  couleurTheme: "#0a0a0a",
  Logo,
  Coquille,
  Verrou,
  EntetePage,
  HeroTableau,
  Demarrage,
};

export default carbone;
