// Édition : l'écran de code est une une de journal. Le code se compose comme une ligne de caractères.

import { useEffect } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { ArrowRight, Delete } from "lucide-react";
import { TOUCHES, dateDuJour, numeroSemaine, useChiffreVisible, useSaisieCode } from "../commun";
import { cn } from "@/lib/utils";
import { DoubleFilet, EASE_EDITION } from "./elements";

function Asterisque({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      {[0, 60, 120].map((r) => (
        <rect key={r} x="10.6" y="2" width="2.8" height="20" rx="0.6" fill="currentColor" transform={`rotate(${r} 12 12)`} />
      ))}
    </svg>
  );
}

function LigneTitre({ children, delai, className }: { children: React.ReactNode; delai: number; className?: string }) {
  return (
    <div className="overflow-hidden">
      <motion.div initial={{ y: "102%" }} animate={{ y: 0 }} transition={{ duration: 0.9, delay: delai, ease: EASE_EDITION }} className={className}>
        {children}
      </motion.div>
    </div>
  );
}

export function Verrou() {
  const s = useSaisieCode();
  const visible = useChiffreVisible(s.code);
  const secousse = useAnimationControls();

  useEffect(() => {
    if (s.secousse > 0) void secousse.start({ x: [0, -16, 13, -9, 6, -3, 0], transition: { duration: 0.5 } });
  }, [s.secousse, secousse]);

  return (
    <motion.div
      className="haut-sur bas-sur min-h-dvh lg:grid lg:grid-cols-[minmax(0,1fr)_440px]"
      animate={s.succes ? { opacity: [1, 1, 0], y: [0, 0, -28] } : { opacity: 1, y: 0 }}
      transition={s.succes ? { duration: 0.72, times: [0, 0.6, 1], ease: "easeIn" } : { duration: 0 }}
    >
      {/* Une */}
      <section className="flex flex-col px-5 pt-3 lg:px-14 lg:pb-10 lg:pt-8">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
          className="ed-mono flex items-center justify-between border-b border-texte pb-2 text-[9.5px]"
        >
          <span>{dateDuJour({ weekday: "short", day: "numeric", month: "short", year: "numeric" })}</span>
          <span>
            Édition n° <span className="text-bleu-clair">{numeroSemaine()}</span>
          </span>
        </motion.div>

        <h1 className="ed-titre mt-4 text-[94px] leading-[0.84] tracking-[-0.03em] sm:text-[120px] lg:mt-8 lg:text-[clamp(120px,13vw,210px)]">
          <LigneTitre delai={0.1}>Garage</LigneTitre>
          <LigneTitre delai={0.22}>
            <em>Marlot</em>
            <span className="text-bleu">.</span>
          </LigneTitre>
        </h1>
        <DoubleFilet className="mt-4 lg:mt-6" delai={0.4} />
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="mt-2.5 flex items-start justify-between gap-4"
        >
          <span className="ed-titre text-[19px] italic leading-tight lg:text-[26px]">Réparé juste, payé juste.</span>
          <span className="ed-mono mt-1 text-right text-[9.5px] leading-snug text-doux">
            Accès
            <br />
            réservé
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="mt-auto hidden gap-10 pt-12 text-[15px] leading-relaxed text-doux lg:grid lg:grid-cols-2"
        >
          <p>
            <span className="ed-lettrine">B</span>ienvenue dans l'atelier. Ici, chaque pièce d'occasion est cherchée en direct, comparée au neuf et chiffrée au centime, port
            compris.
          </p>
          <p>
            Les voitures du jour, les devis à signer, les rappels à envoyer : tout le garage tient dans ces pages. Il ne manque que votre code pour tourner la première.
          </p>
        </motion.div>
      </section>

      {/* Code */}
      <section className="flex flex-col px-5 pb-4 pt-7 lg:border-l lg:border-texte lg:px-10 lg:pt-8">
        <div className="lg:mt-[22vh]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={s.succes ? "ok" : s.etape}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: EASE_EDITION }}
            >
              <h2 className="ed-titre text-[36px] leading-none">{s.succes ? <em>Le garage est ouvert.</em> : s.titre}</h2>
              <p className="mt-2 text-[14px] text-doux">{s.succes ? "Bonne journée." : s.aide}</p>
            </motion.div>
          </AnimatePresence>

          {/* Les cases du code */}
          <motion.div animate={secousse} className="mt-6 flex border-y border-texte" aria-live="polite" aria-label={`${s.code.length} chiffre(s) saisi(s)`}>
            {Array.from({ length: s.longueur }).map((_, i) => {
              const rempli = i < s.code.length || s.succes;
              const courant = i === s.code.length && !s.succes;
              return (
                <div
                  key={i}
                  className={cn(
                    "relative grid h-[74px] flex-1 place-items-center border-ligne-2 transition-colors duration-300 [&:not(:last-child)]:border-r",
                    s.succes && "bg-texte text-fond",
                  )}
                  style={s.succes ? { transitionDelay: `${i * 70}ms` } : undefined}
                >
                  <AnimatePresence mode="popLayout" initial={false}>
                    {rempli ? (
                      visible === i && !s.succes ? (
                        <motion.span
                          key="chiffre"
                          className="ed-titre text-[46px] leading-none"
                          initial={{ y: 20, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{ opacity: 0, scale: 0.6 }}
                          transition={{ duration: 0.18 }}
                        >
                          {s.code[i]}
                        </motion.span>
                      ) : (
                        <motion.span
                          key="etoile"
                          initial={{ rotate: -90, scale: 0.3, opacity: 0 }}
                          animate={{ rotate: 0, scale: 1, opacity: 1 }}
                          transition={{ type: "spring", stiffness: 420, damping: 20 }}
                        >
                          <Asterisque className={cn("size-[22px]", s.succes ? "text-bleu" : "text-bleu")} />
                        </motion.span>
                      )
                    ) : null}
                  </AnimatePresence>
                  {courant ? <span className="absolute bottom-3 left-1/2 h-[2px] w-6 -translate-x-1/2 animate-pulse bg-bleu" /> : null}
                </div>
              );
            })}
          </motion.div>
          <div className="mt-2 min-h-6 text-[14px]">
            <AnimatePresence>
              {s.erreur ? (
                <motion.p key={s.erreur} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="ed-titre text-[18px] italic text-rouge-texte">
                  {s.erreur}
                </motion.p>
              ) : null}
            </AnimatePresence>
          </div>

          {/* Clavier */}
          <div className="mt-3 grid grid-cols-3 border-l border-t border-texte">
            {TOUCHES.map((t, i) => (
              <motion.button
                key={t}
                type="button"
                initial={{ y: 8 }}
                animate={{ y: 0 }}
                transition={{ duration: 0.5, delay: 0.45 + i * 0.03, ease: EASE_EDITION }}
                whileTap={{ scale: 0.94 }}
                onClick={() => s.appuyer(t)}
                disabled={s.verif || (t === "ok" && s.code.length < 4)}
                aria-label={t === "ok" ? "Valider" : t === "effacer" ? "Effacer" : t}
                className={cn(
                  "grid h-[60px] place-items-center border-b border-r border-texte transition-colors duration-150 active:bg-texte active:text-fond disabled:opacity-30 lg:h-[68px]",
                  t === "ok" ? "text-bleu-clair" : "",
                )}
              >
                {t === "ok" ? (
                  <ArrowRight className="size-6" />
                ) : t === "effacer" ? (
                  <Delete className="size-[22px] text-doux" />
                ) : (
                  <span className="ed-titre text-[34px] leading-none">{t}</span>
                )}
              </motion.button>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between">
            {s.oublier ? (
              <button type="button" onClick={s.oublier} className="ed-titre text-[17px] italic text-doux underline decoration-ligne-2 underline-offset-4 hover:text-texte">
                Code oublié ?
              </button>
            ) : (
              <span />
            )}
            <span className="ed-mono text-[9px] text-pale">Démo · données fictives</span>
          </div>
        </div>
      </section>
    </motion.div>
  );
}
