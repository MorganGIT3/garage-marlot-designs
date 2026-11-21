// Blueprint : la navigation est une nomenclature de plan (ordinateur) et un cartouche en bas d'écran (téléphone).

import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import { NAVIGATION, SortiePages, useBadges, usePageCourante, type TransitionPage } from "../commun";
import { useDonnees } from "@/store/donnees";
import { cn } from "@/lib/utils";
import { EASE_BP, Logo, Tampon, dateCartouche, deux } from "./elements";

const TRANSITION: TransitionPage = {
  initial: { opacity: 0.2, clipPath: "inset(0 0 100% 0)" },
  animate: { opacity: 1, clipPath: "inset(0 0 0% 0)", transition: { duration: 0.75, ease: EASE_BP }, transitionEnd: { clipPath: "none" } },
  exit: { opacity: 0, transition: { duration: 0.14 } },
};

const BAS = ["/pieces", "/tableau-de-bord", "/atelier", "/factures"];

function Nomenclature({ surNaviguer, idActif }: { surNaviguer?: () => void; idActif: string }) {
  const badges = useBadges();
  return (
    <div className="border border-[#cfe6ff]/40">
      <div className="bp-mono grid grid-cols-[42px_1fr_40px] border-b border-[#cfe6ff]/40 text-[9.5px] text-doux">
        <span className="border-r border-[#cfe6ff]/40 px-2 py-1.5">Rep.</span>
        <span className="px-2.5 py-1.5">Désignation</span>
        <span className="border-l border-[#cfe6ff]/40 px-2 py-1.5 text-center">Qté</span>
      </div>
      {NAVIGATION.map((e, i) => (
        <NavLink key={e.chemin} to={e.chemin} onClick={surNaviguer} className="group relative grid grid-cols-[42px_1fr_40px] border-b border-[#cfe6ff]/20 last:border-b-0">
          {({ isActive }) => (
            <>
              {isActive ? (
                <motion.span layoutId={`bp-nom-${idActif}`} className="bp-hachures absolute inset-0 opacity-40" transition={{ duration: 0.35, ease: EASE_BP }} />
              ) : null}
              {isActive ? <motion.span layoutId={`bp-rouge-${idActif}`} className="absolute inset-y-0 left-0 w-[3px] bg-bleu" transition={{ duration: 0.35, ease: EASE_BP }} /> : null}
              <span className={cn("bp-mono relative border-r border-[#cfe6ff]/40 px-2 py-2.5 text-[11px]", isActive ? "text-bleu-clair" : "text-pale")}>{deux(i + 1)}</span>
              <span
                className={cn(
                  "bp-titre relative truncate px-2.5 py-2.5 text-[13px] tracking-[0.03em] transition-colors",
                  isActive ? "text-texte" : "text-doux group-hover:text-texte",
                )}
              >
                {e.libelle}
              </span>
              <span className="bp-mono relative border-l border-[#cfe6ff]/40 px-2 py-2.5 text-center text-[11px] text-[#7fd8ff]">
                {badges[e.chemin] ? deux(badges[e.chemin]) : "—"}
              </span>
            </>
          )}
        </NavLink>
      ))}
    </div>
  );
}

function Cartouche({ numero }: { numero: number }) {
  const patron = useDonnees((s) => s.reglages.garage.patron);
  const cases: [string, React.ReactNode][] = [
    ["Dessiné par", patron],
    ["Échelle", "1:1"],
    ["Planche", `${deux(numero)} / ${deux(NAVIGATION.length)}`],
    ["Date", dateCartouche()],
  ];
  return (
    <div className="grid grid-cols-2 border border-[#cfe6ff]/40">
      {cases.map(([l, v], i) => (
        <div key={l} className={cn("px-2.5 py-1.5", i % 2 === 0 && "border-r border-[#cfe6ff]/40", i < 2 && "border-b border-[#cfe6ff]/40")}>
          <div className="bp-mono text-[8.5px] text-pale">{l}</div>
          <div className="bp-mono mt-0.5 text-[11.5px] text-texte">{v}</div>
        </div>
      ))}
    </div>
  );
}

function IndexPleinEcran({ ouvert, surFermer }: { ouvert: boolean; surFermer: () => void }) {
  const { numero } = usePageCourante();
  return (
    <Dialog.Root open={ouvert} onOpenChange={(o) => !o && surFermer()}>
      <AnimatePresence>
        {ouvert ? (
          <Dialog.Portal forceMount>
            <Dialog.Content asChild forceMount>
              <motion.div
                className="haut-sur bas-sur fixed inset-0 z-50 flex flex-col overflow-y-auto bg-fond px-4 outline-none lg:hidden"
                style={{
                  backgroundImage:
                    "linear-gradient(rgb(207 230 255 / 0.085) 1px, transparent 1px), linear-gradient(90deg, rgb(207 230 255 / 0.085) 1px, transparent 1px)",
                  backgroundSize: "24px 24px",
                }}
                initial={{ clipPath: "inset(0 0 100% 0)" }}
                animate={{ clipPath: "inset(0 0 0% 0)", transition: { duration: 0.5, ease: EASE_BP } }}
                exit={{ clipPath: "inset(100% 0 0 0)", transition: { duration: 0.35, ease: EASE_BP } }}
              >
                <Dialog.Title className="sr-only">Index des planches</Dialog.Title>
                <Dialog.Description className="sr-only">Navigation du Garage Marlot</Dialog.Description>
                <div className="flex h-[54px] shrink-0 items-center justify-between">
                  <Logo compact />
                  <Dialog.Close className="bp-mono flex h-10 items-center gap-1.5 border border-[#cfe6ff]/50 px-3 text-[10.5px]" aria-label="Fermer l'index">
                    Fermer <X className="size-4" />
                  </Dialog.Close>
                </div>
                <div className="bp-mono mb-2 mt-4 text-[10px] text-doux">Nomenclature des planches</div>
                <Nomenclature surNaviguer={surFermer} idActif="index" />
                <div className="mt-auto pt-6">
                  <Cartouche numero={numero} />
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        ) : null}
      </AnimatePresence>
    </Dialog.Root>
  );
}

