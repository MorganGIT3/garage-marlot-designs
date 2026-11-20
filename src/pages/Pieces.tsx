import { useEffect, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BadgeEuro, Car, ChevronRight, Globe, History, Leaf, RotateCcw, Wrench } from "lucide-react";
import { ConteneurPage, EntetePage } from "@/designs/actif";
import { Bouton } from "@/components/ui/bouton";
import { Cascade, Compteur, Element } from "@/components/anim/anim";
import { euro, euroRond, ilYa } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useDonnees } from "@/store/donnees";
import { usePieces, type Etape } from "./pieces/etat";
import { EtapeVehicule, ResumeVehicule } from "./pieces/Vehicule";
import { EtapePiece } from "./pieces/Piece";
import { EtapeRecherche } from "./pieces/Recherche";
import { EtapeOffres } from "./pieces/Offres";
import { FeuilleDevis } from "./pieces/Devis";

const ETAPES: { cle: Etape; libelle: string; icone: typeof Car }[] = [
  { cle: "vehicule", libelle: "Véhicule", icone: Car },
  { cle: "piece", libelle: "Pièce", icone: Wrench },
  { cle: "recherche", libelle: "Recherche", icone: Globe },
  { cle: "offres", libelle: "Offres", icone: BadgeEuro },
];

