// Émail : la pancarte de la porte du garage. « Fermé » tant que le code n'est pas bon,
// puis elle se retourne : « Ouvert ». Les touches sont des boutons émaillés qui s'enfoncent.

import { useEffect } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { Check, Delete } from "lucide-react";
import { TOUCHES, useSaisieCode } from "../commun";
import { cn } from "@/lib/utils";
import { Ecusson, RESSORT_EMAIL } from "./elements";

function FacePancarte({ texte, fond, dos }: { texte: string; fond: string; dos?: boolean }) {
  return (
    <div
      className="absolute inset-0 grid place-items-center rounded-[18px] border-[3px] border-[#1d2943]"
      style={{
        background: fond,
        backfaceVisibility: "hidden",
        WebkitBackfaceVisibility: "hidden",
        transform: dos ? "rotateY(180deg)" : undefined,
        boxShadow: "inset 0 0 0 4px " + fond + ", inset 0 0 0 6.5px #fff6e6, 0 5px 0 #1d2943",
      }}
    >
      <span className="em-vis absolute inset-[9px] rounded-[10px]" />
      <div className="text-center">
        <div className="em-capitales text-[9.5px] text-[#fff6e6]/85">Garage Marlot</div>
        <div className="em-titre text-[52px] leading-[0.95] text-[#fff6e6]" style={{ textShadow: "0 3px 0 #1d2943" }}>
          {texte}
        </div>
      </div>
    </div>
  );
}

function Pancarte({ ouvert, secousse }: { ouvert: boolean; secousse: number }) {
  const balancier = useAnimationControls();
  useEffect(() => {
    void balancier.start({ rotate: [9, -6, 3.5, -1.5, 0.5, 0], transition: { duration: 2.4, ease: "easeOut" } });
  }, [balancier]);
  useEffect(() => {
    if (secousse > 0) void balancier.start({ rotate: [0, -11, 9, -6, 3, -1, 0], transition: { duration: 1.1, ease: "easeOut" } });
  }, [secousse, balancier]);

  return (
    <motion.div animate={balancier} style={{ transformOrigin: "50% -46px" }} className="relative mx-auto mt-[46px] w-[250px]">
      {/* chaînette */}
      <svg aria-hidden viewBox="0 0 250 50" className="absolute -top-[46px] left-0 h-[50px] w-full overflow-visible">
        <path d="M60 46 L125 4 L190 46" fill="none" stroke="#1d2943" strokeWidth="2.5" strokeDasharray="5 3" strokeLinecap="round" />
        <circle cx="125" cy="4" r="5" fill="#e3a72f" stroke="#1d2943" strokeWidth="2.5" />
      </svg>
      <div style={{ perspective: 900 }} className="h-[118px]">
        <motion.div
          className="relative h-full w-full"
          style={{ transformStyle: "preserve-3d" }}
          animate={{ rotateY: ouvert ? 180 : 0 }}
          transition={{ type: "spring", stiffness: 140, damping: 12 }}
        >
          <FacePancarte texte="Fermé" fond="#d64933" />
          <FacePancarte texte="Ouvert" fond="#2f7a5a" dos />
        </motion.div>
      </div>
    </motion.div>
  );
}

