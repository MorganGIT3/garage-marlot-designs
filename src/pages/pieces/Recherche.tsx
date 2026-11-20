// Recherche en direct : les requêtes tapées par l'IA et les sites consultés défilent à l'écran.

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Globe, Search } from "lucide-react";
import { Bouton } from "@/components/ui/bouton";
import { Pastille } from "@/components/ui/divers";
import { AlerteErreur, BordIA, EtatIA } from "@/components/ia/ia";
import { Compteur } from "@/components/anim/anim";
import { IconeSite } from "@/components/communs";
import { useIntervalle } from "@/lib/hooks";
import { usePieces } from "./etat";

const PHASES = {
  recherche: "L'IA cherche les offres en direct",
  redaction: "L'IA compare les offres",
  verification: "Vérification des liens et des prix",
} as const;

function Stat({ valeur, libelle }: { valeur: number; libelle: string }) {
  return (
    <div>
      <div className="text-[26px] font-extrabold leading-none tabular">
        <Compteur valeur={valeur} format={(n) => String(Math.round(n))} duree={0.4} />
      </div>
      <div className="mt-1 text-xs text-doux">{libelle}</div>
    </div>
  );
}

export function EtapeRecherche() {
  const r = usePieces((s) => s.recherche);
  const piece = usePieces((s) => s.piece);
  const lancerRecherche = usePieces((s) => s.lancerRecherche);
  const definir = usePieces((s) => s.definir);
  const enCours = r.statut === "en_cours";
  const [secondes, setSecondes] = useState(0);
  useIntervalle(() => setSecondes(Math.max(0, Math.round((Date.now() - r.debut) / 1000))), enCours ? 500 : null);

  if (r.statut === "erreur" && r.sites.length === 0) {
    return (
      <div className="space-y-3">
        <AlerteErreur erreur={r.erreur} surReessayer={() => void lancerRecherche()} />
        <div className="flex justify-center">
          <Bouton variante="fantome" taille="sm" onClick={() => definir({ etape: "piece" })}>
            Changer la pièce
          </Bouton>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <BordIA actif={enCours} className="rounded-[var(--rayon-bloc,22px)]">
        <div className="carte overflow-hidden">
          <div className="border-b border-ligne p-5">
            <div className="flex items-center justify-between gap-3">
              {enCours ? <EtatIA>{PHASES[r.phase]}</EtatIA> : <span className="text-sm font-semibold text-doux">Recherche arrêtée</span>}
              <span className="rounded-lg bg-carte-3 px-2 py-1 text-xs font-semibold text-doux tabular">{secondes} s</span>
            </div>
            <div className="mt-3 text-[21px] font-bold leading-snug sm:text-2xl">« {piece} »</div>
            <div className="mt-4 flex gap-7">
              <Stat valeur={r.sites.length} libelle="sites consultés" />
              <Stat valeur={r.requetes.length} libelle="recherches" />
              <Stat valeur={r.ouvertures.length} libelle="annonces ouvertes" />
            </div>
          </div>

          <div className="flex min-h-[44px] flex-wrap gap-2 px-5 pt-4">
            <AnimatePresence initial={false}>
              {r.requetes.map((q, i) => (
                <motion.span
                  key={`${i}-${q}`}
                  initial={{ opacity: 0, scale: 0.85, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 420, damping: 26 }}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-bleu/30 bg-bleu/10 px-3 py-1 text-[13px] font-medium text-bleu-texte"
                >
                  <Search className="size-3.5 shrink-0" />
                  <span className="truncate">{q}</span>
                </motion.span>
              ))}
            </AnimatePresence>
            {r.requetes.length === 0 && enCours ? <span className="text-sm text-pale">Préparation des recherches…</span> : null}
          </div>

          <div className="relative h-[340px] overflow-hidden px-3 pb-2 pt-3 [mask-image:linear-gradient(to_bottom,black_70%,transparent)] sm:h-[380px]">
            <AnimatePresence initial={false}>
              {r.sites.slice(0, 16).map((s) => {
                const ouverte = r.ouvertures.some((u) => u.replace(/\/$/, "") === s.url.replace(/\/$/, ""));
                return (
                  <motion.div
                    key={s.url}
                    layout
                    initial={{ opacity: 0, y: -22, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="flex items-center gap-3 rounded-xl px-2 py-2"
                  >
                    <IconeSite site={s.site} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14px] font-semibold">{s.site}</div>
                      <div className="truncate text-xs text-doux">{s.titre}</div>
                    </div>
                    {ouverte ? <Pastille ton="bleu">annonce ouverte</Pastille> : null}
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {r.sites.length === 0 && enCours ? (
              <div className="space-y-3 px-2 pt-1">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-center gap-3" style={{ opacity: 1 - i * 0.17 }}>
                    <div className="squelette size-8 rounded-lg" />
                    <div className="flex-1 space-y-1.5">
                      <div className="squelette h-3 w-1/3" />
                      <div className="squelette h-2.5 w-2/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
          {r.note.trim() ? (
            <div className="flex items-start gap-2 border-t border-ligne px-5 py-3 text-[13px] text-doux">
              <Globe className="mt-0.5 size-4 shrink-0 text-bleu-clair" />
              <span className="line-clamp-2">{r.note.trim()}</span>
            </div>
          ) : null}
        </div>
      </BordIA>

      {r.statut === "erreur" ? <AlerteErreur erreur={r.erreur} surReessayer={() => void lancerRecherche()} /> : null}
      <div className="flex justify-center gap-2">
        {r.statut === "erreur" ? (
          <Bouton onClick={() => definir({ etape: "piece" })}>Changer la pièce</Bouton>
        ) : null}
      </div>
    </div>
  );
}
