// Blueprint : tampon du bureau d'études, lignes de cote, en-têtes de planche, relevé du tableau de bord.

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { PropsEntete, PropsHero, PropsLogo } from "../types";
import { NAVIGATION, dateDuJour, usePageCourante } from "../commun";
import { Compteur } from "@/components/anim/anim";
import { Silhouette } from "@/components/vehicule/Silhouette";
import { euroRond } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useDonnees } from "@/store/donnees";

export const EASE_BP = [0.65, 0, 0.35, 1] as const;

export function deux(n: number) {
  return String(n).padStart(2, "0");
}

export function dateCartouche() {
  return dateDuJour({ day: "2-digit", month: "2-digit", year: "2-digit" }).replace(/\//g, ".");
}

/** Tampon du bureau d'études : un M dans une mire. */
export function Tampon({ className, anime }: { className?: string; anime?: boolean }) {
  const trace = (delai: number) =>
    anime ? { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: 1, delay: delai, ease: EASE_BP } } : {};
  return (
    <svg viewBox="0 0 44 44" className={cn("shrink-0", className)} aria-hidden fill="none" stroke="#cfe6ff">
      <motion.rect x="1.5" y="1.5" width="41" height="41" strokeWidth="1.2" {...trace(0)} />
      <motion.circle cx="22" cy="22" r="13.5" strokeWidth="1.2" {...trace(0.2)} />
      <path d="M22 3v7M22 34v7M3 22h7M34 22h7" strokeWidth="1" />
      <motion.path d="M14.5 28V16l7.5 8.5 7.5-8.5v12" stroke="#ff6b3d" strokeWidth="2.4" strokeLinejoin="miter" {...trace(0.45)} />
    </svg>
  );
}

export function Logo({ compact = false, className }: PropsLogo) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <Tampon className={compact ? "size-8" : "size-11"} />
      <div className="leading-none">
        <div className={cn("bp-titre whitespace-nowrap tracking-[0.09em]", compact ? "text-[15px]" : "text-[18px]")}>Garage Marlot</div>
        {!compact ? <div className="bp-mono mt-1.5 text-[9px] text-doux">Bureau d'études · réparé juste</div> : null}
      </div>
    </div>
  );
}

function Fleche({ sens }: { sens: "g" | "d" }) {
  return (
    <svg viewBox="0 0 7 7" className="size-[7px] shrink-0" aria-hidden>
      <path d={sens === "g" ? "M0 3.5 7 0v7z" : "M7 3.5 0 0v7z"} fill="#cfe6ff" />
    </svg>
  );
}

/** Ligne de cote : |◄—— libellé ——►| */
export function Cote({ libelle, className, couleur }: { libelle?: React.ReactNode; className?: string; couleur?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, scaleX: 0.4 }}
      animate={{ opacity: 1, scaleX: 1 }}
      transition={{ duration: 0.8, ease: EASE_BP }}
      className={cn("bp-mono flex items-center text-[10.5px]", couleur ?? "text-[#7fd8ff]", className)}
    >
      <span className="h-3 w-px bg-[#cfe6ff]" />
      <Fleche sens="g" />
      <span className="h-px flex-1 bg-[#cfe6ff]/70" />
      {libelle ? <span className="shrink-0 px-2">{libelle}</span> : null}
      {libelle ? <span className="h-px flex-1 bg-[#cfe6ff]/70" /> : null}
      <Fleche sens="d" />
      <span className="h-3 w-px bg-[#cfe6ff]" />
    </motion.div>
  );
}

