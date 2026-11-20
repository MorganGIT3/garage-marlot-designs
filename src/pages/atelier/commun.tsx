import { forwardRef, type HTMLAttributes } from "react";
import { Clock3, MessageSquareWarning } from "lucide-react";
import type { CarteAtelier, Client, Etape, Vehicule } from "@shared/types.ts";
import { Plaque } from "@/components/vehicule/Plaque";
import { Silhouette } from "@/components/vehicule/Silhouette";
import { euro, heureParlee, joursEntre } from "@/lib/format";
import { cn } from "@/lib/utils";

export const COULEURS: Record<Etape, { hex: string; texte: string }> = {
  arrivee: { hex: "#94a3b8", texte: "text-doux" },
  diagnostic: { hex: "#a78bfa", texte: "text-violet" },
  attente_piece: { hex: "#f59e0b", texte: "text-ambre-texte" },
  reparation: { hex: "#3b82f6", texte: "text-bleu-clair" },
  prete: { hex: "#22c55e", texte: "text-vert-texte" },
  rendue: { hex: "#6b7280", texte: "text-doux" },
};

function quandCourt(iso: string): string {
  const j = joursEntre(new Date(), iso);
  const h = heureParlee(iso);
  if (j === 0) return h;
  if (j === 1) return `demain ${h}`;
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "short" }).format(new Date(iso)) + ` ${h}`;
}

type Props = HTMLAttributes<HTMLDivElement> & {
  carte: CarteAtelier;
  vehicule: Vehicule | null;
  client: Client | null;
  aTraiter?: number;
  enMain?: boolean;
  fantome?: boolean;
};

export const CarteVoiture = forwardRef<HTMLDivElement, Props>(function CarteVoiture(
  { carte, vehicule, client, aTraiter = 0, enMain, fantome, className, ...props },
  ref,
) {
  const couleur = COULEURS[carte.etape].hex;
  return (
    <div
      ref={ref}
      {...props}
      className={cn(
        "relative select-none rounded-2xl border border-ligne bg-carte-2 p-3 transition-[opacity,box-shadow,border-color] duration-200 [-webkit-touch-callout:none]",
        enMain && "rotate-[1.6deg] scale-[1.04] border-ligne-2 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.45),0_0_0_1px_var(--ombre-accent)]",
        fantome && "opacity-30",
        className,
      )}
    >
      <span className="absolute inset-y-3 left-0 w-[3px] rounded-r-full" style={{ background: couleur }} />
      <div className="flex items-center gap-2.5">
        <div className="grid h-11 w-[78px] shrink-0 place-items-center rounded-xl bg-gradient-to-b from-carte-3 to-carte-2">
          {vehicule ? <Silhouette carrosserie={vehicule.carrosserie} couleur={vehicule.couleur_hex} className="w-[72px]" /> : null}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14.5px] font-bold">{vehicule ? `${vehicule.marque} ${vehicule.modele}` : "Véhicule"}</div>
          <div className="flex items-center gap-1.5 truncate text-[11.5px] text-doux">
            <span className="size-2 shrink-0 rounded-full ring-1 ring-texte/20" style={{ background: vehicule?.couleur_hex }} />
            <span className="truncate">{vehicule?.couleur}</span>
          </div>
        </div>
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        {vehicule ? <Plaque numero={vehicule.immatriculation} departement={vehicule.departement} taille="sm" /> : null}
        {carte.montant_estime_ttc ? <span className="text-[12.5px] font-semibold text-doux tabular">{euro(carte.montant_estime_ttc)}</span> : null}
      </div>
      <p className="mt-2 line-clamp-2 text-[12.5px] leading-snug text-texte/80">{carte.travaux}</p>
      <div className="mt-2.5 flex items-center justify-between gap-2 text-[11.5px] text-doux">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="grid size-5 shrink-0 place-items-center rounded-full bg-carte-3 text-[10px] font-bold text-texte">{carte.mecanicien.slice(0, 1)}</span>
          <span className="truncate">
            {carte.mecanicien}
            {client ? ` · ${client.prenom} ${client.nom.slice(0, 1)}.` : ""}
          </span>
        </span>
        {carte.heure_promise && carte.etape !== "rendue" ? (
          <span className="flex shrink-0 items-center gap-1 font-semibold text-texte/85">
            <Clock3 className="size-3.5" />
            {quandCourt(carte.heure_promise)}
          </span>
        ) : null}
      </div>
      {aTraiter > 0 ? (
        <span className="absolute -right-1.5 -top-1.5 flex items-center gap-1 rounded-full bg-ambre px-1.5 py-0.5 text-[10.5px] font-bold text-sur-ambre shadow-lg">
          <MessageSquareWarning className="size-3" /> {aTraiter}
        </span>
      ) : null}
    </div>
  );
});
