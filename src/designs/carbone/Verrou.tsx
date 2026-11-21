// Carbone : la voiture attend dans le noir du studio. Code juste : les phares s'allument.

import { useEffect } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { TOUCHES, dateDuJour, useSaisieCode } from "../commun";
import { cn } from "@/lib/utils";
import { EASE_CB, Revele, VoitureStudio } from "./elements";

export function Verrou() {
  const s = useSaisieCode();
  const ligne = useAnimationControls();

  useEffect(() => {
    if (s.secousse > 0) void ligne.start({ x: [0, -10, 8, -5, 3, 0], transition: { duration: 0.5 } });
  }, [s.secousse, ligne]);

  return (
    <div className="haut-sur bas-sur relative flex min-h-dvh flex-col overflow-hidden">
      {/* Projecteur du studio */}
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-[-30%] h-[90%] w-[140%] -translate-x-1/2 bg-[radial-gradient(45%_50%_at_50%_50%,rgba(255,244,220,0.07),transparent_70%)]" />

      <motion.div
        animate={s.succes ? { opacity: [1, 1, 0] } : { opacity: 1 }}
        transition={s.succes ? { duration: 0.75, times: [0, 0.75, 1], ease: "easeIn" } : { duration: 0 }}
        className="relative mx-auto flex w-full max-w-[1100px] flex-1 flex-col px-6 pb-5 pt-5 lg:grid lg:grid-cols-[minmax(0,1.2fr)_360px] lg:items-center lg:gap-16 lg:px-12"
      >
        {/* Côté voiture */}
        <div className="flex flex-col">
          <div className="flex items-center justify-between">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.4 }} className="cb-micro flex items-center gap-2 text-[8.5px] text-doux">
              <span className="inline-block size-1 rotate-45 bg-bleu" /> Garage
            </motion.div>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.4, delay: 0.3 }} className="cb-micro text-[8.5px] text-pale">
              {dateDuJour({ day: "numeric", month: "long", year: "numeric" })}
            </motion.div>
          </div>
          <h1 className="mt-2 text-[44px] font-semibold leading-none tracking-[0.3em] sm:text-[64px] lg:text-[84px]">
            <Revele duree={1.4}>Marlot</Revele>
          </h1>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2, delay: 0.6 }} className="cb-micro mt-3 text-[9px] text-doux">
            Réparé juste, payé juste
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 2.2, delay: 0.3, ease: EASE_CB }}
            className="mx-auto mt-3 w-[80%] max-w-[560px] lg:mt-14 lg:w-[86%]"
          >
            <VoitureStudio phares={s.succes} />
          </motion.div>
        </div>

        {/* Côté code */}
        <div className="mt-6 flex flex-col lg:mt-0">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={s.succes ? "ok" : s.etape} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.6, ease: EASE_CB }}>
              <div className="cb-micro text-[9px] text-bleu">{s.succes ? "Bienvenue" : "Accès privé"}</div>
              <div className="cb-titre mt-2 text-[19px] leading-tight sm:text-[22px]">{s.succes ? "Le garage s'allume" : s.titre}</div>
              <p className="mt-1.5 text-[13px] text-doux">{s.succes ? "Bonne journée." : s.aide}</p>
            </motion.div>
          </AnimatePresence>

          <motion.div animate={ligne} className="mt-6 flex gap-4">
            {Array.from({ length: s.longueur }).map((_, i) => {
              const rempli = i < s.code.length || s.succes;
              return (
                <div key={i} className="relative h-8 flex-1">
                  <motion.span
                    className="absolute left-1/2 top-1 size-[7px] -translate-x-1/2 rotate-45 bg-bleu"
                    initial={false}
                    animate={{ opacity: rempli ? 1 : 0, y: rempli ? 0 : 8, scale: rempli ? 1 : 0.4 }}
                    transition={{ duration: 0.45, ease: EASE_CB }}
                  />
                  <span className="absolute inset-x-0 bottom-0 h-px bg-ligne-2" />
                  <motion.span
                    className="absolute inset-x-0 bottom-0 h-px origin-left bg-bleu"
                    initial={false}
                    animate={{ scaleX: rempli ? 1 : 0 }}
                    transition={{ duration: 0.6, ease: EASE_CB, delay: s.succes ? i * 0.08 : 0 }}
                  />
                </div>
              );
            })}
          </motion.div>
          <div className="mt-3 h-5">{s.erreur ? <p className="cb-micro text-[9px] text-rouge-texte">{s.erreur}</p> : null}</div>

          <div className="mt-2 grid grid-cols-3">
            {TOUCHES.map((t, i) => (
              <motion.button
                key={t}
                type="button"
                initial={{ y: 12 }}
                animate={{ y: 0 }}
                transition={{ duration: 1, delay: 0.5 + i * 0.04, ease: EASE_CB }}
                onClick={() => s.appuyer(t)}
                disabled={s.verif || (t === "ok" && s.code.length < 4)}
                aria-label={t === "ok" ? "Valider" : t === "effacer" ? "Effacer" : t}
                className="group relative grid h-[54px] place-items-center disabled:opacity-25 lg:h-[62px]"
              >
                <span className="absolute inset-2 scale-75 rounded-full border border-bleu/0 transition-all duration-500 group-active:scale-100 group-active:border-bleu/70 group-active:bg-bleu/10" />
                {t === "ok" ? (
                  <span className="cb-micro relative text-[9.5px] text-bleu-clair">Entrer</span>
                ) : t === "effacer" ? (
                  <span className="cb-micro relative text-[9.5px] text-doux">Effacer</span>
                ) : (
                  <span className={cn("cb-fin relative text-[30px] leading-none text-texte transition-colors group-active:text-bleu-clair")}>{t}</span>
                )}
              </motion.button>
            ))}
          </div>

          <div className="mt-auto flex items-center justify-between gap-4 pt-5 lg:mt-6">
            {s.oublier ? (
              <button type="button" onClick={s.oublier} className="cb-micro text-[8.5px] text-doux transition-colors hover:text-texte">
                Code oublié
              </button>
            ) : (
              <span />
            )}
            <span className="cb-micro text-[8px] text-pale">Démo · données fictives</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
