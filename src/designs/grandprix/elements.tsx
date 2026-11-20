// Grand Prix : logo en livrée, en-têtes « grille de départ », pole position du tableau de bord.

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { PropsEntete, PropsHero, PropsLogo } from "../types";
import { dateDuJour, numeroSemaine, usePageCourante } from "../commun";
import { Compteur } from "@/components/anim/anim";
import { euroRond } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useDonnees } from "@/store/donnees";

export const EASE_GP = [0.16, 1, 0.3, 1] as const;

/** Trois bandes de livrée : jaune, crème, rouge. */
export function Bandes({ className, anime }: { className?: string; anime?: boolean }) {
  const bandes = [
    { d: "M9 0h8L8 26H0z", c: "#ffd100" },
    { d: "M21 0h8l-9 26h-8z", c: "#f3ede0" },
    { d: "M33 0h8l-9 26h-8z", c: "#e8402a" },
  ];
  return (
    <svg viewBox="0 0 41 26" className={cn("shrink-0", className)} aria-hidden>
      {bandes.map((b, i) => (
        <motion.path
          key={b.c}
          d={b.d}
          fill={b.c}
          initial={anime ? { opacity: 0, x: -10 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.08 * i, duration: 0.5, ease: EASE_GP }}
        />
      ))}
    </svg>
  );
}

export function Logo({ compact = false, className }: PropsLogo) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <Bandes className={compact ? "h-[18px] w-auto" : "h-[26px] w-auto"} />
      <div className="leading-none">
        <div className={cn("gp-titre whitespace-nowrap", compact ? "text-[19px]" : "text-[24px]")}>Garage Marlot</div>
        {!compact ? <div className="gp-etiquette mt-1 text-[10.5px] text-doux">Réparé juste · payé juste</div> : null}
      </div>
    </div>
  );
}

export function Damier({ className }: { className?: string }) {
  return <div aria-hidden className={cn("gp-damier h-2", className)} />;
}

export function EntetePage({ titre, sousTitre, actions, className }: PropsEntete) {
  const { numero } = usePageCourante();
  return (
    <header className={cn("mb-6 lg:mb-8", className)}>
      <div className="gp-etiquette flex items-center gap-2 text-[11.5px] text-doux">
        <span className="gp-biais-petit bg-bleu px-2 py-0.5 text-sur-accent">P{numero}</span>
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 animate-pulse rounded-full bg-rouge" /> En direct
        </span>
        <span className="text-pale">·</span>
        <span className="truncate">{dateDuJour({ weekday: "short", day: "numeric", month: "short" })}</span>
      </div>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 max-w-3xl">
          <motion.h1
            initial={{ opacity: 0, x: -40, skewX: -12 }}
            animate={{ opacity: 1, x: 0, skewX: 0 }}
            transition={{ duration: 0.55, ease: EASE_GP }}
            className="gp-titre text-[46px] leading-[0.88] sm:text-[58px] lg:text-[68px]"
          >
            {titre}
          </motion.h1>
          {sousTitre ? (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.2 }}
              className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-doux"
            >
              {sousTitre}
            </motion.p>
          ) : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.7, delay: 0.1, ease: EASE_GP }} className="mt-4 origin-left">
        <Damier />
      </motion.div>
    </header>
  );
}

function Telemetrie({ libelle, valeur, format, couleur }: { libelle: string; valeur: number; format?: (n: number) => string; couleur?: string }) {
  return (
    <div className="min-w-0">
      <div className="gp-etiquette text-[11px] text-doux">{libelle}</div>
      <div className={cn("gp-titre mt-0.5 text-[40px] leading-none sm:text-[50px]", couleur)}>
        <Compteur valeur={valeur} format={format ?? ((n) => String(Math.round(n)).padStart(2, "0"))} duree={1.3} />
      </div>
    </div>
  );
}

