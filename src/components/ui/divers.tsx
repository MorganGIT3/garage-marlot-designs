import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Switch } from "radix-ui";
import { cn } from "@/lib/utils";

type Ton = "neutre" | "bleu" | "vert" | "ambre" | "rouge" | "violet";

const tons: Record<Ton, string> = {
  neutre: "bg-carte-3 text-doux border-ligne-2",
  bleu: "bg-bleu/12 text-bleu-clair border-bleu/30",
  vert: "bg-vert/12 text-vert-texte border-vert/30",
  ambre: "bg-ambre/12 text-ambre-texte border-ambre/30",
  rouge: "bg-rouge/12 text-rouge-texte border-rouge/30",
  violet: "bg-violet/12 text-violet border-violet/30",
};

export function Pastille({ ton = "neutre", children, className, point }: { ton?: Ton; children: ReactNode; className?: string; point?: boolean }) {
  return (
    <span
      className={cn(
        "pastille inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        `pastille-${ton}`,
        tons[ton],
        className,
      )}
    >
      {point ? <span className="pastille-point size-1.5 rounded-full bg-current" /> : null}
      {children}
    </span>
  );
}

export function Interrupteur({
  coche,
  surChange,
  label,
  disabled,
}: {
  coche: boolean;
  surChange: (v: boolean) => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <Switch.Root
      checked={coche}
      onCheckedChange={surChange}
      disabled={disabled}
      aria-label={label}
      className="interrupteur relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border border-ligne-2 bg-carte-3 transition-colors duration-200 data-[state=checked]:border-bleu data-[state=checked]:bg-bleu disabled:opacity-50"
    >
      <Switch.Thumb className="interrupteur-bouton block size-5 translate-x-1 rounded-full bg-white shadow-md transition-transform duration-200 data-[state=checked]:translate-x-6" />
    </Switch.Root>
  );
}

export function Segmente<T extends string>({
  options,
  valeur,
  surChange,
  id,
  className,
}: {
  options: { valeur: T; libelle: ReactNode }[];
  valeur: T;
  surChange: (v: T) => void;
  id: string;
  className?: string;
}) {
  return (
    <div className={cn("segmente inline-flex rounded-xl border border-ligne bg-champ p-1", className)}>
      {options.map((o) => (
        <button
          key={o.valeur}
          type="button"
          onClick={() => surChange(o.valeur)}
          className={cn("relative flex-1 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-colors", valeur === o.valeur ? "text-texte" : "text-doux hover:text-texte")}
        >
          {valeur === o.valeur ? (
            <motion.span layoutId={`seg-${id}`} className="segmente-actif absolute inset-0 rounded-lg bg-carte-3 shadow-sm" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
          ) : null}
          <span className="relative z-10 inline-flex items-center gap-1.5">{o.libelle}</span>
        </button>
      ))}
    </div>
  );
}

export function Squelette({ className }: { className?: string }) {
  return <div className={cn("squelette rounded-lg", className)} />;
}

export function Vide({ icone, titre, texte, action }: { icone: ReactNode; titre: string; texte?: string; action?: ReactNode }) {
  return (
    <div className="vide flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 grid size-14 place-items-center rounded-2xl border border-ligne bg-carte-2 text-doux [&_svg]:size-6">{icone}</div>
      <p className="font-semibold">{titre}</p>
      {texte ? <p className="mt-1 max-w-sm text-sm text-doux">{texte}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Tuile({ children, ton = "bleu", className }: { children: ReactNode; ton?: Ton; className?: string }) {
  const fond: Record<Ton, string> = {
    neutre: "bg-carte-3 text-doux",
    bleu: "bg-bleu/15 text-bleu-clair",
    vert: "bg-vert/15 text-vert-texte",
    ambre: "bg-ambre/15 text-ambre-texte",
    rouge: "bg-rouge/15 text-rouge-texte",
    violet: "bg-violet/15 text-violet",
  };
  return <div className={cn("tuile grid size-10 shrink-0 place-items-center rounded-xl [&_svg]:size-5", `tuile-${ton}`, fond[ton], className)}>{children}</div>;
}
