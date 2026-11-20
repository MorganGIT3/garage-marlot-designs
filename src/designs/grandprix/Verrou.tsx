// Grand Prix : le code d'accès, ce sont les feux de départ. Chaque chiffre allume une colonne,
// et quand le code est bon… les feux s'éteignent : c'est parti.

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { ArrowRight, Delete } from "lucide-react";
import { TOUCHES, numeroSemaine, useSaisieCode } from "../commun";
import { cn } from "@/lib/utils";
import { Bandes, EASE_GP } from "./elements";

type EtatFeu = "eteint" | "rouge" | "jaune";

function Lampe({ etat, delai = 0 }: { etat: EtatFeu; delai?: number }) {
  const couleurs: Record<EtatFeu, string> = {
    eteint: "radial-gradient(circle at 35% 30%, #2a2f2c 0%, #121514 60%, #0b0d0c 100%)",
    rouge: "radial-gradient(circle at 35% 30%, #ffb3a6 0%, #ff3b1f 38%, #a3140a 100%)",
    jaune: "radial-gradient(circle at 35% 30%, #fff3b0 0%, #ffd100 40%, #a37c00 100%)",
  };
  const halo: Record<EtatFeu, string> = {
    eteint: "0 0 0 rgba(0,0,0,0)",
    rouge: "0 0 22px 4px rgba(255,59,31,0.65)",
    jaune: "0 0 22px 4px rgba(255,209,0,0.6)",
  };
  return (
    <motion.span
      className="block size-[34px] rounded-full border border-black/60 sm:size-[40px]"
      animate={{ background: couleurs[etat], boxShadow: halo[etat] }}
      transition={{ duration: etat === "eteint" ? 0.12 : 0.08, delay: delai }}
    />
  );
}

