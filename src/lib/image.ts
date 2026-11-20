// Préparation des photos avant envoi : redressement EXIF, redimensionnement (≤ 1568 px), JPEG.

export interface ImagePrete {
  base64: string;
  mediaType: "image/jpeg";
  dataUrl: string;
  blob: Blob;
  largeur: number;
  hauteur: number;
}

function lireDataUrl(blob: Blob): Promise<string> {
  return new Promise((ok, ko) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => ko(r.error);
    r.readAsDataURL(blob);
  });
}

async function chargerSource(fichier: Blob): Promise<{ source: CanvasImageSource; l: number; h: number; liberer: () => void }> {
  if ("createImageBitmap" in window) {
    try {
      const bmp = await createImageBitmap(fichier, { imageOrientation: "from-image" });
      return { source: bmp, l: bmp.width, h: bmp.height, liberer: () => bmp.close() };
    } catch {
      // repli sur <img>
    }
  }
  const url = URL.createObjectURL(fichier);
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  await img.decode();
  return { source: img, l: img.naturalWidth, h: img.naturalHeight, liberer: () => URL.revokeObjectURL(url) };
}

async function versJpeg(source: CanvasImageSource, l: number, h: number, max: number, qualite: number, fondBlanc = false): Promise<ImagePrete> {
  const ratio = Math.min(1, max / Math.max(l, h));
  const largeur = Math.round(l * ratio);
  const hauteur = Math.round(h * ratio);
  const canvas = document.createElement("canvas");
  canvas.width = largeur;
  canvas.height = hauteur;
  const ctx = canvas.getContext("2d")!;
  if (fondBlanc) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, largeur, hauteur);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, largeur, hauteur);
  const blob: Blob = await new Promise((ok, ko) => canvas.toBlob((b) => (b ? ok(b) : ko(new Error("Conversion impossible"))), "image/jpeg", qualite));
  const dataUrl = await lireDataUrl(blob);
  return { base64: dataUrl.split(",")[1] ?? "", mediaType: "image/jpeg", dataUrl, blob, largeur, hauteur };
}

export async function preparerImage(fichier: Blob, max = 1568, qualite = 0.86): Promise<ImagePrete> {
  const { source, l, h, liberer } = await chargerSource(fichier);
  try {
    return await versJpeg(source, l, h, max, qualite);
  } finally {
    liberer();
  }
}

/** Rend un SVG (document SPÉCIMEN) en JPEG, comme s'il avait été pris en photo à plat. */
export async function svgVersImage(svg: string, max = 1568): Promise<ImagePrete> {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const l = img.naturalWidth || 1600;
    const h = img.naturalHeight || 1000;
    return await versJpeg(img, l, h, max, 0.9, true);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Ouvre l'appareil photo (téléphone) ou le sélecteur de fichiers (ordinateur). */
export function choisirPhoto(options: { camera?: boolean } = {}): Promise<File | null> {
  return new Promise((ok) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    if (options.camera !== false) input.setAttribute("capture", "environment");
    input.style.position = "fixed";
    input.style.left = "-9999px";
    let fini = false;
    const terminer = (f: File | null) => {
      if (fini) return;
      fini = true;
      input.remove();
      ok(f);
    };
    input.addEventListener("change", () => terminer(input.files?.[0] ?? null));
    input.addEventListener("cancel", () => terminer(null));
    document.body.appendChild(input);
    input.click();
  });
}
