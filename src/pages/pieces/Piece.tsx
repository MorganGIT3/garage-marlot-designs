import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search } from "lucide-react";
import { Bouton } from "@/components/ui/bouton";
import { Pastille } from "@/components/ui/divers";
import { BoutonMicro } from "@/components/communs";
import { useDictee } from "@/lib/dictee";
import { cn } from "@/lib/utils";
import { usePieces } from "./etat";

const SUGGESTIONS = [
  "Rétroviseur gauche électrique",
  "Alternateur",
  "Démarreur",
  "Phare avant droit",
  "Compresseur de clim",
  "Feu arrière gauche",
  "Moteur d'essuie-glace avant",
  "Pare-chocs avant",
];

export function EtapePiece() {
  const piece = usePieces((s) => s.piece);
  const definir = usePieces((s) => s.definir);
  const lancerRecherche = usePieces((s) => s.lancerRecherche);
  const dictee = useDictee();

  useEffect(() => {
    if (dictee.ecoute || dictee.final) definir({ piece: dictee.texte });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dictee.texte]);

  const lancer = () => {
    dictee.arreter();
    void lancerRecherche();
  };

  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 30 }} className="carte relative overflow-hidden p-5 sm:p-7">
      <div className="halo pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-bleu/15 blur-3xl" />
      <div className="relative">
        <Pastille ton="bleu" point>
          Étape 2 · la pièce
        </Pastille>
        <h2 className="mt-4 text-[26px] font-extrabold tracking-tight sm:text-[30px]">Quelle pièce ?</h2>
        <p className="mt-1 text-[15px] text-doux">Dis-la ou écris-la, le plus précisément possible : côté, électrique ou non…</p>

        <div className={cn("relative mt-5 rounded-2xl border bg-champ transition-[border-color,box-shadow]", dictee.ecoute ? "border-rouge/60 shadow-[0_0_0_4px_rgba(239,68,68,0.15)]" : "border-ligne-2 focus-within:border-bleu/70 focus-within:shadow-[0_0_0_4px_var(--anneau)]")}>
          <textarea
            value={piece}
            onChange={(e) => definir({ piece: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && piece.trim()) {
                e.preventDefault();
                lancer();
              }
            }}
            rows={2}
            placeholder="Ex. rétroviseur gauche électrique"
            className="block min-h-[104px] w-full resize-none bg-transparent px-4 py-4 pr-20 text-[21px] font-semibold leading-snug text-texte outline-none placeholder:font-medium placeholder:text-pale"
          />
          <BoutonMicro ecoute={dictee.ecoute} surClic={() => (dictee.ecoute ? dictee.arreter() : dictee.demarrer(piece))} className="absolute bottom-3 right-3" />
        </div>
        <AnimatePresence>
          {dictee.ecoute ? (
            <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-2 text-sm font-medium text-rouge-texte">
              J'écoute… parle normalement.
            </motion.p>
          ) : null}
          {dictee.erreur ? (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-2 text-sm text-ambre-texte">
              {dictee.erreur}
            </motion.p>
          ) : null}
        </AnimatePresence>

        <div className="mt-4 flex flex-wrap gap-2">
          {SUGGESTIONS.map((s, i) => (
            <motion.button
              key={s}
              type="button"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 + i * 0.03 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => definir({ piece: s })}
              className={cn(
                "rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors",
                piece === s ? "border-bleu/60 bg-bleu/15 text-texte" : "border-ligne-2 bg-carte-2 text-doux hover:text-texte",
              )}
            >
              {s}
            </motion.button>
          ))}
        </div>

        <Bouton variante="primaire" taille="xl" className="mt-6 w-full text-[16px]" disabled={!piece.trim()} onClick={lancer}>
          <Search /> Lancer la recherche
        </Bouton>
        <p className="mt-3 text-center text-xs text-pale">L'IA cherche en direct les offres d'occasion et le prix du neuf. Compte 30 s à 2 min.</p>
      </div>
    </motion.div>
  );
}
