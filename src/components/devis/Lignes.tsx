// Lignes de devis / facture qui arrivent une par une, et totaux qui montent.

import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CircleAlert, Clock3, Package, Recycle, Trash2, Wrench } from "lucide-react";
import type { Ligne } from "@shared/types.ts";
import { Compteur } from "@/components/anim/anim";
import { euro, heures } from "@/lib/format";
import { totaux } from "@/lib/totaux";
import { cn } from "@/lib/utils";

export function LigneDevis({
  ligne,
  action,
  surSupprimer,
  surPrix,
}: {
  ligne: Ligne;
  action?: ReactNode;
  surSupprimer?: () => void;
  surPrix?: (prix: number | null) => void;
}) {
  const aChiffrer = ligne.prix_unitaire_ht === null;
  const Icone = ligne.type === "mo" ? Clock3 : ligne.type === "forfait" ? Wrench : ligne.occasion ? Recycle : Package;
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -14, height: 0 }}
      animate={{ opacity: 1, x: 0, height: "auto" }}
      exit={{ opacity: 0, x: 14, height: 0 }}
      transition={{ type: "spring", stiffness: 380, damping: 32 }}
      className="overflow-hidden"
    >
      <div className="flex items-start gap-3 py-2.5">
        <div className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg", ligne.type === "mo" ? "bg-violet/12 text-violet" : "bg-bleu/12 text-bleu-clair")}>
          <Icone className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[14px] font-medium leading-snug">{ligne.libelle}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-doux">
            <span>{ligne.type === "mo" ? heures(ligne.quantite) : `${String(ligne.quantite).replace(".", ",")} × ${aChiffrer ? "?" : euro(ligne.prix_unitaire_ht!)}`}</span>
            {ligne.source ? <span className="text-pale">· {ligne.source}</span> : null}
          </div>
          {action ? <div className="mt-1.5">{action}</div> : null}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {aChiffrer ? (
            surPrix ? (
              <input
                type="number"
                inputMode="decimal"
                placeholder="Prix HT"
                onBlur={(e) => surPrix(e.target.value ? Number(e.target.value.replace(",", ".")) : null)}
                className="h-8 w-24 rounded-lg border border-ambre/40 bg-ambre/[0.06] px-2 text-right text-sm font-semibold text-ambre-texte outline-none placeholder:text-ambre-texte/60"
              />
            ) : (
              <span className="flex items-center gap-1 text-[13px] font-semibold text-ambre-texte">
                <CircleAlert className="size-3.5" /> à chiffrer
              </span>
            )
          ) : (
            <span className="text-[14.5px] font-bold tabular">{euro(ligne.prix_unitaire_ht! * ligne.quantite)}</span>
          )}
          {surSupprimer ? (
            <button type="button" onClick={surSupprimer} className="text-pale transition-colors hover:text-rouge-texte" aria-label="Retirer la ligne">
              <Trash2 className="size-3.5" />
            </button>
          ) : null}
        </div>
      </div>
    </motion.div>
  );
}

export function ListeLignes({ lignes, rendu }: { lignes: Ligne[]; rendu?: (l: Ligne) => ReactNode }) {
  return (
    <div className="divide-y divide-ligne/60">
      <AnimatePresence initial={false}>{lignes.map((l) => (rendu ? <div key={l.id}>{rendu(l)}</div> : <LigneDevis key={l.id} ligne={l} />))}</AnimatePresence>
    </div>
  );
}

export function TotauxDevis({ lignes, tva, className }: { lignes: Ligne[]; tva: number; className?: string }) {
  const t = totaux(lignes, tva);
  return (
    <div className={cn("rounded-2xl border border-ligne bg-carte-2 p-4", className)}>
      <div className="flex justify-between text-sm text-doux">
        <span>Total HT</span>
        <Compteur valeur={t.ht} duree={0.6} />
      </div>
      <div className="mt-1 flex justify-between text-sm text-doux">
        <span>TVA {tva} %</span>
        <Compteur valeur={t.tva} duree={0.6} />
      </div>
      <div className="mt-2 flex items-end justify-between border-t border-ligne pt-2">
        <span className="font-semibold">Total TTC</span>
        <Compteur valeur={t.ttc} duree={0.7} className="text-[26px] font-extrabold leading-none" />
      </div>
      {t.aSaisir > 0 ? (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-ambre-texte">
          <CircleAlert className="size-3.5" /> {t.aSaisir} prix à chiffrer : non comptés dans le total.
        </p>
      ) : null}
    </div>
  );
}
