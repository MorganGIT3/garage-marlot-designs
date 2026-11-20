// Voiture vue de profil, dessinée en SVG à la couleur de la carrosserie.

import { useId } from "react";
import type { Carrosserie } from "@shared/types.ts";
import { cn } from "@/lib/utils";

interface Forme {
  corps: string;
  vitres: string;
  montant?: [number, number, number, number];
  roues: [number, number];
  rayon: number;
  sol: number;
  bas?: string;
  phare: [number, number];
  feu: [number, number];
}

const BERLINE_COMPACTE: Forme = {
  corps:
    "M8 47 C5 45 5 40 7 37 C9 33 13 31.5 20 30.5 L50 27.5 C58 20 64 15 74 13 C84 11.5 106 11 118 12 C128 13 136 17 142 24 L147 31 C150 34 151 39 150 44 L149.5 47 L139 47 A14 14 0 0 0 111 47 L50 47 A14 14 0 0 0 22 47 Z",
  vitres: "M56 28 C62 22 67 17.5 76 15.8 L115 15.4 C123 15.9 129 19 134 25 L135 28 Z",
  montant: [95, 15, 3, 13],
  roues: [36, 125],
  rayon: 11,
  sol: 47,
  phare: [11, 33.5],
  feu: [146.5, 30],
};

const FORMES: Record<Carrosserie, Forme> = {
  citadine: BERLINE_COMPACTE,
  compacte: BERLINE_COMPACTE,
  berline: {
    ...BERLINE_COMPACTE,
    corps:
      "M8 47 C5 45 5 40 7 37 C9 33 13 31.5 20 30.5 L50 27.5 C58 20 64 15.5 74 13.8 C84 12.5 100 12.3 110 13.2 C118 14 124 18 130 25 L146 27 C149 28 151 32 151 38 L150 47 L139 47 A14 14 0 0 0 111 47 L50 47 A14 14 0 0 0 22 47 Z",
    vitres: "M56 28 C62 22 67 18 76 16.3 L108 15.6 C115 16.3 120 19.5 125 25.5 L126 28 Z",
    montant: [93, 15.6, 3, 12.4],
    feu: [147.5, 30.5],
  },
  break: {
    ...BERLINE_COMPACTE,
    corps:
      "M8 47 C5 45 5 40 7 37 C9 33 13 31.5 20 30.5 L50 27.5 C58 20 64 15 74 13 C84 11.5 112 11 130 11.5 C137 12 141 14 144 20 L148 31 C150 34 151 39 150 44 L149.5 47 L139 47 A14 14 0 0 0 111 47 L50 47 A14 14 0 0 0 22 47 Z",
    vitres: "M56 28 C62 22 67 17.5 76 15.8 L128 14.2 C134 14.6 137.5 16.8 139.5 21 L140.5 28 Z",
    montant: [97, 15.2, 3, 12.8],
  },
  suv: {
    corps:
      "M8 46 C5 44 5 36 7 31 C9 27 13 25.5 20 25 L48 22.5 C56 14 62 9 72 7.5 C84 6.5 108 6.3 122 7 C132 7.5 138 10 142 17 L148 27 C151 31 152 37 151 43 L150 46 L141 46 A15 15 0 0 0 109 46 L52 46 A15 15 0 0 0 22 46 Z",
    vitres: "M54 23 C60 16 65 11.5 74 10 L121 9.5 C129 10 134 12.5 137 17.5 L139 23 Z",
    montant: [96, 9.6, 3.2, 13.4],
    roues: [37, 125],
    rayon: 12.2,
    sol: 46,
    bas: "M8 42 L22 42 L22 46 L8 46 Z M52 41 L109 41 L109 46 L52 46 Z M141 42 L150.5 42 L150 46 L141 46 Z",
    phare: [10.5, 28.5],
    feu: [147, 26],
  },
  monospace: {
    corps:
      "M8 46 C5 44 5 37 7 33 C9 29 13 27.5 19 27 L34 25 C40 15 46 8.5 56 6.5 C70 5.5 120 5.5 138 6 C145 6.4 148.5 9 149.5 14 L151 38 L150 46 L141 46 A15 15 0 0 0 109 46 L52 46 A15 15 0 0 0 22 46 Z",
    vitres: "M38 24.5 C43 16 48 10.5 57 9 L137 8.6 C142.5 9 144.5 11 145 15 L145.5 24.5 Z",
    montant: [80, 8.8, 3.2, 15.7],
    roues: [37, 125],
    rayon: 12.2,
    sol: 46,
    phare: [10, 30.5],
    feu: [149, 22],
  },
  utilitaire: {
    corps:
      "M8 46 C5 44 5 37 7 33 C9 29 13 27.5 19 27 L34 25 C40 15 46 8.5 56 6.5 C70 5.5 122 5 141 5.5 C147 6 149.5 8.5 150 13 L151 40 L150 46 L141 46 A15 15 0 0 0 109 46 L52 46 A15 15 0 0 0 22 46 Z",
    vitres: "M38 24.5 C43 16 48 10.5 57 9 L79 8.7 L79 24.5 Z",
    roues: [37, 125],
    rayon: 12.2,
    sol: 46,
    phare: [10, 30.5],
    feu: [149.5, 20],
  },
};

