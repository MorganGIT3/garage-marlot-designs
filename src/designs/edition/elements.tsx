// Édition : logo, en-têtes de page « magazine », une du tableau de bord, écran d'attente.

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { PropsEntete, PropsHero, PropsLogo } from "../types";
import { numeroSemaine } from "../commun";
import { Compteur } from "@/components/anim/anim";
import { euroRond } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useDonnees } from "@/store/donnees";

export const EASE_EDITION = [0.2, 0.7, 0.1, 1] as const;

/** Met le dernier mot en italique (« Contrôle *technique* »), ou ajoute un point vermillon. */
export function TitreEdition({ texte }: { texte: ReactNode }) {
  if (typeof texte !== "string") return <>{texte}</>;
  const mots = texte.trim().split(" ");
  if (mots.length < 2) {
    return (
      <>
        {texte}
        <span className="text-bleu">.</span>
      </>
    );
  }
  const fin = mots.pop();
  return (
    <>
      {mots.join(" ")} <em>{fin}</em>
    </>
  );
}

export function Logo({ compact = false, className }: PropsLogo) {
  return (
    <div className={cn("leading-none", className)}>
      <div className={cn("ed-titre whitespace-nowrap", compact ? "text-[25px]" : "text-[34px]")}>
        Garage <em>Marlot</em>
        <span className="text-bleu">.</span>
      </div>
      {!compact ? <div className="ed-mono mt-2 text-[9.5px] text-doux">Réparé juste, payé juste</div> : null}
    </div>
  );
}

/** Double filet d'imprimerie qui se trace de gauche à droite. */
export function DoubleFilet({ className, delai = 0.1 }: { className?: string; delai?: number }) {
  return (
    <motion.div
      className={cn("h-[4px] origin-left border-y border-texte", className)}
      initial={{ scaleX: 0 }}
      animate={{ scaleX: 1 }}
      transition={{ duration: 0.9, delay: delai, ease: EASE_EDITION }}
    />
  );
}

export function EntetePage({ titre, sousTitre, actions, className }: PropsEntete) {
  return (
    <header className={cn("mb-6 lg:mb-9", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="min-w-0 max-w-3xl">
          <div className="overflow-hidden pb-1">
            <motion.h1
              initial={{ y: "105%" }}
              animate={{ y: 0 }}
              transition={{ duration: 0.75, ease: EASE_EDITION }}
              className="ed-titre text-[46px] leading-[0.95] sm:text-[60px] lg:text-[76px]"
            >
              <TitreEdition texte={titre} />
            </motion.h1>
          </div>
          {sousTitre ? (
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.25 }}
              className="mt-3 max-w-2xl text-[15px] leading-relaxed text-doux lg:text-[16.5px]"
            >
              {sousTitre}
            </motion.p>
          ) : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <DoubleFilet className="mt-5" delai={0.2} />
    </header>
  );
}

function ChiffreUne({ valeur, libelle, format, accent }: { valeur: number; libelle: string; format?: (n: number) => string; accent?: boolean }) {
  return (
    <div className="flex flex-col justify-end p-5 sm:p-6">
      <div className={cn("ed-titre text-[50px] leading-[0.9] sm:text-[64px]", accent && "text-vert")}>
        <Compteur valeur={valeur} format={format ?? ((n) => String(Math.round(n)))} duree={1.4} />
      </div>
      <div className="ed-mono mt-2 text-[10px] text-doux">{libelle}</div>
    </div>
  );
}

export function HeroTableau({ recherchesMois, economies, surTrouver }: PropsHero) {
  const patron = useDonnees((s) => s.reglages.garage.patron);
  return (
    <section className="mb-5">
      <div className="overflow-hidden pb-1">
        <motion.h1
          initial={{ y: "105%" }}
          animate={{ y: 0 }}
          transition={{ duration: 0.8, ease: EASE_EDITION }}
          className="ed-titre text-[54px] leading-[0.92] sm:text-[76px] lg:text-[100px]"
        >
          Bonjour {patron}
          <span className="text-bleu">.</span>
        </motion.h1>
      </div>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        className="ed-titre text-[25px] italic leading-tight text-doux sm:text-[32px]"
      >
        Voici la journée du garage, en un coup d'œil.
      </motion.p>
      <DoubleFilet className="mt-5" delai={0.25} />

      <motion.article
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.35, ease: EASE_EDITION }}
        className="relative mt-5 grid overflow-hidden border border-texte bg-carte lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]"
      >
        <div className="relative p-5 sm:p-7">
          <span aria-hidden className="ed-contour pointer-events-none absolute -bottom-24 right-6 hidden select-none text-[300px] leading-none xl:block">
            1
          </span>
          <div className="ed-mono flex items-center gap-2 text-[10px] text-bleu-clair">
            <span className="inline-block size-2 bg-bleu" /> À la une · Fonction n°1
          </div>
          <h2 className="ed-titre mt-3 max-w-[13ch] text-[42px] leading-[0.95] sm:text-[56px]">
            Trouver une pièce <em>d'occasion</em>
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-doux">
            <span className="ed-lettrine">C</span>arte grise, pièce, recherche en direct chez les casses et les sites de pièces : le devis neuf et occasion est prêt
            avant que le client ait fini son café.
          </p>
          <motion.button
            type="button"
            onClick={surTrouver}
            whileTap={{ scale: 0.97 }}
            className="btn btn-primaire group mt-6 inline-flex h-12 items-center gap-3 px-5 text-[15px]"
          >
            Trouver une pièce
            <ArrowRight className="size-5 transition-transform duration-300 group-hover:translate-x-1" />
          </motion.button>
        </div>
        <div className="relative grid grid-cols-2 border-t border-texte lg:grid-cols-1 lg:border-l lg:border-t-0">
          <div className="relative border-r border-ligne-2 lg:border-b lg:border-r-0">
            <ChiffreUne valeur={recherchesMois} libelle="recherches ce mois-ci" />
          </div>
          <div className="relative">
            <ChiffreUne valeur={economies} format={euroRond} libelle="économisés pour les clients" accent />
          </div>
        </div>
      </motion.article>
    </section>
  );
}

export function Demarrage() {
  return (
    <div className="grid min-h-dvh place-items-center px-6">
      <div className="w-[260px] text-center">
        <div className="ed-titre text-[44px] leading-none">
          Garage <em>Marlot</em>
          <span className="text-bleu">.</span>
        </div>
        <div className="mt-4 h-px overflow-hidden bg-ligne-2">
          <motion.div
            className="h-px origin-left bg-texte"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }}
            transition={{ duration: 1.3, repeat: Infinity, ease: EASE_EDITION }}
          />
        </div>
        <div className="ed-mono mt-3 text-[9.5px] text-doux">Édition n° {numeroSemaine()} · mise sous presse…</div>
      </div>
    </div>
  );
}