export function Verrou() {
  const s = useSaisieCode();
  const ligne = useAnimationControls();

  useEffect(() => {
    if (s.secousse > 0) void ligne.start({ x: [0, -12, 10, -6, 3, 0], transition: { duration: 0.45 } });
  }, [s.secousse, ligne]);

  return (
    <div className="haut-sur bas-sur relative flex min-h-dvh flex-col overflow-hidden">
      <div aria-hidden className="em-soleil pointer-events-none absolute left-1/2 top-[-260px] size-[760px] -translate-x-1/2" />

      {/* Petites plaques décoratives sur ordinateur */}
      <motion.div
        aria-hidden
        initial={{ rotate: -14, y: -40, opacity: 0 }}
        animate={{ rotate: -6, y: 0, opacity: 1 }}
        transition={{ ...RESSORT_EMAIL, delay: 0.5 }}
        className="em-titre pointer-events-none absolute left-[7%] top-[22%] hidden rounded-full border-[3px] border-[#1d2943] bg-[#e3a72f] px-7 py-4 text-[30px] text-[#1d2943] shadow-[0_5px_0_#1d2943] lg:block"
      >
        Vidange
        <div className="em-capitales text-center text-[10px]">toutes marques</div>
      </motion.div>
      <motion.div
        aria-hidden
        initial={{ rotate: 12, y: -40, opacity: 0 }}
        animate={{ rotate: 4, y: 0, opacity: 1 }}
        transition={{ ...RESSORT_EMAIL, delay: 0.65 }}
        className="pointer-events-none absolute right-[7%] top-[30%] hidden rounded-[14px] border-[3px] border-[#1d2943] bg-[#1f5e5b] px-6 py-4 text-[#fff6e6] shadow-[0_5px_0_#1d2943] lg:block"
      >
        <div className="em-capitales text-[10px]">Ici</div>
        <div className="em-titre text-[26px] leading-tight">Pièces d'occasion</div>
        <div className="em-script text-[17px] text-[#e3a72f]">prix justes</div>
      </motion.div>

      <motion.div
        animate={s.succes ? { opacity: [1, 1, 0], y: [0, 0, -16] } : { opacity: 1 }}
        transition={s.succes ? { duration: 0.75, times: [0, 0.72, 1] } : { duration: 0 }}
        className="relative mx-auto flex w-full max-w-[380px] flex-1 flex-col px-6 pb-5 pt-4"
      >
        <div className="flex items-center justify-center gap-2.5">
          <Ecusson className="size-9" />
          <span className="em-titre text-[20px]">Garage Marlot</span>
        </div>

        <Pancarte ouvert={s.succes} secousse={s.secousse} />

        <div className="mt-7 text-center">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={s.succes ? "ok" : s.etape} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
              <h1 className="em-titre text-[30px] leading-tight">{s.succes ? "Entrez, c'est ouvert !" : s.titre}</h1>
              <p className="mt-1 text-[14px] text-doux">{s.succes ? "Bonne journée au garage." : s.aide}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Hublots du code */}
        <motion.div animate={ligne} className="mt-5 flex justify-center gap-4">
          {Array.from({ length: s.longueur }).map((_, i) => {
            const rempli = i < s.code.length || s.succes;
            return (
              <span key={i} className="relative grid size-[22px] place-items-center rounded-full border-[2.5px] border-[#1d2943] bg-[#fffbf3]">
                <motion.span
                  className="absolute inset-[2.5px] rounded-full"
                  style={{ background: s.succes ? "#2f7a5a" : "#d64933" }}
                  initial={false}
                  animate={{ scale: rempli ? 1 : 0 }}
                  transition={{ type: "spring", stiffness: 600, damping: 18 }}
                />
              </span>
            );
          })}
        </motion.div>
        <div className="mt-2 h-5 text-center">{s.erreur ? <p className="em-script text-[16px] text-rouge-texte">{s.erreur}</p> : null}</div>

        <div className="mx-auto mt-3 grid w-full max-w-[300px] grid-cols-3 gap-x-5 gap-y-3.5">
          {TOUCHES.map((t, i) => (
            <motion.button
              key={t}
              type="button"
              initial={{ scale: 0.6, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ ...RESSORT_EMAIL, delay: 0.25 + i * 0.03 }}
              onClick={() => s.appuyer(t)}
              disabled={s.verif || (t === "ok" && s.code.length < 4)}
              aria-label={t === "ok" ? "Valider" : t === "effacer" ? "Effacer" : t}
              className={cn(
                "mx-auto grid size-[66px] place-items-center rounded-full border-[2.5px] border-[#1d2943] shadow-[0_4px_0_#1d2943,inset_0_2px_0_rgba(255,255,255,0.6)] transition-[transform,box-shadow] duration-75 active:translate-y-[3px] active:shadow-[0_1px_0_#1d2943] disabled:opacity-35",
                t === "ok" ? "bg-[#2f7a5a] text-[#fff6e6]" : t === "effacer" ? "bg-[#ede1cb] text-[#1d2943]" : "bg-[#fffbf3] text-[#1d2943]",
              )}
            >
              {t === "ok" ? <Check className="size-6" /> : t === "effacer" ? <Delete className="size-6" /> : <span className="em-titre text-[28px] leading-none">{t}</span>}
            </motion.button>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between pt-5">
          {s.oublier ? (
            <button type="button" onClick={s.oublier} className="em-script text-[16px] text-doux underline decoration-[#c6b393] underline-offset-4">
              Code oublié ?
            </button>
          ) : (
            <span />
          )}
          <span className="em-capitales text-[9px] text-pale">Démo · données fictives</span>
        </div>
      </motion.div>
    </div>
  );
}