function Progression({ etape }: { etape: Etape }) {
  const index = ETAPES.findIndex((e) => e.cle === etape);
  return (
    <div className="progression flex items-center gap-1.5 sm:gap-2" aria-label={`Étape ${index + 1} sur 4`}>
      {ETAPES.map((e, i) => {
        const fait = i < index;
        const actif = i === index;
        return (
          <div key={e.cle} className="flex flex-1 items-center gap-1.5 sm:gap-2">
            <div className="flex items-center gap-2">
              <motion.div
                animate={{ scale: actif ? 1.06 : 1 }}
                className={cn(
                  "progression-pastille grid size-8 shrink-0 place-items-center rounded-[10px] border transition-colors duration-300 [&_svg]:size-4", actif && "progression-actif",
                  actif ? "border-bleu bg-bleu text-sur-accent lueur" : fait ? "border-bleu/40 bg-bleu/15 text-bleu-clair" : "border-ligne bg-carte text-pale",
                )}
              >
                <e.icone />
              </motion.div>
              <span className={cn("hidden text-[13px] font-semibold sm:inline", actif ? "text-texte" : fait ? "text-doux" : "text-pale")}>{e.libelle}</span>
            </div>
            {i < ETAPES.length - 1 ? (
              <div className="progression-trait relative h-[3px] flex-1 overflow-hidden rounded-full bg-ligne">
                <motion.div className="absolute inset-y-0 left-0 rounded-full bg-bleu" initial={false} animate={{ width: fait ? "100%" : "0%" }} transition={{ duration: 0.45, ease: [0.25, 0.8, 0.25, 1] }} />
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function ResumePiece() {
  const piece = usePieces((s) => s.piece);
  const etape = usePieces((s) => s.etape);
  const definir = usePieces((s) => s.definir);
  return (
    <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="carte flex items-center gap-3 px-4 py-3">
      <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-bleu/15 text-bleu-clair">
        <Wrench className="size-[18px]" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-xs text-doux">Pièce recherchée</div>
        <div className="truncate text-[15px] font-bold first-letter:uppercase">{piece}</div>
      </div>
      {etape === "offres" ? (
        <Bouton variante="fantome" taille="sm" onClick={() => definir({ etape: "piece" })}>
          Modifier
        </Bouton>
      ) : null}
    </motion.div>
  );
}

function Historique() {
  const recherches = useDonnees((s) => s.recherches);
  const rouvrir = usePieces((s) => s.rouvrirRecherche);
  const triees = useMemo(() => [...recherches].sort((a, b) => b.cree_le.localeCompare(a.cree_le)).slice(0, 6), [recherches]);
  const economieMois = useMemo(() => {
    const mois = new Date().toISOString().slice(0, 7);
    return recherches
      .filter((r) => r.cree_le.startsWith(mois))
      .reduce((s, r) => {
        const o = r.resultat.offres[0];
        return s + (o && r.resultat.neuf ? Math.max(0, r.resultat.neuf.total - o.total) : 0);
      }, 0);
  }, [recherches]);

  if (triees.length === 0) {
    return (
      <Cascade className="grid gap-3 sm:grid-cols-3" delai={0.15}>
        {[
          ["1", "La voiture", "Photo de la carte grise ou plaque : la fiche se remplit toute seule."],
          ["2", "La pièce", "Dis-la au micro ou écris-la, comme tu la demanderais au comptoir."],
          ["3", "Les offres", "L'IA cherche en direct, compare au neuf et prépare le devis en 2 versions."],
        ].map(([n, t, d]) => (
          <Element key={n} className="carte p-4">
            <div className="text-xs font-bold text-bleu-clair">{n}</div>
            <div className="mt-1 font-semibold">{t}</div>
            <p className="mt-1 text-[13px] text-doux">{d}</p>
          </Element>
        ))}
      </Cascade>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="carte overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-ligne px-4 py-3.5">
        <div className="flex items-center gap-2 font-semibold">
          <History className="size-[18px] text-doux" /> Recherches récentes
        </div>
        {economieMois > 0 ? (
          <div className="flex items-center gap-1.5 rounded-full bg-vert/12 px-2.5 py-1 text-xs font-semibold text-vert-texte">
            <Leaf className="size-3.5" /> <Compteur valeur={economieMois} format={euroRond} /> économisés ce mois-ci
          </div>
        ) : null}
      </div>
      <div className="divide-y divide-ligne/70">
        {triees.map((r) => {
          const o = r.resultat.offres[0];
          const eco = o && r.resultat.neuf ? r.resultat.neuf.total - o.total : null;
          return (
            <button key={r.id} type="button" onClick={() => rouvrir(r)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-carte-2">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14.5px] font-semibold first-letter:uppercase">{r.piece}</div>
                <div className="truncate text-xs text-doux">
                  {[r.vehicule.marque, r.vehicule.modele].filter(Boolean).join(" ")} · {ilYa(r.cree_le)} · {r.resultat.offres.length} offres
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold tabular">{o ? euro(o.total) : "—"}</div>
                {eco && eco > 0 ? <div className="text-[11.5px] font-semibold text-vert-texte">−{euroRond(eco)} vs neuf</div> : null}
              </div>
              <ChevronRight className="size-4 text-pale" />
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}

export default function PagePieces() {
  const etape = usePieces((s) => s.etape);
  const mode = usePieces((s) => s.mode);
  const reinitialiser = usePieces((s) => s.reinitialiser);
  const enCours = usePieces((s) => s.recherche.statut === "en_cours");
  const depart = etape === "vehicule" && mode === "choix";

  // Chaque nouvelle étape s'affiche depuis le haut (plus lisible à filmer).
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [etape]);

  return (
    <ConteneurPage>
      <EntetePage
        titre="Pièces d'occasion"
        sousTitre="Depuis 2017, le garage doit proposer des pièces issues de l'économie circulaire. L'IA les trouve à ta place."
        actions={
          !depart ? (
            <Bouton variante="fantome" taille="sm" onClick={reinitialiser}>
              <RotateCcw /> {enCours ? "Annuler" : "Nouvelle recherche"}
            </Bouton>
          ) : null
        }
      />
      <Progression etape={etape} />
      <div className="mt-5 space-y-4">
        <AnimatePresence initial={false}>
          {etape !== "vehicule" ? (
            <motion.div key="resume-v" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
              <ResumeVehicule />
            </motion.div>
          ) : null}
          {etape === "recherche" || etape === "offres" ? (
            <motion.div key="resume-p" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
              <ResumePiece />
            </motion.div>
          ) : null}
        </AnimatePresence>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={etape}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.28, ease: [0.25, 0.8, 0.25, 1] } }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }}
          >
            {etape === "vehicule" ? <EtapeVehicule /> : etape === "piece" ? <EtapePiece /> : etape === "recherche" ? <EtapeRecherche /> : <EtapeOffres />}
          </motion.div>
        </AnimatePresence>
        {depart ? <Historique /> : null}
      </div>
      <FeuilleDevis />
    </ConteneurPage>
  );
}