function Portique({ allumes, longueur, eteindre, alerte }: { allumes: number; longueur: number; eteindre: boolean; alerte: boolean }) {
  return (
    <div className="relative mx-auto w-fit">
      {/* Poutre */}
      <div className="absolute inset-x-[-14px] top-[18px] h-3 rounded-sm bg-[#1b1f1d] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]" />
      <div className="relative flex gap-2.5 sm:gap-3.5">
        {Array.from({ length: longueur }).map((_, i) => {
          const etat: EtatFeu = alerte ? "jaune" : eteindre ? "eteint" : i < allumes ? "rouge" : "eteint";
          return (
            <motion.div
              key={i}
              initial={{ y: -30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 + i * 0.07, ease: EASE_GP, duration: 0.6 }}
              className="flex flex-col items-center gap-2 rounded-[10px] border border-black/70 bg-[#0d0f0e] px-2 py-2.5 shadow-[0_14px_30px_-12px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.05)]"
            >
              <Lampe etat="eteint" />
              <Lampe etat={etat} delai={eteindre ? i * 0.05 : 0} />
              <Lampe etat={etat} delai={eteindre ? i * 0.05 : 0} />
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export function Verrou() {
  const s = useSaisieCode();
  const secousse = useAnimationControls();
  const [alerte, setAlerte] = useState(false);

  useEffect(() => {
    if (s.secousse === 0) return;
    void secousse.start({ x: [0, -18, 15, -10, 7, -3, 0], transition: { duration: 0.5 } });
    setAlerte(true);
    const t = setTimeout(() => setAlerte(false), 900);
    return () => clearTimeout(t);
  }, [s.secousse, secousse]);

  return (
    <div className="haut-sur bas-sur relative flex min-h-dvh flex-col overflow-hidden">
      {/* Décor : lueur du portique, bandes de livrée, nom géant en filigrane */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute inset-x-0 top-0 h-[55%] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(255,59,31,0.16),transparent_70%)]" />
        <div className="absolute -left-10 bottom-[-10%] top-[-10%] flex gap-3 opacity-[0.9]">
          {[22, 22, 8].map((l, i) => (
            <motion.span
              key={i}
              className="block h-full origin-bottom"
              style={{ width: l, background: i === 2 ? "#f3ede0" : "#ffd100", transform: "skewX(-16deg)", opacity: i === 2 ? 0.5 : 0.85 }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.9, delay: 0.1 + i * 0.08, ease: EASE_GP }}
            />
          ))}
        </div>
        <div className="gp-titre gp-contour absolute -right-8 bottom-24 select-none text-[190px] leading-none sm:text-[300px]">Marlot</div>
      </div>
      <div className="gp-damier-defile relative h-2 w-full opacity-90" />

      <motion.div
        animate={s.succes ? { scale: [1, 1, 1.12], opacity: [1, 1, 0], filter: ["blur(0px)", "blur(0px)", "blur(8px)"] } : { scale: 1, opacity: 1 }}
        transition={s.succes ? { duration: 0.75, times: [0, 0.55, 1], ease: "easeIn" } : { duration: 0 }}
        className="relative mx-auto flex w-full max-w-[400px] flex-1 flex-col px-6 pb-4 pt-5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Bandes anime className="h-6 w-auto" />
            <div className="leading-none">
              <div className="gp-titre text-[22px]">Garage Marlot</div>
              <div className="gp-etiquette mt-1 text-[10px] text-doux">Réparé juste · payé juste</div>
            </div>
          </div>
          <div className="gp-etiquette text-right text-[10.5px] leading-tight text-doux">
            Manche
            <div className="gp-titre text-[22px] text-texte">{numeroSemaine()}</div>
          </div>
        </div>

        <div className="mt-9">
          <motion.div animate={secousse}>
            <Portique allumes={s.code.length} longueur={s.longueur} eteindre={s.succes} alerte={alerte} />
          </motion.div>
        </div>

        <div className="mt-7 text-center">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={s.succes ? "go" : s.etape}
              initial={{ opacity: 0, x: 30, skewX: -10 }}
              animate={{ opacity: 1, x: 0, skewX: 0 }}
              exit={{ opacity: 0, x: -30, skewX: 10 }}
              transition={{ duration: 0.25, ease: EASE_GP }}
            >
              <h1 className={cn("gp-titre text-[38px] leading-none", s.succes && "text-vert")}>{s.succes ? "C'est parti !" : s.titre}</h1>
              <p className="mt-2 text-[14px] text-doux">{s.succes ? "Bonne course au garage." : s.aide}</p>
            </motion.div>
          </AnimatePresence>
          <div className="mt-2 h-5">
            {s.erreur ? <p className="gp-titre text-[15px] text-ambre-texte">Drapeau jaune · {s.erreur}</p> : null}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {TOUCHES.map((t, i) => (
            <motion.button
              key={t}
              type="button"
              initial={{ y: 14, scale: 0.9 }}
              animate={{ y: 0, scale: 1 }}
              transition={{ delay: 0.35 + i * 0.025, ease: EASE_GP }}
              whileTap={{ scale: 0.93 }}
              onClick={() => s.appuyer(t)}
              disabled={s.verif || (t === "ok" && s.code.length < 4)}
              aria-label={t === "ok" ? "Valider" : t === "effacer" ? "Effacer" : t}
              className={cn(
                "gp-biais grid h-[60px] place-items-center transition-colors duration-100 disabled:opacity-30",
                t === "ok" ? "bg-bleu text-sur-accent" : t === "effacer" ? "bg-transparent text-doux" : "bg-carte-3 text-texte active:bg-bleu active:text-sur-accent",
              )}
            >
              {t === "ok" ? <ArrowRight className="size-6" /> : t === "effacer" ? <Delete className="size-6" /> : <span className="gp-titre text-[32px] leading-none">{t}</span>}
            </motion.button>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between pt-5">
          {s.oublier ? (
            <button type="button" onClick={s.oublier} className="gp-etiquette text-[12px] text-doux underline decoration-ligne-2 underline-offset-4">
              Code oublié ?
            </button>
          ) : (
            <span />
          )}
          <span className="gp-etiquette text-[10.5px] text-pale">Démo · données fictives</span>
        </div>
      </motion.div>
    </div>
  );
}