function luminance(hex: string): number {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

export function Silhouette({
  carrosserie,
  couleur,
  className,
  ombre = true,
}: {
  carrosserie: Carrosserie;
  couleur: string;
  className?: string;
  ombre?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const f = FORMES[carrosserie] ?? BERLINE_COMPACTE;
  const lum = luminance(couleur);
  const contour = lum > 0.75 ? "rgba(0,0,0,0.28)" : lum < 0.18 ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.25)";

  return (
    <svg viewBox="0 0 158 60" className={cn("silhouette block", className)} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-reflet`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.42" />
          <stop offset="0.32" stopColor="#fff" stopOpacity="0.06" />
          <stop offset="0.62" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.38" />
        </linearGradient>
        <linearGradient id={`${uid}-vitre`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a4658" />
          <stop offset="0.55" stopColor="#151b24" />
          <stop offset="1" stopColor="#0b0f15" />
        </linearGradient>
        <radialGradient id={`${uid}-jante`} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#e5e9ee" />
          <stop offset="0.6" stopColor="#8a929c" />
          <stop offset="1" stopColor="#4b525b" />
        </radialGradient>
        <radialGradient id={`${uid}-ombre`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#000" stopOpacity="0.55" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      {ombre ? <ellipse className="sil-ombre" cx="79" cy={f.sol + 9} rx="74" ry="3.6" fill={`url(#${uid}-ombre)`} /> : null}
      <path className="sil-corps" d={f.corps} fill={couleur} stroke={contour} strokeWidth="0.7" />
      <path className="sil-reflet" d={f.corps} fill={`url(#${uid}-reflet)`} />
      {f.bas ? <path className="sil-bas" d={f.bas} fill="#15181d" opacity="0.92" /> : null}
      <path className="sil-vitres" d={f.vitres} fill={`url(#${uid}-vitre)`} stroke="rgba(0,0,0,0.35)" strokeWidth="0.5" />
      <path className="sil-vitres-reflet" d={f.vitres} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.6" transform="translate(0 0.6)" />
      {f.montant ? <rect className="sil-montant" x={f.montant[0]} y={f.montant[1]} width={f.montant[2]} height={f.montant[3]} fill={couleur} /> : null}
      {f.montant ? <rect className="sil-montant-ombre" x={f.montant[0]} y={f.montant[1]} width={f.montant[2]} height={f.montant[3]} fill="#000" opacity="0.18" /> : null}
      {/* ligne de caisse et poignée */}
      <path className="sil-ligne" d={`M24 ${f.sol - 12} L148 ${f.sol - 13.5}`} stroke="rgba(0,0,0,0.18)" strokeWidth="0.6" />
      <rect className="sil-poignee" x={f.montant ? f.montant[0] + 7 : 86} y={f.sol - 16.5} width="7" height="1.6" rx="0.8" fill="rgba(0,0,0,0.32)" />
      {/* optiques */}
      <ellipse className="sil-phare" cx={f.phare[0]} cy={f.phare[1]} rx="4" ry="2" fill="#f3f7ff" opacity="0.95" />
      <ellipse className="sil-phare-coeur" cx={f.phare[0] + 1} cy={f.phare[1]} rx="1.6" ry="1" fill="#9cc3ff" />
      <rect className="sil-feu" x={f.feu[0] - 2.2} y={f.feu[1] - 2.2} width="3.4" height="5" rx="1.2" fill="#e5383b" />
      {/* roues */}
      {f.roues.map((x) => (
        <g key={x}>
          <circle className="sil-pneu" cx={x} cy={f.sol} r={f.rayon} fill="#101215" />
          <circle className="sil-pneu-bord" cx={x} cy={f.sol} r={f.rayon - 0.6} fill="none" stroke="#2a2e35" strokeWidth="1.2" />
          <circle className="sil-jante" cx={x} cy={f.sol} r={f.rayon * 0.58} fill={`url(#${uid}-jante)`} />
          {[0, 72, 144, 216, 288].map((a) => (
            <line
              className="sil-rayon"
              key={a}
              x1={x}
              y1={f.sol}
              x2={x + Math.cos((a * Math.PI) / 180) * f.rayon * 0.55}
              y2={f.sol + Math.sin((a * Math.PI) / 180) * f.rayon * 0.55}
              stroke="#5c636d"
              strokeWidth="1.1"
            />
          ))}
          <circle className="sil-moyeu" cx={x} cy={f.sol} r={f.rayon * 0.17} fill="#2b3037" />
        </g>
      ))}
    </svg>
  );
}
