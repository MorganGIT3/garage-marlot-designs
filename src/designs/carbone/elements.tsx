// Carbone : logotype large, en-têtes révélés au masque, bannière « N°1 » du tableau de bord.

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { PropsEntete, PropsHero, PropsLogo } from "../types";
import { NAVIGATION, dateDuJour, usePageCourante } from "../commun";
import { Compteur } from "@/components/anim/anim";
import { Silhouette } from "@/components/vehicule/Silhouette";
import { euroRond } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useDonnees } from "@/store/donnees";

export const EASE_CB = [0.16, 1, 0.3, 1] as const;

export function deux(n: number) {
  return String(n).padStart(2, "0");
}

/** Texte révélé par un masque, ligne par ligne. */
export function Revele({ children, delai = 0, duree = 1.1, className }: { children: ReactNode; delai?: number; duree?: number; className?: string }) {
  return (
    <span className={cn("block overflow-hidden pb-[0.06em]", className)}>
      <motion.span className="block" initial={{ y: "108%" }} animate={{ y: 0 }} transition={{ duration: duree, delay: delai, ease: EASE_CB }}>
        {children}
      </motion.span>
    </span>
  );
}

export function Logo({ compact = false, className }: PropsLogo) {
  return (
    <div className={cn("leading-none", className)}>
      {!compact ? (
        <div className="cb-micro mb-1.5 flex items-center gap-2 text-[8.5px] text-doux">
          <span className="inline-block size-1 rotate-45 bg-bleu" /> Garage
        </div>
      ) : null}
      <div className={cn("cb-titre whitespace-nowrap font-semibold tracking-[0.34em]", compact ? "text-[15px]" : "text-[19px]")}>Marlot</div>
    </div>
  );
}

/** Filet d'un pixel avec un segment de laiton. */
export function Filet({ className, delai = 0.2 }: { className?: string; delai?: number }) {
  return (
    <div className={cn("relative h-px bg-ligne", className)}>
      <motion.div
        className="absolute inset-y-0 left-0 w-16 origin-left bg-bleu"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.2, delay: delai, ease: EASE_CB }}
      />
    </div>
  );
}

export function EntetePage({ titre, sousTitre, actions, className }: PropsEntete) {
  const { numero } = usePageCourante();
  return (
    <header className={cn("mb-8 lg:mb-12", className)}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }} className="cb-micro flex items-center gap-3 text-doux">
        <span className="text-bleu">{deux(numero)}</span>
        <span className="h-px w-8 bg-ligne-2" />
        <span>{deux(NAVIGATION.length)}</span>
      </motion.div>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="min-w-0 max-w-4xl">
          <h1 className="text-[30px] leading-[1.02] sm:text-[44px] lg:text-[54px]">
            <Revele>{titre}</Revele>
          </h1>
          {sousTitre ? (
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.35, ease: EASE_CB }}
              className="mt-4 max-w-2xl text-[14.5px] leading-relaxed text-doux"
            >
              {sousTitre}
            </motion.p>
          ) : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <Filet className="mt-7" />
    </header>
  );
}

/** Voiture sous un projecteur de studio, avec son reflet au sol. */
export function VoitureStudio({ className, phares }: { className?: string; phares?: boolean }) {
  return (
    <div className={cn("relative", className)}>
      <div aria-hidden className="absolute inset-x-[-10%] bottom-[-14%] h-[40%] bg-[radial-gradient(50%_50%_at_50%_50%,rgba(226,174,82,0.16),transparent_70%)]" />
      <div className={cn("cb-reflet relative", phares && "cb-phares")}>
        <Silhouette carrosserie="berline" couleur="#1d1d1f" ombre={false} className="w-full" />
      </div>
      <div aria-hidden className="relative -mt-[2%] h-[26%] scale-y-[-1] overflow-hidden opacity-[0.09] [mask-image:linear-gradient(to_top,#000,transparent_75%)]">
        <Silhouette carrosserie="berline" couleur="#1d1d1f" ombre={false} className="w-full" />
      </div>
      {phares ? (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute left-[-55%] top-[21%] h-[46%] w-[62%] origin-right"
          style={{ background: "linear-gradient(270deg, rgba(255,243,214,0.55), rgba(255,243,214,0) 85%)", clipPath: "polygon(100% 42%, 0 0, 0 100%, 100% 58%)" }}
          initial={{ opacity: 0, scaleX: 0.3 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ duration: 0.45, ease: EASE_CB }}
        />
      ) : null}
    </div>
  );
}

