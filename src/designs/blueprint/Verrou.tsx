// Blueprint : l'écran de code est une planche de dessin. Les chiffres tapés se hachurent comme une coupe,
// et un code juste reçoit le tampon « Bon pour accord ».

import { useEffect } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { Delete, CornerDownLeft } from "lucide-react";
import { TOUCHES, useSaisieCode } from "../commun";
import { Silhouette } from "@/components/vehicule/Silhouette";
import { cn } from "@/lib/utils";
import { Cote, EASE_BP, Tampon, dateCartouche } from "./elements";

function Cadre() {
  // Cadre de planche avec repères de zones (A, B, C… / 1, 2, 3…)
  return (
    <div aria-hidden className="pointer-events-none absolute inset-2.5 border border-[#cfe6ff]/45 sm:inset-4">
      <div className="absolute inset-[7px] border border-[#cfe6ff]/25" />
      {["A", "B", "C", "D"].map((l, i) => (
        <span key={l} className="bp-mono absolute top-[-1px] text-[8px] text-pale" style={{ left: `${12.5 + i * 25}%` }}>
          {l}
        </span>
      ))}
      {["1", "2", "3", "4"].map((l, i) => (
        <span key={l} className="bp-mono absolute left-[1px] text-[8px] text-pale" style={{ top: `${12.5 + i * 25}%` }}>
          {l}
        </span>
      ))}
    </div>
  );
}