export function EntetePage({ titre, sousTitre, actions, className }: PropsEntete) {
  const { numero } = usePageCourante();
  return (
    <header className={cn("mb-6 lg:mb-8", className)}>
      <div className="bp-mono flex items-center justify-between border-b border-[#cfe6ff]/35 pb-1.5 text-[10px] text-doux">
        <span>
          Pl. <span className="text-bleu-clair">{deux(numero)}</span> / {deux(NAVIGATION.length)}
        </span>
        <span>Éch. 1:1 · {dateCartouche()}</span>
      </div>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 max-w-3xl">
          <motion.h1
            initial={{ clipPath: "inset(0 100% 0 0)" }}
            animate={{ clipPath: "inset(0 0% 0 0)" }}
            transition={{ duration: 0.8, ease: EASE_BP }}
            className="bp-titre text-[36px] leading-[0.98] sm:text-[48px] lg:text-[56px]"
          >
            {titre}
          </motion.h1>
          {sousTitre ? (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-doux">
              {sousTitre}
            </motion.p>
          ) : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <Cote className="mt-4 origin-left" />
    </header>
  );
}

const REPERES: { lettre: string; nom: string; x: number; y: number; ancre: "debut" | "milieu" | "fin"; rang: number }[] = [
  { lettre: "A", nom: "Phare avant", x: 11, y: 33.5, ancre: "debut" as const, rang: 0 },
  { lettre: "B", nom: "Rétroviseur", x: 53, y: 22.5, ancre: "debut" as const, rang: 1 },
  { lettre: "C", nom: "Feu arrière", x: 146.5, y: 30, ancre: "fin" as const, rang: 0 },
];

/** La voiture en fil de fer, avec ses repères de pièces et ses cotes. */
function Releve() {
  const haut = 26; // place au-dessus de la voiture pour les repères (unités du dessin)
  return (
    <div className="relative w-full" style={{ aspectRatio: `158 / ${60 + haut + 10}` }}>
      <div className="absolute inset-x-0" style={{ top: `${(haut / (70 + haut)) * 100}%`, height: `${(60 / (70 + haut)) * 100}%` }}>
        <Silhouette carrosserie="citadine" couleur="#7fd8ff" ombre={false} className="h-full w-full" />
      </div>
      <svg viewBox={`0 ${-haut} 158 ${70 + haut}`} className="absolute inset-0 h-full w-full overflow-visible" fill="none" aria-hidden>
        {REPERES.map((r, i) => (
          <g key={r.lettre}>
            <motion.path
              d={`M${r.x} ${r.y} V${-haut + 9 + r.rang * 9}`}
              stroke="#ff6b3d"
              strokeWidth="0.45"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.7, delay: 0.5 + i * 0.18, ease: EASE_BP }}
            />
            <motion.circle cx={r.x} cy={r.y} r="1.5" fill="#ff6b3d" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.45 + i * 0.18 }} />
          </g>
        ))}
        {/* cotes de la voiture */}
        <path d="M3 63h152M3 61v4M155 61v4" stroke="#cfe6ff" strokeWidth="0.35" />
        <path d="M5 63l3-1.2v2.4zM153 63l-3-1.2v2.4z" fill="#cfe6ff" />
      </svg>
      {REPERES.map((r, i) => (
        <motion.div
          key={r.lettre}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 + i * 0.18 }}
          className={cn(
            "bp-mono absolute whitespace-nowrap text-[9.5px] text-texte sm:text-[10.5px]",
            r.ancre === "debut" ? "" : r.ancre === "milieu" ? "-translate-x-1/2" : "-translate-x-full",
          )}
          style={{ left: `${(r.x / 158) * 100}%`, top: `${r.rang * 9.4}%` }}
        >
          <span className="mr-1 inline-grid size-4 place-items-center border border-bleu text-[9px] text-bleu-clair">{r.lettre}</span>
          {r.nom}
        </motion.div>
      ))}
      <div className="bp-mono absolute bottom-0 left-1/2 -translate-x-1/2 bg-[#0d3168] px-1.5 text-[9px] text-[#7fd8ff]">4 050</div>
    </div>
  );
}

