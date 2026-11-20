import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { KeyRound, TriangleAlert } from "lucide-react";
import { ErreurApi } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Carte dont la bordure scintille pendant que l'IA travaille. */
export function BordIA({ actif, className, children }: { actif: boolean; className?: string; children: ReactNode }) {
  return <div className={cn(actif && "bord-ia", className)}>{children}</div>;
}

export function TexteFlux({ texte, actif, className }: { texte: string; actif: boolean; className?: string }) {
  return <span className={cn("whitespace-pre-wrap", actif && "curseur", className)}>{texte}</span>;
}

export function EtatIA({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("etat-ia inline-flex items-center gap-2 text-sm font-medium text-bleu-clair", className)}>
      <span className="etat-ia-signe relative inline-block size-3.5 shrink-0" aria-hidden>
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-current border-t-transparent" />
      </span>
      <span>{children}</span>
    </div>
  );
}

const AIDE_CLES: Record<string, string> = {
  ANTHROPIC_API_KEY: "npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-…",
  GARAGE_PIN: "npx supabase secrets set GARAGE_PIN=123456",
  VITE_SUPABASE_URL: "Renseigne VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY dans .env.local (ou sur Vercel / Netlify)",
};

/** Message honnête quand une clé manque : rien n'est simulé. */
export function AlerteErreur({ erreur, className, surReessayer }: { erreur: unknown; className?: string; surReessayer?: () => void }) {
  const e = erreur instanceof ErreurApi ? erreur : null;
  const cle = e?.cleManquante ?? false;
  const message = e?.message ?? (erreur instanceof Error ? erreur.message : "Une erreur est survenue.");
  const aide = e?.cle ? (AIDE_CLES[e.cle] ?? (e.cle.includes("BREVO") ? "npx supabase secrets set BREVO_API_KEY=xkeysib-…" : null)) : null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex gap-3 rounded-2xl border p-4",
        cle ? "border-ambre/35 bg-ambre/[0.07]" : "border-rouge/35 bg-rouge/[0.07]",
        className,
      )}
    >
      <div className={cn("grid size-9 shrink-0 place-items-center rounded-xl", cle ? "bg-ambre/15 text-ambre" : "bg-rouge/15 text-rouge")}>
        {cle ? <KeyRound className="size-[18px]" /> : <TriangleAlert className="size-[18px]" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm font-semibold", cle ? "text-ambre-texte" : "text-rouge-texte")}>{cle ? "Fonction à activer" : "Ça n'a pas marché"}</p>
        <p className="mt-0.5 text-sm text-texte/90">{message}</p>
        {aide ? <code className="mt-2 block overflow-x-auto rounded-lg bg-texte/[0.07] px-2.5 py-1.5 text-xs text-doux">{aide}</code> : null}
        {surReessayer ? (
          <button type="button" onClick={surReessayer} className="mt-2 text-sm font-semibold text-bleu-clair hover:underline">
            Réessayer
          </button>
        ) : null}
      </div>
    </motion.div>
  );
}
