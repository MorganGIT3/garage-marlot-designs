// Génération à la demande (le moteur PDF n'est chargé qu'au premier clic) et partage / téléchargement.

import { createElement } from "react";
import type { DonneesDocument } from "./DocumentGarage";

export type { DonneesDocument };

export async function genererPdf(d: DonneesDocument): Promise<Blob> {
  const [{ pdf }, { DocumentGarage }] = await Promise.all([import("@react-pdf/renderer"), import("./DocumentGarage")]);
  return await pdf(createElement(DocumentGarage, { d }) as never).toBlob();
}

/** Sur téléphone : feuille de partage (WhatsApp, mail…) ; sinon téléchargement. */
export async function partagerOuTelecharger(blob: Blob, nomFichier: string, titre: string): Promise<"partage" | "telechargement"> {
  const fichier = new File([blob], nomFichier, { type: "application/pdf" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (mobile && nav.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier], title: titre });
      return "partage";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "partage";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nomFichier;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "telechargement";
}
