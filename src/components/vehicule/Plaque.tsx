// Plaque d'immatriculation au style français (bandeaux bleus, F à gauche, département à droite).

import { cn } from "@/lib/utils";

const tailles = {
  xs: "text-[11px]",
  sm: "text-[13px]",
  md: "text-[15px]",
  lg: "text-[20px]",
  xl: "text-[28px]",
};

function Etoiles() {
  const points = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return [10 + Math.cos(a) * 6.2, 10 + Math.sin(a) * 6.2];
  });
  return (
    <svg viewBox="0 0 20 20" className="h-[0.62em] w-[0.62em]" aria-hidden>
      {points.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.25" fill="#ffd400" />
      ))}
    </svg>
  );
}

export function Plaque({
  numero,
  departement = "94",
  taille = "md",
  className,
}: {
  numero: string;
  departement?: string;
  taille?: keyof typeof tailles;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-[1.75em] shrink-0 select-none items-stretch overflow-hidden whitespace-nowrap rounded-[0.22em] bg-white align-middle leading-none shadow-[0_0_0_1px_rgba(0,0,0,0.55),0_1px_2px_rgba(0,0,0,0.4)]",
        tailles[taille],
        className,
      )}
      aria-label={`Plaque ${numero}`}
    >
      <span className="flex w-[1.05em] flex-col items-center justify-center gap-[0.08em] bg-[#0b3fa8] text-white">
        <Etoiles />
        <span className="text-[0.48em] font-bold">F</span>
      </span>
      <span className="flex items-center px-[0.42em] font-[750] tracking-[0.045em] text-[#111318] tabular">{numero || "—"}</span>
      <span className="flex w-[1.05em] flex-col items-center justify-center gap-[0.1em] bg-[#0b3fa8] text-white">
        <span className="h-[0.42em] w-[0.5em] rounded-[0.08em] bg-white/85" />
        <span className="text-[0.44em] font-bold tabular">{departement}</span>
      </span>
    </span>
  );
}
