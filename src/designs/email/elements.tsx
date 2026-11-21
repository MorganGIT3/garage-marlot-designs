// Émail : écusson rond, plaques de numéro de rue, enseigne émaillée du tableau de bord.

import { useId } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { PropsEntete, PropsHero, PropsLogo } from "../types";
import { dateDuJour, usePageCourante } from "../commun";
import { Compteur } from "@/components/anim/anim";
import { euroRond } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useDonnees } from "@/store/donnees";

export const RESSORT_EMAIL = { type: "spring", stiffness: 260, damping: 14 } as const;

/** Écusson rond : texte sur le pourtour, M au centre, comme une vieille plaque de garage. */
export function Ecusson({ className, tourne }: { className?: string; tourne?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 120 120" className={cn("shrink-0", className)} aria-hidden>
      <defs>
        <path id={`${id}-c`} d="M60 60m-41 0a41 41 0 1 1 82 0a41 41 0 1 1-82 0" />
      </defs>
      <circle cx="60" cy="60" r="58" fill="#1d2943" />
      <circle cx="60" cy="60" r="54" fill="none" stroke="#fff6e6" strokeWidth="2" />
      <circle cx="60" cy="60" r="30" fill="#d64933" stroke="#fff6e6" strokeWidth="2.5" />
      <motion.g
        animate={tourne ? { rotate: 360 } : undefined}
        transition={tourne ? { duration: 14, repeat: Infinity, ease: "linear" } : undefined}
        style={{ transformOrigin: "60px 60px" }}
      >
        <text fill="#fff6e6" fontSize="10.5" fontWeight="700" letterSpacing="2.6" style={{ fontFamily: "Work Sans Variable, sans-serif" }}>
          <textPath href={`#${id}-c`}>GARAGE MARLOT ★ RÉPARÉ JUSTE ★ PAYÉ JUSTE ★</textPath>
        </text>
      </motion.g>
      <text
        x="60"
        y="72"
        textAnchor="middle"
        fill="#fff6e6"
        fontSize="36"
        fontWeight="900"
        style={{ fontFamily: "Fraunces Variable, serif", fontVariationSettings: '"SOFT" 100, "opsz" 72' }}
      >
        M
      </text>
    </svg>
  );
}

export function Logo({ compact = false, className }: PropsLogo) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <Ecusson className={compact ? "size-9" : "size-14"} />
      <div className="leading-none">
        <div className={cn("em-titre whitespace-nowrap", compact ? "text-[19px]" : "text-[24px]")}>Garage Marlot</div>
        {!compact ? <div className="em-script mt-1 text-[14px] text-bleu-clair">réparé juste, payé juste</div> : null}
      </div>
    </div>
  );
}

/** Plaque de numéro de rue : marine, liseré crème. */
export function PlaqueNumero({ numero, className }: { numero: number; className?: string }) {
  return (
    <span
      className={cn("em-titre inline-grid h-9 min-w-[46px] place-items-center rounded-[8px] bg-[#1d2943] px-2 text-[19px] leading-none text-[#fff6e6]", className)}
      style={{ boxShadow: "inset 0 0 0 2.5px #1d2943, inset 0 0 0 4px #fff6e6, 0 2px 0 #0f1626" }}
    >
      {numero}
    </span>
  );
}

