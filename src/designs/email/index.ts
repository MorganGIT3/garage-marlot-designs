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
  icone: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><circle cx='32' cy='32' r='31' fill='#1d2943'/><circle cx='32' cy='32' r='27' fill='none' stroke='#fff6e6' stroke-width='2'/><circle cx='32' cy='32' r='18' fill='#d64933' stroke='#fff6e6' stroke-width='2'/><text x='32' y='40.5' text-anchor='middle' font-family='Georgia,serif' font-weight='700' font-size='22' fill='#fff6e6'>M</text></svg>",
  couleurTheme: "#f1e6d0",
  Logo,
  Coquille,
  Verrou,
  EntetePage,
  HeroTableau,
  Demarrage,
};

export default email;
