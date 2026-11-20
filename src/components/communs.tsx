// Petits composants partagés : bouton micro, icône de site, photo d'offre.

import { useState } from "react";
import { motion } from "framer-motion";
import { ImageOff, Mic, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { modeDemo } from "@/lib/api";

export function BoutonMicro({
  ecoute,
  surClic,
  taille = "md",
  disabled,
  className,
}: {
  ecoute: boolean;
  surClic: () => void;
  taille?: "md" | "xl";
  disabled?: boolean;
  className?: string;
}) {
  const grand = taille === "xl";
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.92 }}
      onClick={surClic}
      disabled={disabled}
      aria-label={ecoute ? "Arrêter la dictée" : "Dicter"}
      className={cn(
        "relative grid shrink-0 place-items-center rounded-full transition-colors disabled:opacity-40",
        grand ? "size-[112px]" : "size-12",
        ecoute ? "micro-actif bg-rouge text-white shadow-[0_0_40px_rgba(239,68,68,0.55)]" : "micro bg-bleu text-sur-accent lueur",
        className,
      )}
    >
      {ecoute ? (
        <>
          <span className="onde absolute inset-0 rounded-full bg-rouge/50" />
          <span className="onde absolute inset-0 rounded-full bg-rouge/40 [animation-delay:0.6s]" />
          <span className="onde absolute inset-0 rounded-full bg-rouge/30 [animation-delay:1.2s]" />
        </>
      ) : null}
      <span className="relative">
        {ecoute ? <Square className={cn("fill-current", grand ? "size-9" : "size-4")} /> : <Mic className={grand ? "size-11" : "size-5"} />}
      </span>
    </motion.button>
  );
}

const PALETTE = ["#3b82f6", "#22c55e", "#f59e0b", "#a78bfa", "#ef4444", "#14b8a6", "#ec4899", "#eab308"];

export function IconeSite({ site, className }: { site: string; className?: string }) {
  const [echec, setEchec] = useState(modeDemo);
  const lettre = site.replace(/^www\./, "")[0]?.toUpperCase() ?? "?";
  const couleur = PALETTE[[...site].reduce((s, c) => s + c.charCodeAt(0), 0) % PALETTE.length];
  return (
    <span className={cn("grid size-8 shrink-0 place-items-center overflow-hidden rounded-lg bg-texte/[0.06] ring-1 ring-texte/10", className)}>
      {echec ? (
        <span className="text-[13px] font-extrabold" style={{ color: couleur }}>
          {lettre}
        </span>
      ) : (
        <img
          src={`https://icons.duckduckgo.com/ip3/${encodeURIComponent(site)}.ico`}
          alt=""
          className="size-[18px]"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setEchec(true)}
        />
      )}
    </span>
  );
}

export function PhotoOffre({ src, className }: { src: string | null; className?: string }) {
  const [echec, setEchec] = useState(false);
  return (
    <div className={cn("relative grid shrink-0 place-items-center overflow-hidden rounded-xl bg-carte-3 ring-1 ring-texte/5", className)}>
      {src && !echec ? (
        <img src={src} alt="" className="size-full object-cover" loading="lazy" referrerPolicy="no-referrer" onError={() => setEchec(true)} />
      ) : (
        <ImageOff className="size-6 text-pale" />
      )}
    </div>
  );
}