/** Double filet marine + tomate. */
export function Filets({ className }: { className?: string }) {
  return (
    <motion.div
      initial={{ scaleX: 0 }}
      animate={{ scaleX: 1 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
      className={cn("origin-left space-y-[3px]", className)}
    >
      <div className="h-[3px] rounded-full bg-[#1d2943]" />
      <div className="h-[3px] w-2/3 rounded-full bg-[#d64933]" />
    </motion.div>
  );
}

export function EntetePage({ titre, sousTitre, actions, className }: PropsEntete) {
  const { numero } = usePageCourante();
  return (
    <header className={cn("mb-6 lg:mb-8", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 max-w-3xl">
          <div className="flex items-center gap-3">
            <motion.span initial={{ rotate: -14, scale: 0.6, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={RESSORT_EMAIL}>
              <PlaqueNumero numero={numero} />
            </motion.span>
            <span className="em-capitales text-[10.5px] text-doux">{dateDuJour()}</span>
          </div>
          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="em-titre mt-3 text-[40px] leading-[1.02] sm:text-[52px] lg:text-[60px]"
          >
            {titre}
          </motion.h1>
          {sousTitre ? <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-doux">{sousTitre}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <Filets className="mt-4" />
    </header>
  );
}

/** Étiquette de prix suspendue, avec son œillet. */
function Etiquette({ valeur, libelle, format, ton, delai }: { valeur: number; libelle: string; format?: (n: number) => string; ton: string; delai: number }) {
  return (
    <motion.div
      initial={{ rotate: -18, y: -16, opacity: 0 }}
      animate={{ rotate: [-18, 7, -3, 0], y: 0, opacity: 1 }}
      transition={{ duration: 1.3, delay: delai, ease: "easeOut" }}
      style={{ transformOrigin: "50% -10px" }}
      className="relative"
    >
      <div
        className="relative rounded-[10px] border-2 border-[#1d2943] px-4 pb-3 pt-5 text-center shadow-[0_3px_0_#1d2943]"
        style={{ background: ton, clipPath: "polygon(18% 0, 82% 0, 100% 16%, 100% 100%, 0 100%, 0 16%)" }}
      >
        <span className="absolute left-1/2 top-1.5 size-2.5 -translate-x-1/2 rounded-full border-2 border-[#1d2943] bg-[#f1e6d0]" />
        <div className="em-titre text-[34px] leading-none text-[#1d2943]">
          <Compteur valeur={valeur} format={format ?? ((n) => String(Math.round(n)))} duree={1.4} />
        </div>
        <div className="em-capitales mt-1 text-[9.5px] text-[#1d2943]/80">{libelle}</div>
      </div>
    </motion.div>
  );
}

export function HeroTableau({ recherchesMois, economies, surTrouver }: PropsHero) {
  const patron = useDonnees((s) => s.reglages.garage.patron);
  return (
    <section className="mb-5">
      <div className="em-capitales text-[10.5px] text-doux">{dateDuJour()} · le garage est ouvert</div>
      <motion.h1
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="em-titre mt-2 text-[42px] leading-none sm:text-[64px]"
      >
        Bonjour {patron}{" "}<span className="em-script text-bleu">!</span>
      </motion.h1>
      <Filets className="mt-4 max-w-sm" />

      <motion.article
        initial={{ rotate: -2.5, y: -30, opacity: 0 }}
        animate={{ rotate: 0, y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 120, damping: 9, delay: 0.15 }}
        style={{ transformOrigin: "50% 0%" }}
        className="relative mt-6 overflow-hidden rounded-[18px] border-[3px] border-[#1d2943] bg-[#d64933] text-[#fff6e6] shadow-[0_5px_0_#1d2943,0_24px_40px_-20px_rgba(29,41,67,0.7)]"
      >
        <div className="em-vis pointer-events-none absolute inset-[6px] rounded-[12px] border-2 border-[#fff6e6]/90" />
        <div aria-hidden className="em-soleil pointer-events-none absolute -right-40 -top-40 size-[520px] opacity-70" />
        <div className="relative grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1.3fr)_auto] lg:items-center">
          <div>
            <span className="em-capitales inline-flex items-center gap-2 rounded-full border-2 border-[#1d2943] bg-[#e3a72f] px-3 py-1 text-[10.5px] text-[#1d2943] shadow-[0_2px_0_#1d2943]">
              Fonction n°1
            </span>
            <h2 className="em-titre mt-4 text-[44px] leading-[0.95] sm:text-[60px]" style={{ textShadow: "0 3px 0 #1d2943" }}>
              Pièces
              <br />
              <span className="em-script font-semibold">d'occasion</span>
            </h2>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[#fff6e6]/90">
              La carte grise, la pièce, et on fait le tour des casses en direct : le devis neuf et occasion est prêt avant le café.
            </p>
            <motion.button
              type="button"
              onClick={surTrouver}
              whileTap={{ y: 3 }}
              className="group mt-6 inline-flex h-[52px] items-center gap-3 rounded-full border-2 border-[#1d2943] bg-[#fff6e6] px-6 text-[16px] font-semibold text-[#1d2943] shadow-[0_4px_0_#1d2943] transition-shadow active:shadow-[0_1px_0_#1d2943]"
            >
              Trouver une pièce
              <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
            </motion.button>
          </div>
          <div className="flex gap-3 sm:gap-4">
            <Etiquette valeur={recherchesMois} libelle="recherches ce mois" ton="#fff6e6" delai={0.5} />
            <Etiquette valeur={economies} format={euroRond} libelle="économisés" ton="#e3a72f" delai={0.65} />
          </div>
        </div>
      </motion.article>
    </section>
  );
}

export function Demarrage() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <div className="flex flex-col items-center">
        <motion.div animate={{ rotate: [-6, 6, -6] }} transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }} style={{ transformOrigin: "50% 0%" }}>
          <Ecusson tourne className="size-24" />
        </motion.div>
        <div className="em-script mt-5 text-[19px] text-doux">On lève le rideau…</div>
      </div>
    </div>
  );
}
