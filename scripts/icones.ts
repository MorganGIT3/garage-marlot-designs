// Génère les icônes PNG de l'app (écran d'accueil iPhone / Android) sans dépendance :
// rendu du logo (tuile bleue + « M ») pixel par pixel avec anticrénelage, puis encodage PNG (zlib).
// Usage : npx tsx scripts/icones.ts

import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function bloc(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(l: number, h: number, rgba: Uint8Array): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(l, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const brut = Buffer.alloc((l * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    brut[y * (l * 4 + 1)] = 0;
    Buffer.from(rgba.buffer, y * l * 4, l * 4).copy(brut, y * (l * 4 + 1) + 1);
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc("IHDR", ihdr), bloc("IDAT", deflateSync(brut, { level: 9 })), bloc("IEND", Buffer.alloc(0))]);
}

// Logo dans un repère 64×64 (comme public/icone.svg).
const TRAIT: [number, number][] = [
  [17, 45],
  [17, 20.5],
  [19.4, 19.6],
  [32, 34.6],
  [44.6, 19.6],
  [47, 20.5],
  [47, 45],
];
function distSegment(px: number, py: number, [ax, ay]: [number, number], [bx, by]: [number, number]): number {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
function dansRectArrondi(x: number, y: number, x0: number, y0: number, taille: number, r: number): boolean {
  const cx = Math.min(Math.max(x, x0 + r), x0 + taille - r);
  const cy = Math.min(Math.max(y, y0 + r), y0 + taille - r);
  return Math.hypot(x - cx, y - cy) <= r;
}
const melange = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);

function couleur(x: number, y: number, plein: boolean): number[] {
  // fond de l'icône
  let c = [14, 16, 19];
  const marge = plein ? 0 : 4;
  const taille = 64 - marge * 2;
  if (dansRectArrondi(x, y, marge, marge, taille, plein ? 0.01 : 13)) {
    const t = Math.min(1, Math.max(0, (x + y) / 128));
    c = melange([79, 143, 247], [29, 78, 216], t);
    const reflet = Math.max(0, 1 - y / 32) * 0.22;
    c = melange(c, [255, 255, 255], reflet);
    let d = Infinity;
    for (let i = 0; i < TRAIT.length - 1; i++) d = Math.min(d, distSegment(x, y, TRAIT[i], TRAIT[i + 1]));
    if (d <= 2.75) c = [255, 255, 255];
    if (Math.hypot(x - 32, y - 47) <= 3.2) c = [191, 219, 254];
  }
  return c;
}

function rendre(taille: number, plein: boolean): Buffer {
  const rgba = new Uint8Array(taille * taille * 4);
  const ech = 4;
  for (let py = 0; py < taille; py++) {
    for (let px = 0; px < taille; px++) {
      const somme = [0, 0, 0];
      for (let sy = 0; sy < ech; sy++)
        for (let sx = 0; sx < ech; sx++) {
          const x = ((px + (sx + 0.5) / ech) / taille) * 64;
          const y = ((py + (sy + 0.5) / ech) / taille) * 64;
          const c = couleur(x, y, plein);
          somme[0] += c[0];
          somme[1] += c[1];
          somme[2] += c[2];
        }
      const o = (py * taille + px) * 4;
      rgba[o] = Math.round(somme[0] / (ech * ech));
      rgba[o + 1] = Math.round(somme[1] / (ech * ech));
      rgba[o + 2] = Math.round(somme[2] / (ech * ech));
      rgba[o + 3] = 255;
    }
  }
  return png(taille, taille, rgba);
}

// iOS arrondit lui-même les coins : tuile pleine. Android (maskable) : marge de sécurité incluse.
writeFileSync("public/icone-180.png", rendre(180, true));
writeFileSync("public/icone-512.png", rendre(512, true));
console.log("Icônes écrites : public/icone-180.png, public/icone-512.png");