function Mesure({ valeur, libelle, format, ton }: { valeur: number; libelle: string; format?: (n: number) => string; ton?: string }) {
  return (
    <div className="border-t border-ligne pt-4">
      <div className={cn("cb-fin text-[38px] leading-none sm:text-[46px]", ton)}>
        <Compteur valeur={valeur} format={format ?? ((n) => deux(Math.round(n)))} duree={1.8} />
      </div>
      <div className="cb-micro mt-3 text-[9px] text-doux">{libelle}</div>
    </div>
  );
}

export function HeroTableau({ recherchesMois, economies, surTrouver }: PropsHero) {
  const patron = useDonnees((s) => s.reglages.garage.patron);
  const heure = Number(new Intl.DateTimeFormat("fr-FR", { hour: "numeric", timeZone: "Europe/Paris" }).format(new Date()));
  return (
    <section className="mb-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2 }} className="cb-micro flex items-center gap-3 text-doux">
        <span className="text-bleu">{dateDuJour()}</span>
      </motion.div>
      <h1 className="mt-4 text-[34px] leading-[1.02] sm:text-[52px] lg:text-[64px]">
        <Revele>{heure >= 18 ? "Bonsoir" : "Bonjour"},</Revele>
        <Revele delai={0.12} className="cb-laiton">
          {patron}.
        </Revele>
      </h1>

      <motion.article
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.4, delay: 0.3 }}
        className="relative mt-8 grid overflow-hidden border border-ligne bg-[radial-gradient(90%_120%_at_85%_10%,#1a1712_0%,#0c0c0d_55%)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
      >
        <div className="relative z-10 p-6 sm:p-9">
          <div className="cb-micro flex items-center gap-3 text-bleu">
            <span>N°1</span>
            <span className="h-px w-10 bg-bleu/60" />
            <span className="text-doux">Pièces d'occasion</span>
          </div>
          <h2 className="mt-6 text-[30px] leading-[1.04] sm:text-[42px]">
            <Revele delai={0.4}>Trouver.</Revele>
            <Revele delai={0.5}>Comparer.</Revele>
            <Revele delai={0.6} className="cb-laiton">
              Chiffrer.
            </Revele>
          </h2>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.9 }} className="mt-5 max-w-sm text-[14px] leading-relaxed text-doux">
            La carte grise, la pièce, la recherche en direct chez les casses : un devis neuf et occasion, port compris, en deux minutes.
          </motion.p>
          <div className="mt-8 grid max-w-md grid-cols-2 gap-6">
            <Mesure valeur={recherchesMois} libelle="Recherches ce mois" />
            <Mesure valeur={economies} format={euroRond} libelle="Économisés" ton="text-vert" />
          </div>
          <motion.button
            type="button"
            onClick={surTrouver}
            whileTap={{ scale: 0.98 }}
            className="cb-micro group relative mt-9 inline-flex h-12 items-center gap-4 overflow-hidden border border-bleu px-6 text-[10.5px] text-bleu-clair transition-colors duration-500 hover:text-sur-accent"
          >
            <span className="absolute inset-0 origin-left scale-x-0 bg-bleu transition-transform duration-500 ease-out group-hover:scale-x-100" />
            <span className="relative">Trouver une pièce</span>
            <ArrowRight className="relative size-4 transition-transform duration-500 group-hover:translate-x-1" />
          </motion.button>
        </div>
        <div className="relative flex items-end justify-center px-6 pb-8 pt-2 sm:px-10 lg:items-center lg:pb-0 lg:pt-0">
          <span aria-hidden className="cb-fin pointer-events-none absolute right-4 top-2 select-none text-[140px] leading-none text-texte/[0.04] sm:text-[220px]">
            01
          </span>
          <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1.8, delay: 0.5, ease: EASE_CB }} className="w-full max-w-[520px]">
            <VoitureStudio />
          </motion.div>
        </div>
      </motion.article>
    </section>
  );
}

export function Demarrage() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <div className="flex w-[200px] flex-col items-center">
        <div className="cb-titre flex text-[18px] font-semibold">
          {"MARLOT".split("").map((l, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, letterSpacing: "0.1em" }}
              animate={{ opacity: 1, letterSpacing: "0.34em" }}
              transition={{ duration: 1.4, delay: i * 0.08, ease: EASE_CB }}
            >
              {l}
            </motion.span>
          ))}
        </div>
        <div className="mt-5 h-px w-full overflow-hidden bg-ligne">
          <motion.div className="h-px w-1/3 bg-bleu" animate={{ x: ["-100%", "300%"] }} transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }} />
        </div>
      </div>
    </div>
  );
}