export function Coquille() {
  const { pathname } = useLocation();
  const { entree, numero } = usePageCourante();
  const [index, setIndex] = useState(false);
  const badges = useBadges();
  const cle = pathname.split("/")[1];

  useEffect(() => {
    setIndex(false);
  }, [pathname]);

  return (
    <div className="min-h-dvh">
      {/* Nomenclature — ordinateur */}
      <motion.aside
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="fixed inset-y-0 left-0 z-30 hidden w-[288px] flex-col border-r border-[#cfe6ff]/35 bg-nav/90 px-5 backdrop-blur-sm lg:flex"
      >
        <div className="pb-6 pt-7">
          <Link to="/tableau-de-bord" aria-label="Garage Marlot — tableau de bord">
            <Logo />
          </Link>
        </div>
        <div className="bp-mono mb-2 text-[9.5px] text-doux">Nomenclature</div>
        <div className="scrollbar-fine min-h-0 flex-1 overflow-y-auto">
          <Nomenclature idActif="bureau" />
        </div>
        <div className="py-5">
          <Cartouche numero={numero} />
        </div>
      </motion.aside>

      {/* Barre du haut — téléphone */}
      <header className="haut-sur sticky top-0 z-30 border-b border-[#cfe6ff]/35 bg-fond/90 backdrop-blur-md lg:hidden">
        <div className="flex h-[50px] items-center gap-3 px-4">
          <Link to="/tableau-de-bord" aria-label="Garage Marlot — tableau de bord">
            <Tampon className="size-8" />
          </Link>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={numero}
              initial={{ opacity: 0, clipPath: "inset(0 100% 0 0)" }}
              animate={{ opacity: 1, clipPath: "inset(0 0% 0 0)" }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: EASE_BP }}
              className="min-w-0 flex-1 leading-none"
            >
              <div className="bp-mono text-[9px] text-doux">
                Pl. <span className="text-bleu-clair">{deux(numero)}</span> / {deux(NAVIGATION.length)}
              </div>
              <div className="bp-titre mt-1 truncate text-[15px] tracking-[0.07em]">{entree.libelle}</div>
            </motion.div>
          </AnimatePresence>
          <button type="button" onClick={() => setIndex(true)} className="bp-mono flex h-9 items-center border border-[#cfe6ff]/50 px-3 text-[10.5px]" aria-label="Ouvrir l'index">
            Index
          </button>
        </div>
      </header>

      <main className="lg:pl-[288px]">
        <SortiePages transition={TRANSITION} />
      </main>

      {/* Ligne de balayage à chaque changement de planche */}
      <motion.div
        key={cle}
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 z-20 h-px bg-[#7fd8ff] shadow-[0_0_16px_3px_rgba(127,216,255,0.55)] lg:left-[288px]"
        initial={{ y: 0, opacity: 1 }}
        animate={{ y: "100vh", opacity: [1, 1, 0] }}
        transition={{ duration: 0.75, ease: EASE_BP }}
      />

      {/* Cartouche de navigation — téléphone */}
      <nav className="bas-sur fixed inset-x-0 bottom-0 z-40 border-t border-[#cfe6ff]/45 bg-nav/95 backdrop-blur-md lg:hidden" aria-label="Navigation principale">
        <div className="grid grid-cols-5">
          {BAS.map((chemin) => {
            const i = NAVIGATION.findIndex((x) => x.chemin === chemin);
            const e = NAVIGATION[i];
            const actif = pathname.startsWith(chemin);
            return (
              <Link key={chemin} to={chemin} className="relative flex h-[56px] flex-col justify-center border-r border-[#cfe6ff]/25 px-2">
                {actif ? <motion.span layoutId="bp-bas" className="bp-hachures absolute inset-0 opacity-35" transition={{ duration: 0.3, ease: EASE_BP }} /> : null}
                {actif ? <motion.span layoutId="bp-bas-trait" className="absolute inset-x-0 top-0 h-[2px] bg-bleu" transition={{ duration: 0.3, ease: EASE_BP }} /> : null}
                <span className={cn("bp-mono relative text-[9px]", actif ? "text-bleu-clair" : "text-pale")}>
                  {deux(i + 1)}
                  {badges[chemin] ? <span className="ml-1 text-[#7fd8ff]">·{badges[chemin]}</span> : null}
                </span>
                <span className={cn("bp-titre relative mt-0.5 truncate text-[11.5px] tracking-[0.02em]", actif ? "text-texte" : "text-doux")}>{e.court}</span>
              </Link>
            );
          })}
          <button type="button" onClick={() => setIndex(true)} className="relative flex h-[56px] flex-col justify-center px-2 text-left" aria-label="Toutes les planches">
            <span className="bp-mono text-[9px] text-pale">01—09</span>
            <span className="bp-titre mt-0.5 text-[12.5px] tracking-[0.05em] text-doux">Index</span>
          </button>
        </div>
      </nav>

      <IndexPleinEcran ouvert={index} surFermer={() => setIndex(false)} />
    </div>
  );
}
