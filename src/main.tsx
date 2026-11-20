import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { chargerDesign } from "./designs";
import { definirDesign } from "./designs/actif";
import App from "./App";

// Développement uniquement (retiré du build) : accès aux stores depuis la console pour tester l'interface.
if (import.meta.env.DEV) {
  void Promise.all([import("./store/donnees"), import("./pages/pieces/etat"), import("./store/session")]).then(([d, p, s]) => {
    (window as unknown as Record<string, unknown>).__garage = { useDonnees: d.useDonnees, usePieces: p.usePieces, useSession: s.useSession };
  });
}

definirDesign(await chargerDesign());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
