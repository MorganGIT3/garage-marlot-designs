import "@fontsource-variable/archivo/wdth.css";
import "./theme.css";

import type { ModuleDesign } from "../types";
import { Coquille } from "./Coquille";
import { Verrou } from "./Verrou";
import { Demarrage, EntetePage, HeroTableau, Logo } from "./elements";

const carbone: ModuleDesign = {
  nom: "carbone",
  libelle: "Carbone",
  couleurTheme: "#0a0a0a",
  Logo,
  Coquille,
  Verrou,
  EntetePage,
  HeroTableau,
  Demarrage,
};

export default carbone;