export function HeroTableau({ recherchesMois, economies, surTrouver }: PropsHero) {
  const patron = useDonnees((s) => s.reglages.garage.patron);
  return (
    <section className="mb-5">
      <div className="gp-etiquette flex items-center gap-2 text-[11.5px] text-doux">
        <span className="size-1.5 animate-pulse rounded-full bg-rouge" />
        En direct · {dateDuJour({ weekday: "long", day: "numeric", month: "long" })} · Manche {numeroSemaine()}
      </div>
      <motion.h1
        initial={{ opacity: 0, x: -50, skewX: -14 }}
        animate={{ opacity: 1, x: 0, skewX: 0 }}
        transition={{ duration: 0.6, ease: EASE_GP }}
        className="gp-titre mt-1 text-[56px] leading-[0.86] sm:text-[80px]"
      >
        Salut <span className="text-bleu">{patron}</span>
      </motion.h1>

      <motion.article
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15, ease: EASE_GP }}
        className="relative mt-5 overflow-hidden rounded-[var(--rayon-bloc)] border border-ligne-2 bg-[#0f2a21] p-5 sm:p-7"
      >
        {/* Bandes de livrée qui tombent sur le côté */}
        <div aria-hidden className="pointer-events-none absolute -top-6 bottom-[-24px] right-[-30px] flex gap-2.5 sm:right-10">
          {["#ffd100", "#ffd100", "#f3ede0"].map((c, i) => (
            <motion.span
              key={i}
              className="block h-full origin-top"
              style={{ background: c, width: i === 2 ? 8 : 22, transform: "skewX(-16deg)", opacity: i === 2 ? 0.8 : 1 }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.7, delay: 0.35 + i * 0.08, ease: EASE_GP }}
            />
          ))}
        </div>
        <span aria-hidden className="gp-titre gp-contour pointer-events-none absolute -bottom-10 left-1/3 select-none text-[220px] leading-none">
          P1
        </span>
        <div className="relative max-w-[min(100%,560px)] pr-14 sm:pr-0">
          <span className="gp-biais-petit gp-titre inline-block bg-bleu px-3 py-1 text-[13px] text-sur-accent">Pole position · Fonction n°1</span>
          <h2 className="gp-titre mt-3 text-[46px] leading-[0.86] sm:text-[66px]">
            Trouver une pièce <span className="text-bleu">d'occasion</span>
          </h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-doux">
            Carte grise, pièce, recherche en direct chez les casses : le devis neuf et occasion est prêt en deux minutes chrono.
          </p>
          <div className="mt-5 flex items-end gap-6 sm:gap-10">
            <Telemetrie libelle="Recherches · ce mois" valeur={recherchesMois} />
            <span aria-hidden className="mb-1 h-12 w-px skew-x-[-16deg] bg-ligne-2" />
            <Telemetrie libelle="Économisé · clients" valeur={economies} format={euroRond} couleur="text-vert" />
          </div>
          <motion.button
            type="button"
            onClick={surTrouver}
            whileTap={{ scale: 0.96 }}
            className="btn btn-primaire group mt-6 inline-flex h-14 items-center gap-3 px-7 text-[19px]"
          >
            Trouver une pièce
            <ArrowRight className="size-5 transition-transform duration-200 group-hover:translate-x-1.5" />
          </motion.button>
        </div>
      </motion.article>
    </section>
  );
}

export function Demarrage() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <div className="flex flex-col items-center">
        <div className="flex gap-2">
          {["#ffd100", "#f3ede0", "#e8402a"].map((c, i) => (
            <motion.span
              key={c}
              className="block h-10 w-3"
              style={{ background: c, transform: "skewX(-16deg)" }}
              animate={{ scaleY: [0.3, 1, 0.3] }}
              transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.12, ease: "easeInOut" }}
            />
          ))}
        </div>
        <div className="gp-etiquette mt-5 text-[12px] text-doux">Chauffe des pneus…</div>
      </div>
    </div>
  );
}
