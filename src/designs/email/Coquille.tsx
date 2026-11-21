// Émail : un grand panneau marine avec des plaques émaillées (ordinateur), une rangée de boutons ronds
// émaillés en bas d'écran (téléphone). Les pages arrivent comme une enseigne qui se balance.

import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Dialog } from "radix-ui";
import { LayoutGrid, X } from "lucide-react";
import { NAVIGATION, SortiePages, useBadges, usePageCourante, type TransitionPage } from "../commun";
import { useDonnees } from "@/store/donnees";
import { cn } from "@/lib/utils";
import { Ecusson, Logo, RESSORT_EMAIL } from "./elements";

const TRANSITION: TransitionPage = {
  initial: { opacity: 0, rotateX: -10, y: 26, transformPerspective: 1400, transformOrigin: "50% 0%" },
  animate: { opacity: 1, rotateX: 0, y: 0, transition: { type: "spring", stiffness: 180, damping: 13, mass: 0.9 } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.14 } },
};

const BAS = ["/pieces", "/tableau-de-bord", "/atelier", "/factures"];
const TEINTES = ["#d64933", "#e3a72f", "#1f5e5b", "#d64933", "#e3a72f", "#1f5e5b", "#d64933", "#e3a72f", "#1f5e5b"];

function Plaques({ surNaviguer }: { surNaviguer?: () => void }) {
  const badges = useBadges();
  return (
    <nav className="space-y-2" aria-label="Navigation principale">
      {NAVIGATION.map((e, i) => (
        <NavLink key={e.chemin} to={e.chemin} onClick={surNaviguer} className="group block">
          {({ isActive }) => (
            <motion.div
              whileHover={{ rotate: isActive ? 0 : -1.2 }}
              transition={RESSORT_EMAIL}
              className={cn(
                "relative flex h-[46px] items-center gap-3 rounded-[12px] border-2 px-2.5 transition-colors",
                isActive ? "border-[#fff6e6] bg-[#d64933] text-[#fff6e6]" : "border-[#fff6e6]/15 text-[#fff6e6]/80 hover:border-[#fff6e6]/40 hover:text-[#fff6e6]",
              )}
              style={isActive ? { boxShadow: "inset 0 0 0 2px #d64933, inset 0 0 0 3.5px rgba(255,246,230,0.6), 0 3px 0 #0b1120" } : undefined}
            >
              <span
                className="grid size-7 shrink-0 place-items-center rounded-full border-2 border-[#fff6e6] text-[#1d2943]"
                style={{ background: isActive ? "#fff6e6" : TEINTES[i] }}
              >
                <e.icone className={cn("size-[15px]", isActive ? "text-[#d64933]" : "text-[#fff6e6]")} />
              </span>
              <span className="em-titre flex-1 truncate text-[16px] font-bold">{e.libelle}</span>
              {badges[e.chemin] ? (
                <span className="em-titre grid h-6 min-w-6 place-items-center rounded-full bg-[#e3a72f] px-1.5 text-[13px] text-[#1d2943]">{badges[e.chemin]}</span>
              ) : null}
            </motion.div>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function ToutesLesPlaques({ ouvert, surFermer }: { ouvert: boolean; surFermer: () => void }) {
  return (
    <Dialog.Root open={ouvert} onOpenChange={(o) => !o && surFermer()}>
      <AnimatePresence>
        {ouvert ? (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-50 bg-[#1d2943]/55 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount>
              <motion.div
                className="bas-sur fixed inset-x-3 bottom-3 z-50 rounded-[22px] border-[3px] border-[#fff6e6] bg-[#1d2943] p-4 outline-none lg:hidden"
                style={{ boxShadow: "inset 0 0 0 3px #1d2943, inset 0 0 0 4.5px rgba(255,246,230,0.4), 0 20px 50px -10px rgba(0,0,0,0.5)" }}
                initial={{ y: "110%", rotate: 3 }}
                animate={{ y: 0, rotate: 0, transition: { type: "spring", stiffness: 260, damping: 22 } }}
                exit={{ y: "110%", transition: { duration: 0.22 } }}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <Dialog.Title className="em-titre text-[22px] text-[#fff6e6]">Le garage</Dialog.Title>
                  <Dialog.Description className="sr-only">Toutes les rubriques</Dialog.Description>
                  <Dialog.Close className="grid size-9 place-items-center rounded-full border-2 border-[#fff6e6]/40 text-[#fff6e6]" aria-label="Fermer">
                    <X className="size-4" />
                  </Dialog.Close>
                </div>
                <Plaques surNaviguer={surFermer} />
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
  const [tout, setTout] = useState(false);
  const badges = useBadges();
  const patron = useDonnees((s) => s.reglages.garage.patron);
  const dansBas = BAS.some((c) => pathname.startsWith(c));

  useEffect(() => {
    setTout(false);
  }, [pathname]);

  return (
    <div className="min-h-dvh">
      {/* Panneau marine — ordinateur */}
      <motion.aside
        initial={{ x: -30, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-y-3 left-3 z-30 hidden w-[272px] flex-col rounded-[22px] border-[3px] border-[#1d2943] bg-[#1d2943] text-[#fff6e6] lg:flex"
        style={{ boxShadow: "inset 0 0 0 3px #1d2943, inset 0 0 0 4.5px rgba(255,246,230,0.35), 0 5px 0 #0f1626, 0 30px 50px -30px rgba(29,41,67,0.9)" }}
      >
        <div className="flex flex-col items-center px-5 pb-5 pt-7 text-center">
          <Link to="/tableau-de-bord" aria-label="Garage Marlot — tableau de bord">
            <motion.div whileHover={{ rotate: 8 }} transition={RESSORT_EMAIL}>
              <Ecusson className="size-[92px]" />
            </motion.div>
          </Link>
          <div className="em-titre mt-3 text-[24px] leading-none">Garage Marlot</div>
          <div className="em-script mt-1 text-[15px] text-[#e3a72f]">réparé juste, payé juste</div>
        </div>
        <div className="scrollbar-fine min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          <Plaques />
        </div>
        <div className="mx-4 mb-4 flex items-center gap-3 rounded-[14px] border-2 border-[#fff6e6]/20 px-3 py-2.5">
          <span className="em-titre grid size-9 place-items-center rounded-full bg-[#e3a72f] text-[17px] text-[#1d2943]">{patron.slice(0, 1)}</span>
          <div className="leading-tight">
            <div className="text-[14px] font-semibold">{patron}</div>
            <div className="em-script text-[13px] text-[#fff6e6]/70">le patron</div>
          </div>
        </div>
      </motion.aside>

      {/* Enseigne du haut — téléphone */}
      <header className="haut-sur sticky top-0 z-30 border-b-2 border-[#1d2943] bg-[#f1e6d0]/95 backdrop-blur-md lg:hidden">
        <div className="flex h-[56px] items-center justify-between gap-3 px-4">
          <Link to="/tableau-de-bord" aria-label="Garage Marlot — tableau de bord">
            <Logo compact />
          </Link>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={numero}
              initial={{ rotate: -25, scale: 0.4, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={RESSORT_EMAIL}
              className="em-capitales max-w-[40%] truncate rounded-full border-2 border-[#1d2943] bg-[#e3a72f] px-3 py-1 text-[10px] text-[#1d2943] shadow-[0_2px_0_#1d2943]"
            >
              {entree.court}
            </motion.span>
          </AnimatePresence>
        </div>
      </header>

      <main className="lg:pl-[290px]">
        <SortiePages transition={TRANSITION} />
      </main>

      {/* Boutons émaillés — téléphone */}
      <nav
        className="bas-sur fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-[#1d2943] bg-[#1d2943] px-3 pt-2 lg:hidden"
        aria-label="Navigation principale"
      >
        <div className="grid grid-cols-5">
          {BAS.map((chemin) => {
            const e = NAVIGATION.find((x) => x.chemin === chemin)!;
            const actif = pathname.startsWith(chemin);
            return (
              <Link key={chemin} to={chemin} className="relative flex h-[58px] flex-col items-center justify-start gap-1">
                <motion.span
                  animate={{ y: actif ? -12 : 0, scale: actif ? 1.08 : 1 }}
                  transition={RESSORT_EMAIL}
                  className={cn("relative grid size-[40px] place-items-center rounded-full border-2", actif ? "border-[#fff6e6] bg-[#d64933]" : "border-[#fff6e6]/25 bg-[#26355a]")}
                  style={actif ? { boxShadow: "0 4px 0 #0b1120, inset 0 1px 0 rgba(255,255,255,0.3)" } : undefined}
                >
                  <e.icone className="size-[18px] text-[#fff6e6]" />
                  {badges[chemin] ? (
                    <span className="em-titre absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full border-2 border-[#1d2943] bg-[#e3a72f] text-[10.5px] text-[#1d2943]">
                      {badges[chemin]}
                    </span>
                  ) : null}
                </motion.span>
                <span className={cn("absolute bottom-0.5 text-[11px] font-semibold", actif ? "text-[#e3a72f]" : "text-[#fff6e6]/70")}>{e.court}</span>
              </Link>
            );
          })}
          <button type="button" onClick={() => setTout(true)} className="relative flex h-[58px] flex-col items-center justify-start gap-1" aria-label="Toutes les rubriques">
            <motion.span
              animate={{ y: !dansBas ? -12 : 0 }}
              transition={RESSORT_EMAIL}
              className={cn("grid size-[40px] place-items-center rounded-full border-2", !dansBas ? "border-[#fff6e6] bg-[#d64933]" : "border-[#fff6e6]/25 bg-[#26355a]")}
            >
              <LayoutGrid className="size-[18px] text-[#fff6e6]" />
            </motion.span>
            <span className={cn("absolute bottom-0.5 text-[11px] font-semibold", !dansBas ? "text-[#e3a72f]" : "text-[#fff6e6]/70")}>Tout</span>
          </button>
        </div>
      </nav>

      <ToutesLesPlaques ouvert={tout} surFermer={() => setTout(false)} />
    </div>
  );
}
