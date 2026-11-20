import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate, motion, useReducedMotion, type Variants } from "framer-motion";
import { cn } from "@/lib/utils";
import { euro } from "@/lib/format";

/** Chiffre qui monte jusqu'à sa valeur (et repart de la valeur précédente quand elle change). */
export function Compteur({
  valeur,
  format = euro,
  duree = 0.9,
  className,
  delai = 0,
}: {
  valeur: number;
  format?: (n: number) => string;
  duree?: number;
  className?: string;
  delai?: number;
}) {
  const reduit = useReducedMotion();
  const precedent = useRef(0);
  const [texte, setTexte] = useState(() => format(reduit ? valeur : 0));
  useEffect(() => {
    if (reduit) {
      setTexte(format(valeur));
      precedent.current = valeur;
      return;
    }
    const ctrl = animate(precedent.current, valeur, {
      duration: duree,
      delay: delai,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setTexte(format(v)),
    });
    precedent.current = valeur;
    return () => ctrl.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valeur, reduit]);
  return <span className={cn("tabular", className)}>{texte}</span>;
}

export const varCascade: Variants = {
  cache: {},
  visible: { transition: { staggerChildren: 0.055, delayChildren: 0.03 } },
};

export const varElement: Variants = {
  cache: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 380, damping: 32 } },
};

export function Cascade({ children, className, delai = 0 }: { children: ReactNode; className?: string; delai?: number }) {
  return (
    <motion.div
      className={className}
      initial="cache"
      animate="visible"
      variants={{ cache: {}, visible: { transition: { staggerChildren: 0.055, delayChildren: delai } } }}
    >
      {children}
    </motion.div>
  );
}

export function Element({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={varElement}>
      {children}
    </motion.div>
  );
}

/** Coche animée (cercle puis trait). */
export function Coche({ taille = 22, className, couleur = "var(--color-vert)" }: { taille?: number; className?: string; couleur?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={taille} height={taille} className={className} aria-hidden>
      <motion.circle
        cx="12"
        cy="12"
        r="10.5"
        style={{ fill: couleur, originX: "50%", originY: "50%" }}
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 22 }}
      />
      <motion.path
        d="M7.2 12.4l3.1 3.1 6.5-6.6"
        fill="none"
        style={{ stroke: "var(--color-sur-vert)" }}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.32, delay: 0.12, ease: "easeOut" }}
      />
    </svg>
  );
}

/** Trois points qui respirent (« l'IA réfléchit »). */
export function Points({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1", className)} aria-hidden>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="size-1.5 rounded-full bg-current"
          animate={{ opacity: [0.25, 1, 0.25], y: [0, -2, 0] }}
          transition={{ duration: 1, repeat: Infinity, delay: i * 0.16, ease: "easeInOut" }}
        />
      ))}
    </span>
  );
}