export function Verrou() {
  const s = useSaisieCode();
  const secousse = useAnimationControls();

  useEffect(() => {
    if (s.secousse > 0) void secousse.start({ x: [0, -12, 10, -6, 4, 0], transition: { duration: 0.45 } });
  }, [s.secousse, secousse]);

  const enErreur = Boolean(s.erreur) && s.code.length === 0;

  return (
    <div className="haut-sur bas-sur relative flex min-h-dvh flex-col overflow-hidden">
      <Cadre />
      {/* Grand dessin en fond, sur ordinateur */}
      <motion.div
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.22 }}
        transition={{ duration: 1.4, delay: 0.3 }}
        className="pointer-events-none absolute bottom-[8%] left-1/2 hidden w-[1100px] -translate-x-1/2 lg:block"
      >
        <Silhouette carrosserie="berline" couleur="#7fd8ff" ombre={false} className="w-full" />
      </motion.div>

      <motion.div
        animate={s.succes ? { opacity: [1, 1, 0] } : { opacity: 1 }}
        transition={s.succes ? { duration: 0.75, times: [0, 0.7, 1] } : { duration: 0 }}
        className="relative mx-auto flex w-full max-w-[400px] flex-1 flex-col px-7 pb-6 pt-8 sm:px-6"
      >
        <div className="flex items-center gap-3">
          <Tampon anime className="size-12" />
          <div className="leading-none">
            <div className="bp-titre text-[19px] tracking-[0.09em]">Garage Marlot</div>
            <div className="bp-mono mt-1.5 text-[9px] text-doux">Bureau d'études · accès atelier</div>
          </div>
        </div>

        <div className="mt-9">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={s.succes ? "ok" : s.etape}
              initial={{ opacity: 0, clipPath: "inset(0 100% 0 0)" }}
              animate={{ opacity: 1, clipPath: "inset(0 0% 0 0)" }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: EASE_BP }}
            >
              <h1 className="bp-titre text-[30px] leading-none">{s.succes ? "Accès validé" : s.titre}</h1>
              <p className="mt-2 text-[13.5px] text-doux">{s.succes ? "Ouverture de la planche 01…" : s.aide}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <Cote libelle={`${s.longueur} chiffres`} className="mt-6" />
        <motion.div animate={secousse} className="relative mt-2 grid gap-2" style={{ gridTemplateColumns: `repeat(${s.longueur}, minmax(0, 1fr))` }}>
          {Array.from({ length: s.longueur }).map((_, i) => {
            const rempli = i < s.code.length || s.succes;
            const courant = i === s.code.length && !s.succes;
            return (
              <div
                key={i}
                className={cn(
                  "relative h-[62px] border transition-colors duration-200",
                  s.succes ? "border-vert" : enErreur ? "border-rouge" : courant ? "border-dashed border-[#7fd8ff]" : "border-[#cfe6ff]/60",
                )}
              >
                <AnimatePresence>
                  {rempli ? (
                    <motion.span
                      className={cn("bp-hachures absolute inset-[3px]", s.succes && "opacity-90")}
                      style={s.succes ? { background: "repeating-linear-gradient(-45deg, rgb(87 227 162 / 0.7) 0 1.2px, transparent 1.2px 6px)" } : undefined}
                      initial={{ clipPath: "inset(0 100% 0 0)" }}
                      animate={{ clipPath: "inset(0 0% 0 0)" }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25, ease: EASE_BP }}
                    />
                  ) : null}
                </AnimatePresence>
                <span className="bp-mono absolute bottom-0.5 right-1 text-[8px] text-pale">{i + 1}</span>
              </div>
            );
          })}
          <AnimatePresence>
            {s.succes ? (
              <motion.div
                className="pointer-events-none absolute -right-3 -top-7 rotate-[-9deg] border-[3px] border-bleu px-3 py-1.5 text-bleu"
                initial={{ scale: 2.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 520, damping: 22 }}
              >
                <div className="bp-titre text-[17px] leading-none tracking-[0.12em]">Bon pour accord</div>
                <div className="bp-mono mt-1 text-center text-[8.5px]">{dateCartouche()}</div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </motion.div>
        <div className="mt-2 h-5">
          {s.erreur ? <p className="bp-mono text-[10.5px] text-rouge-texte">Hors tolérance · {s.erreur}</p> : null}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {TOUCHES.map((t, i) => (
            <motion.button
              key={t}
              type="button"
              initial={{ y: 10 }}
              animate={{ y: 0 }}
              transition={{ delay: 0.3 + i * 0.03, duration: 0.5, ease: EASE_BP }}
              whileTap={{ scale: 0.95 }}
              onClick={() => s.appuyer(t)}
              disabled={s.verif || (t === "ok" && s.code.length < 4)}
              aria-label={t === "ok" ? "Valider" : t === "effacer" ? "Effacer" : t}
              className={cn(
                "group relative grid h-[58px] place-items-center border transition-colors duration-100 disabled:opacity-30",
                t === "ok" ? "border-bleu bg-bleu text-white" : "border-[#cfe6ff]/50 bg-[#0b2b5c]/80 text-texte active:bg-[#cfe6ff]/15",
              )}
            >
              <span className="bp-mono absolute left-1 top-0.5 text-[8px] text-pale group-disabled:opacity-0">K{i + 1}</span>
              {t === "ok" ? (
                <CornerDownLeft className="size-5" />
              ) : t === "effacer" ? (
                <Delete className="size-5 text-doux" />
              ) : (
                <span className="text-[25px] font-medium" style={{ fontFamily: "IBM Plex Mono, monospace" }}>
                  {t}
                </span>
              )}
            </motion.button>
          ))}
        </div>

        <div className="mt-auto pt-6">
          <div className="grid grid-cols-[1.4fr_1fr_1fr] border border-[#cfe6ff]/45">
            <div className="border-r border-[#cfe6ff]/45 px-2.5 py-1.5">
              <div className="bp-mono text-[8px] text-pale">Planche</div>
              <div className="bp-mono mt-0.5 text-[10.5px]">00 · Accès</div>
            </div>
            <div className="border-r border-[#cfe6ff]/45 px-2.5 py-1.5">
              <div className="bp-mono text-[8px] text-pale">Échelle</div>
              <div className="bp-mono mt-0.5 text-[10.5px]">1:1</div>
            </div>
            <div className="px-2.5 py-1.5">
              <div className="bp-mono text-[8px] text-pale">Date</div>
              <div className="bp-mono mt-0.5 text-[10.5px]">{dateCartouche()}</div>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between">
            {s.oublier ? (
              <button type="button" onClick={s.oublier} className="bp-mono text-[10px] text-doux underline decoration-dashed underline-offset-4">
                Code oublié ?
              </button>
            ) : (
              <span />
            )}
            <span className="bp-mono text-[9px] text-pale">Démo · données fictives</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
