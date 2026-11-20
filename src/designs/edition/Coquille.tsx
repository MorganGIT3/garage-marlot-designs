// Édition : un sommaire de magazine à gauche (ordinateur), un bandeau + sommaire plein écran (téléphone).

import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Dialog } from "radix-ui";
import { ArrowUpRight, X } from "lucide-react";
import { NAVIGATION, SortiePages, dateDuJour, numeroSemaine, useBadges, usePageCourante, type TransitionPage } from "../commun";
import { useDonnees } from "@/store/donnees";
import { cn } from "@/lib/utils";
import { EASE_EDITION, Logo } from "./elements";

const TRANSITION: TransitionPage = {
  initial: { opacity: 0, x: 26 },
  animate: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE_EDITION } },
  exit: { opacity: 0, x: -14, transition: { duration: 0.16, ease: "easeIn" } },
};

function deux(n: number) {
  return String(n).padStart(2, "0");
}

function Sommaire({ surNaviguer }: { surNaviguer?: () => void }) {
  const badges = useBadges();
  return (
    <ul className="border-t border-texte">
      {NAVIGATION.map((e, i) => (
        <li key={e.chemin} className="border-b border-ligne-2">
          <NavLink to={e.chemin} onClick={surNaviguer} className="group relative flex items-baseline gap-3 py-[9px]">
            {({ isActive }) => (
              <>
                <span className={cn("ed-mono w-6 shrink-0 text-[10px] transition-colors", isActive ? "text-bleu-clair" : "text-pale group-hover:text-texte")}>{deux(i + 1)}</span>
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate transition-all duration-300",
                    isActive ? "ed-titre text-[23px] italic leading-none" : "text-[14.5px] font-medium text-doux group-hover:text-texte",
                  )}
                >
                  {e.libelle}
                </span>
                {badges[e.chemin] ? (
                  <span className={cn("ed-mono text-[10px]", e.chemin === "/rappels" ? "text-bleu-clair" : "text-doux")}>({badges[e.chemin]})</span>
                ) : null}
                {isActive ? <motion.span layoutId="ed-repere" className="absolute -left-7 top-1/2 h-[3px] w-4 -translate-y-1/2 bg-bleu" /> : null}
              </>
            )}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

function SommairePleinEcran({ ouvert, surFermer }: { ouvert: boolean; surFermer: () => void }) {
  const badges = useBadges();
  const { pathname } = useLocation();
  const patron = useDonnees((s) => s.reglages.garage.patron);
  return (
    <Dialog.Root open={ouvert} onOpenChange={(o) => !o && surFermer()}>
      <AnimatePresence>
        {ouvert ? (
          <Dialog.Portal forceMount>
            <Dialog.Content asChild forceMount>
              <motion.div
                className="haut-sur bas-sur fixed inset-0 z-50 flex flex-col overflow-y-auto bg-fond outline-none lg:hidden"
                initial={{ clipPath: "inset(0 0 100% 0)" }}
                animate={{ clipPath: "inset(0 0 0% 0)", transition: { duration: 0.55, ease: EASE_EDITION } }}
                exit={{ clipPath: "inset(0 0 100% 0)", transition: { duration: 0.35, ease: [0.6, 0, 0.8, 0.3] } }}
              >
                <Dialog.Title className="sr-only">Sommaire</Dialog.Title>
                <Dialog.Description className="sr-only">Toutes les rubriques du Garage Marlot</Dialog.Description>
                <div className="flex h-14 shrink-0 items-center justify-between border-b border-texte px-4">
                  <span className="ed-mono text-[10.5px]">Sommaire · N° {numeroSemaine()}</span>
                  <Dialog.Close className="ed-mono flex h-10 items-center gap-1.5 text-[10.5px]" aria-label="Fermer le sommaire">
                    Fermer <X className="size-4" />
                  </Dialog.Close>
                </div>
                <nav className="flex-1 px-4 pt-3" aria-label="Navigation principale">
                  {NAVIGATION.map((e, i) => {
                    const actif = pathname.startsWith(e.chemin);
                    return (
                      <Link key={e.chemin} to={e.chemin} onClick={surFermer} className="flex items-baseline gap-3 border-b border-ligne-2 py-2.5">
                        <span className={cn("ed-mono w-7 shrink-0 text-[10.5px]", actif ? "text-bleu-clair" : "text-pale")}>{deux(i + 1)}</span>
                        <span className="block min-w-0 flex-1 overflow-hidden">
                          <motion.span
                            className={cn("ed-titre block truncate text-[33px] leading-[1.08]", actif && "italic text-bleu-clair")}
                            initial={{ y: "110%" }}
                            animate={{ y: 0, transition: { duration: 0.55, delay: 0.12 + i * 0.035, ease: EASE_EDITION } }}
                          >
                            {e.libelle}
                          </motion.span>
                        </span>
                        {badges[e.chemin] ? <span className="ed-mono text-[10.5px] text-doux">({badges[e.chemin]})</span> : null}
                      </Link>
                    );
                  })}
                </nav>
                <div className="mt-6 flex items-end justify-between border-t border-texte px-4 py-4">
                  <div>
                    <div className="ed-titre text-[22px] italic leading-none">Réparé juste, payé juste.</div>
                    <div className="ed-mono mt-2 text-[9.5px] text-doux">Garage Marlot · {patron}, patron</div>
                  </div>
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
  const [ouvert, setOuvert] = useState(false);
  const patron = useDonnees((s) => s.reglages.garage.patron);

  useEffect(() => {
    setOuvert(false);
  }, [pathname]);

  return (
    <div className="min-h-dvh">
      {/* Sommaire — ordinateur */}
      <motion.aside
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.7, ease: EASE_EDITION }}
        className="fixed inset-y-0 left-0 z-30 hidden w-[292px] flex-col border-r border-texte lg:flex"
      >
        <div className="px-7 pt-8">
          <Link to="/tableau-de-bord" aria-label="Garage Marlot — tableau de bord">
            <Logo />
          </Link>
          <div className="ed-mono mt-6 flex justify-between border-y border-texte py-1.5 text-[9.5px]">
            <span>{dateDuJour({ weekday: "short", day: "numeric", month: "short" })}</span>
            <span>Édition n° {numeroSemaine()}</span>
          </div>
        </div>
        <nav className="scrollbar-fine mt-7 flex-1 overflow-y-auto px-7" aria-label="Navigation principale">
          <div className="ed-mono mb-2 text-[9.5px] text-doux">Sommaire</div>
          <Sommaire />
        </nav>
        <div className="border-t border-texte px-7 py-4">
          <div className="flex items-center gap-3">
            <div className="ed-titre grid size-10 place-items-center border border-texte text-[22px] italic">{patron.slice(0, 1)}</div>
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[14px] font-semibold">{patron}</div>
              <div className="ed-mono mt-1 text-[9px] text-doux">Le patron · en ligne</div>
            </div>
          </div>
        </div>
      </motion.aside>

      {/* Bandeau — téléphone */}
      <header className="haut-sur sticky top-0 z-30 border-b border-texte bg-fond/95 backdrop-blur-md lg:hidden">
        <div className="flex h-[54px] items-center justify-between gap-2 px-4">
          <Link to="/tableau-de-bord" aria-label="Garage Marlot — tableau de bord">
            <Logo compact />
          </Link>
          <div className="flex items-center gap-1.5">
            {!pathname.startsWith("/pieces") ? (
              <Link to="/pieces" className="btn btn-primaire flex h-9 items-center gap-1 px-3 text-[12.5px]">
                Pièce <ArrowUpRight className="size-3.5" />
              </Link>
            ) : null}
            <button type="button" onClick={() => setOuvert(true)} className="ed-mono flex h-10 items-center gap-2 pl-2 text-[10.5px]" aria-label="Ouvrir le sommaire">
              Sommaire
              <span className="flex w-5 flex-col gap-[5px]">
                <span className="h-[1.5px] bg-texte" />
                <span className="h-[1.5px] w-3/4 bg-texte" />
              </span>
            </button>
          </div>
        </div>
        <div className="ed-mono flex h-7 items-center justify-between border-t border-ligne-2 px-4 text-[9.5px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={numero}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="truncate"
            >
              <span className="text-bleu-clair">N° {deux(numero)}</span> — {entree.libelle}
            </motion.span>
          </AnimatePresence>
          <span className="shrink-0 text-doux">{dateDuJour({ weekday: "short", day: "numeric", month: "short" })}</span>
        </div>
      </header>

      <main className="lg:pl-[292px]">
        {/* Titre courant — ordinateur */}
        <div className="ed-mono sticky top-0 z-20 hidden h-11 items-center justify-between border-b border-texte bg-fond/95 px-10 text-[10px] backdrop-blur-md lg:flex">
          <span className="flex items-center gap-2">
            Garage Marlot <span className="text-pale">—</span>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={numero} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.18 }}>
                {entree.libelle}
              </motion.span>
            </AnimatePresence>
          </span>
          <span>
            p. <span className="text-bleu-clair">{deux(numero)}</span> / {deux(NAVIGATION.length)}
          </span>
        </div>
        <SortiePages transition={TRANSITION} />
      </main>

      <SommairePleinEcran ouvert={ouvert} surFermer={() => setOuvert(false)} />
    </div>
  );
}