function Mesure({ valeur, libelle, format, ton }: { valeur: number; libelle: string; format?: (n: number) => string; ton?: string }) {
  return (
    <div>
      <div className={cn("text-[34px] font-medium leading-none tracking-[-0.05em] sm:text-[40px]", ton)} style={{ fontFamily: "IBM Plex Mono, monospace" }}>
        <Compteur valeur={valeur} format={format ?? ((n) => deux(Math.round(n)))} duree={1.3} />
      </div>
      <Cote libelle={libelle} className="mt-1.5" />
    </div>
  );
}

export function HeroTableau({ recherchesMois, economies, surTrouver }: PropsHero) {
  const patron = useDonnees((s) => s.reglages.garage.patron);
  return (
    <section className="mb-5">
      <div className="bp-mono flex items-center justify-between border-b border-[#cfe6ff]/35 pb-1.5 text-[10px] text-doux">
        <span>
          Pl. <span className="text-bleu-clair">02</span> / {deux(NAVIGATION.length)} — Tableau de bord
        </span>
        <span>{dateCartouche()}</span>
      </div>
      <motion.h1
        initial={{ clipPath: "inset(0 100% 0 0)" }}
        animate={{ clipPath: "inset(0 0% 0 0)" }}
        transition={{ duration: 0.9, ease: EASE_BP }}
        className="bp-titre mt-3 text-[40px] leading-none sm:text-[56px]"
      >
        Bonjour {patron}
      </motion.h1>
      <p className="bp-mono mt-2 text-[10.5px] text-doux">Relevé du jour · {dateDuJour()}</p>

      <motion.article
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15 }}
        className="carte mt-5 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]"
      >
        <div className="p-5 sm:p-7">
          <div className="bp-mono flex items-center gap-2 text-[10.5px] text-bleu-clair">
            <span className="inline-block size-2 rotate-45 bg-bleu" /> Rep. 01 — Fonction n°1
          </div>
          <h2 className="bp-titre mt-2.5 text-[32px] leading-[0.98] sm:text-[42px]">
            Trouver une pièce <span className="text-[#7fd8ff]">d'occasion</span>
          </h2>
          <p className="mt-3 max-w-md text-[14.5px] leading-relaxed text-doux">
            Relevé de la carte grise, désignation de la pièce, recherche en direct : le devis neuf et occasion est coté au centime, port compris.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-5">
            <Mesure valeur={recherchesMois} libelle="recherches" />
            <Mesure valeur={economies} format={euroRond} libelle="économisés" ton="text-vert" />
          </div>
          <motion.button type="button" onClick={surTrouver} whileTap={{ scale: 0.97 }} className="btn btn-primaire group mt-7 inline-flex h-12 items-center gap-3 px-5 text-[13px]">
            Trouver une pièce
            <ArrowRight className="size-[18px] transition-transform group-hover:translate-x-1" />
          </motion.button>
        </div>
        <div className="relative border-t border-[#cfe6ff]/25 px-5 pb-6 pt-6 sm:px-7 lg:border-l lg:border-t-0">
          <div className="bp-mono mb-3 flex justify-between text-[9.5px] text-pale">
            <span>Vue de profil</span>
            <span>Pièces les plus cherchées</span>
          </div>
          <Releve />
        </div>
      </motion.article>
    </section>
  );
}

export function Demarrage() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <div className="flex flex-col items-center">
        <div className="relative size-20">
          <motion.svg viewBox="0 0 80 80" className="absolute inset-0" animate={{ rotate: 360 }} transition={{ duration: 6, repeat: Infinity, ease: "linear" }}>
            <circle cx="40" cy="40" r="36" fill="none" stroke="#cfe6ff" strokeWidth="1" strokeDasharray="4 5" />
          </motion.svg>
          <Tampon anime className="absolute inset-[18px]" />
        </div>
        <div className="bp-mono mt-5 text-[10.5px] text-doux">Tracé en cours…</div>
      </div>
    </div>
  );
}
