// Grand Prix : tour de chronométrage à gauche (ordinateur), dock façon tableau de bord de course (téléphone).

import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Dialog } from "radix-ui";
import { Grip, X } from "lucide-react";
import { NAVIGATION, SortiePages, numeroSemaine, useBadges, usePageCourante, type TransitionPage } from "../commun";
import { useDonnees } from "@/store/donnees";
import { cn } from "@/lib/utils";
import { Bandes, EASE_GP, Logo } from "./elements";

const TRANSITION: TransitionPage = {
  initial: { opacity: 0, x: 70, skewX: -6, filter: "blur(6px)" },
  animate: { opacity: 1, x: 0, skewX: 0, filter: "blur(0px)", transition: { duration: 0.42, ease: EASE_GP }, transitionEnd: { filter: "none" } },
  exit: { opacity: 0, x: -70, skewX: 6, filter: "blur(6px)", transition: { duration: 0.18, ease: [0.7, 0, 0.84, 0] } },
};

// Couleur d'écurie pour chaque rubrique (le petit trait de la tour de chronométrage).
const ECURIES = ["#ffd100", "#e8402a", "#38bdf8", "#3ddc84", "#ff8a1f", "#b49cff", "#f3ede0", "#f472b6", "#94a3b8"];

const DOCK = ["/pieces", "/tableau-de-bord", "/atelier", "/factures"];

