import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow/700.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/600-italic.css";
import "@fontsource/barlow-condensed/700-italic.css";
import "@fontsource/barlow-condensed/800-italic.css";
import "./theme.css";

import type { ModuleDesign } from "../types";
import { Coquille } from "./Coquille";
import { Verrou } from "./Verrou";
import { Demarrage, EntetePage, HeroTableau, Logo } from "./elements";

const grandprix: ModuleDesign = {
  nom: "grandprix",
  libelle: "Grand Prix",
  icone: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='12' fill='#0a1813'/><path d='M19 13h9L17 51H8z' fill='#ffd100'/><path d='M33 13h9L31 51h-9z' fill='#f3ede0'/><path d='M47 13h9L45 51h-9z' fill='#e8402a'/></svg>",
  couleurTheme: "#0a1813",
  Logo,
  Coquille,
  Verrou,
  EntetePage,
  HeroTableau,
  Demarrage,
};

export default grandprix;
