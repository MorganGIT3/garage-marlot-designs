import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/work-sans";
import "./theme.css";

import type { ModuleDesign } from "../types";
import { Coquille } from "./Coquille";
import { Verrou } from "./Verrou";
import { Demarrage, EntetePage, HeroTableau, Logo } from "./elements";

const email: ModuleDesign = {
  nom: "email",
  libelle: "Émail",
  couleurTheme: "#f1e6d0",
  Logo,
  Coquille,
  Verrou,
  EntetePage,
  HeroTableau,
  Demarrage,
};

export default email;
