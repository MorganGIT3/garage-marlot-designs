// Carbone : une barre fine en haut, et un menu plein écran aux grandes capitales révélées une à une.

import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Dialog } from "radix-ui";
import { NAVIGATION, SortiePages, dateDuJour, useBadges, usePageCourante, type TransitionPage } from "../commun";
import { useDonnees } from "@/store/donnees";
import { cn } from "@/lib/utils";
import { EASE_CB, Logo, deux } from "./elements";

const TRANSITION: TransitionPage = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0, transition: { duration: 1, ease: EASE_CB } },
  exit: { opacity: 0, transition: { duration: 0.28, ease: "easeIn" } },
};

const RAPIDES = ["/pieces", "/tableau-de-bord", "/atelier", "/factures"];

function MenuPleinEcran({ ouvert, surFermer }: { ouvert: boolean; surFermer: () => void }) {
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
                className="haut-sur bas-sur fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#080808] outline-none"
                initial={{ clipPath: "inset(0 0 100% 0)" }}
                animate={{ clipPath: "inset(0 0 0% 0)", transition: { duration: 0.9, ease: EASE_CB } }}
                exit={{ clipPath: "inset(0 0 100% 0)", transition: { duration: 0.6, ease: [0.7, 0, 0.84, 0] } }}
              >
                <Dialog.Title className="sr-only">Menu</Dialog.Title>
                <Dialog.Description className="sr-only">Toutes les rubriques du Garage Marlot</Dialog.Description>
                <div className="mx-auto flex h-[60px] w-full max-w-[1600px] shrink-0 items-center justify-between px-5 sm:px-8 lg:px-12">
                  <Logo compact />
                  <Dialog.Close className="cb-micro flex h-10 items-center gap-3 text-[10px] text-texte" aria-label="Fermer le menu">
                    Fermer
                    <span className="relative block size-4">
                      <span className="absolute left-0 top-1/2 h-px w-4 rotate-45 bg-texte" />
                      <span className="absolute left-0 top-1/2 h-px w-4 -rotate-45 bg-texte" />
                    </span>
                  </Dialog.Close>
                </div>
                <nav className="mx-auto w-full max-w-[1600px] flex-1 px-5 pt-6 sm:px-8 lg:px-12 lg:pt-12" aria-label="Navigation principale">
                  {NAVIGATION.map((e, i) => {
                    const actif = pathname.startsWith(e.chemin);
                    return (
                      <Link key={e.chemin} to={e.chemin} onClick={surFermer} className="group flex items-baseline gap-4 border-b border-ligne py-3 lg:gap-8 lg:py-4">
                        <motion.span
                          className={cn("cb-micro w-7 shrink-0 text-[9.5px]", actif ? "text-bleu" : "text-pale")}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1, transition: { delay: 0.35 + i * 0.05 } }}
                        >
                          {deux(i + 1)}
                        </motion.span>
                        <span className="block min-w-0 flex-1 overflow-hidden">
                          <motion.span
                            className={cn(
                              "cb-titre block truncate text-[24px] leading-[1.1] transition-[color,transform] duration-500 group-hover:translate-x-3 sm:text-[38px] lg:text-[52px]",
                              actif ? "cb-laiton" : "text-texte/85 group-hover:text-texte",
                            )}
                            initial={{ y: "110%" }}
                            animate={{ y: 0, transition: { duration: 1, delay: 0.25 + i * 0.05, ease: EASE_CB } }}
                          >
                            {e.libelle}
                          </motion.span>
                        </span>
                        {badges[e.chemin] ? <span className="cb-micro text-[9.5px] text-bleu-clair">{deux(badges[e.chemin])}</span> : null}
                      </Link>
                    );
                  })}
                </nav>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { delay: 0.8, duration: 1 } }}
                  className="mx-auto flex w-full max-w-[1600px] items-end justify-between px-5 py-6 sm:px-8 lg:px-12"
                >
                  <div className="cb-micro text-[9px] text-doux">
                    {patron} · <span className="text-bleu">patron</span>
                  </div>
                  <div className="cb-micro text-right text-[9px] text-doux">Réparé juste, payé juste</div>
                </motion.div>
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
  const [menu, setMenu] = useState(false);
  const badges = useBadges();
  const cle = pathname.split("/")[1];

  useEffect(() => {
    setMenu(false);
  }, [pathname]);

  return (
    <div className="min-h-dvh">
      <motion.header
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2 }}
        className="haut-sur sticky top-0 z-30 border-b border-ligne bg-[#0a0a0a]/80 backdrop-blur-xl"
      >
        <div className="mx-auto flex h-[60px] max-w-[1600px] items-center gap-6 px-5 sm:px-8 lg:px-12">
          <Link to="/tableau-de-bord" aria-label="Garage Marlot — tableau de bord" className="shrink-0">
            <Logo compact />
          </Link>
          {/* Rubrique courante (téléphone) */}
          <div className="min-w-0 flex-1 lg:hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={numero}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.4, ease: EASE_CB }}
                className="cb-micro truncate text-right text-[9px] text-doux"
              >
                <span className="text-bleu">{deux(numero)}</span> {entree.court}
              </motion.div>
            </AnimatePresence>
          </div>
          {/* Accès rapides (ordinateur) */}
          <nav className="hidden flex-1 items-center justify-center gap-9 lg:flex" aria-label="Accès rapides">
            {RAPIDES.map((chemin) => {
              const e = NAVIGATION.find((x) => x.chemin === chemin)!;
              return (
                <NavLink key={chemin} to={chemin} className="cb-micro relative py-2 text-[10px] text-doux transition-colors duration-300 hover:text-texte aria-[current=page]:text-texte">
                  {({ isActive }) => (
                    <>
                      {e.court}
                      {badges[chemin] ? <span className="ml-1.5 text-bleu-clair">{deux(badges[chemin])}</span> : null}
                      {isActive ? <motion.span layoutId="cb-rapide" className="absolute inset-x-0 -bottom-[11px] h-px bg-bleu" transition={{ duration: 0.6, ease: EASE_CB }} /> : null}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
          <div className="cb-micro hidden text-[9.5px] text-pale xl:block">{dateDuJour({ weekday: "short", day: "numeric", month: "short" })}</div>
          <button type="button" onClick={() => setMenu(true)} className="cb-micro flex h-10 shrink-0 items-center gap-3 text-[10px] text-texte" aria-label="Ouvrir le menu">
            Menu
            <span className="flex w-6 flex-col items-end gap-[6px]">
              <span className="h-px w-6 bg-texte" />
              <span className="h-px w-4 bg-bleu" />
            </span>
          </button>
        </div>
        {/* Filet de laiton qui traverse à chaque changement de page */}
        <motion.div
          key={cle}
          aria-hidden
          className="absolute inset-x-0 -bottom-px h-px origin-left bg-gradient-to-r from-transparent via-bleu to-transparent"
          initial={{ scaleX: 0, opacity: 1 }}
          animate={{ scaleX: 1, opacity: [1, 1, 0] }}
          transition={{ duration: 1.4, ease: EASE_CB }}
        />
      </motion.header>

      <main className="mx-auto max-w-[1600px]">
        <SortiePages transition={TRANSITION} />
      </main>

      <MenuPleinEcran ouvert={menu} surFermer={() => setMenu(false)} />
    </div>
  );
}