function TourChrono() {
  const badges = useBadges();
  return (
    <nav className="mt-1 flex-1 overflow-y-auto pb-4 scrollbar-fine" aria-label="Navigation principale">
      {NAVIGATION.map((e, i) => (
        <NavLink key={e.chemin} to={e.chemin} className="group relative flex h-[46px] items-center gap-3 px-6">
          {({ isActive }) => (
            <>
              {isActive ? (
                <motion.span layoutId="gp-tour" className="gp-biais absolute inset-y-[5px] left-3 right-3 bg-bleu" transition={{ type: "spring", stiffness: 520, damping: 40 }} />
              ) : (
                <span className="gp-biais absolute inset-y-[5px] left-3 right-3 bg-carte-3 opacity-0 transition-opacity group-hover:opacity-100" />
              )}
              <span className={cn("gp-titre relative w-7 text-[15px]", isActive ? "text-sur-accent" : "text-pale")}>P{i + 1}</span>
              <span className="relative h-5 w-[4px] skew-x-[-16deg]" style={{ background: isActive ? "#0a1813" : ECURIES[i] }} />
              <span className={cn("gp-titre relative flex-1 truncate text-[17px] font-bold", isActive ? "text-sur-accent" : "text-texte/85 group-hover:text-texte")}>
                {e.libelle}
              </span>
              {badges[e.chemin] ? (
                <span className={cn("gp-chiffre relative text-[14px]", isActive ? "text-sur-accent" : e.chemin === "/rappels" ? "text-ambre-texte" : "text-doux")}>
                  +{badges[e.chemin]}
                </span>
              ) : null}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function FeuillePlus({ ouvert, surFermer }: { ouvert: boolean; surFermer: () => void }) {
  const badges = useBadges();
  const { pathname } = useLocation();
  const autres = NAVIGATION.map((e, i) => ({ ...e, position: i + 1 })).filter((e) => !DOCK.includes(e.chemin));
  return (
    <Dialog.Root open={ouvert} onOpenChange={(o) => !o && surFermer()}>
      <AnimatePresence>
        {ouvert ? (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-50 bg-black/60 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount>
              <motion.div
                className="bas-sur fixed inset-x-0 bottom-0 z-50 rounded-t-[14px] border-t-[3px] border-bleu bg-carte px-4 pt-4 outline-none lg:hidden"
                initial={{ y: "100%" }}
                animate={{ y: 0, transition: { type: "spring", stiffness: 420, damping: 40 } }}
                exit={{ y: "100%", transition: { duration: 0.2 } }}
              >
                <div className="flex items-center justify-between">
                  <Dialog.Title className="gp-titre text-[24px]">Toutes les rubriques</Dialog.Title>
                  <Dialog.Description className="sr-only">Navigation du Garage Marlot</Dialog.Description>
                  <Dialog.Close className="grid size-10 place-items-center text-doux" aria-label="Fermer">
                    <X className="size-5" />
                  </Dialog.Close>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2.5 pb-3">
                  {autres.map((e, i) => {
                    const actif = pathname.startsWith(e.chemin);
                    return (
                      <motion.div key={e.chemin} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + i * 0.04, ease: EASE_GP }}>
                        <Link
                          to={e.chemin}
                          onClick={surFermer}
                          className={cn("gp-biais flex h-[74px] flex-col justify-center px-5", actif ? "bg-bleu text-sur-accent" : "bg-carte-3 text-texte")}
                        >
                          <span className="flex items-center gap-2">
                            <span className={cn("gp-titre text-[13px]", actif ? "" : "text-pale")}>P{e.position}</span>
                            {badges[e.chemin] ? <span className="gp-chiffre text-[13px] text-ambre-texte">+{badges[e.chemin]}</span> : null}
                          </span>
                          <span className="gp-titre text-[17px] leading-[1.02]">{e.libelle}</span>
                        </Link>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        ) : null}
      </AnimatePresence>
    </Dialog.Root>
  );
}

function Dock({ surPlus }: { surPlus: () => void }) {
  const badges = useBadges();
  const { pathname } = useLocation();
  const dansDock = DOCK.some((c) => pathname.startsWith(c));
  return (
    <nav className="bas-sur fixed inset-x-0 bottom-0 z-40 border-t border-ligne-2 bg-nav/95 px-2 pt-1.5 backdrop-blur-xl lg:hidden" aria-label="Navigation principale">
      <div className="grid grid-cols-5">
        {DOCK.map((chemin) => {
          const e = NAVIGATION.find((x) => x.chemin === chemin)!;
          const actif = pathname.startsWith(chemin);
          return (
            <Link key={chemin} to={chemin} className="relative flex h-[52px] flex-col items-center justify-center gap-0.5">
              {actif ? <motion.span layoutId="gp-dock" className="gp-biais absolute inset-x-1 inset-y-0.5 bg-bleu" transition={{ type: "spring", stiffness: 500, damping: 38 }} /> : null}
              <e.icone className={cn("relative size-[19px]", actif ? "text-sur-accent" : "text-doux")} />
              <span className={cn("gp-titre relative text-[12.5px] leading-none", actif ? "text-sur-accent" : "text-doux")}>{e.court}</span>
              {badges[chemin] ? (
                <span className="gp-chiffre absolute right-2.5 top-0.5 grid h-4 min-w-4 place-items-center bg-rouge px-1 text-[11px] leading-none text-white">{badges[chemin]}</span>
              ) : null}
            </Link>
          );
        })}
        <button type="button" onClick={surPlus} className="relative flex h-[52px] flex-col items-center justify-center gap-0.5" aria-label="Toutes les rubriques">
          {!dansDock ? <motion.span layoutId="gp-dock" className="gp-biais absolute inset-x-1 inset-y-0.5 bg-bleu" /> : null}
          <Grip className={cn("relative size-[19px]", !dansDock ? "text-sur-accent" : "text-doux")} />
          <span className={cn("gp-titre relative text-[12.5px] leading-none", !dansDock ? "text-sur-accent" : "text-doux")}>Plus</span>
        </button>
      </div>
    </nav>
  );
}

export function Coquille() {
  const { pathname } = useLocation();
  const { entree, numero } = usePageCourante();
  const [plus, setPlus] = useState(false);
  const patron = useDonnees((s) => s.reglages.garage.patron);

  useEffect(() => {
    setPlus(false);
  }, [pathname]);

  return (
    <div className="min-h-dvh">
      {/* Tour de chronométrage — ordinateur */}
      <motion.aside
        initial={{ x: -40, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: EASE_GP }}
        className="fixed inset-y-0 left-0 z-30 hidden w-[270px] flex-col border-r border-ligne bg-nav lg:flex"
      >
        <div className="gp-damier-defile h-1.5 w-full opacity-80" />
        <div className="px-6 pb-2 pt-6">
          <Link to="/tableau-de-bord" aria-label="Garage Marlot — tableau de bord">
            <Logo />
          </Link>
        </div>
        <div className="gp-etiquette mx-6 mt-5 flex items-center justify-between border-b border-ligne pb-2 text-[11px] text-doux">
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 animate-pulse rounded-full bg-rouge" /> Classement
          </span>
          <span>Manche {numeroSemaine()}</span>
        </div>
        <TourChrono />
        <div className="border-t border-ligne px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="gp-biais gp-titre grid h-10 w-12 place-items-center bg-carte-3 text-[20px] text-bleu">{patron.slice(0, 1)}</div>
            <div className="min-w-0 leading-tight">
              <div className="gp-titre truncate text-[17px]">{patron}</div>
              <div className="gp-etiquette text-[10.5px] text-doux">Pilote n°1 · patron</div>
            </div>
          </div>
        </div>
      </motion.aside>

      {/* Barre du haut — téléphone */}
      <header className="haut-sur sticky top-0 z-30 border-b border-ligne bg-fond/90 backdrop-blur-xl lg:hidden">
        <div className="flex h-[52px] items-center justify-between gap-3 px-4">
          <Link to="/tableau-de-bord" aria-label="Garage Marlot — tableau de bord" className="flex items-center gap-2">
            <Bandes className="h-[17px] w-auto" />
            <span className="gp-titre text-[19px]">Marlot</span>
          </Link>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={numero}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.2 }}
              className="flex min-w-0 items-center gap-2"
            >
              <span className="gp-biais-petit gp-titre bg-bleu px-2 py-0.5 text-[13px] text-sur-accent">P{numero}</span>
              <span className="gp-titre truncate text-[16px]">{entree.court}</span>
            </motion.div>
          </AnimatePresence>
        </div>
      </header>

      <main className="lg:pl-[270px]">
        <SortiePages transition={TRANSITION} />
      </main>

      <Dock surPlus={() => setPlus(true)} />
      <FeuillePlus ouvert={plus} surFermer={() => setPlus(false)} />
    </div>
  );
}
