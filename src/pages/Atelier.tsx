// Atelier : les voitures en colonnes, glisser-déposer au doigt ou à la souris.
// À chaque changement d'étape, l'IA écrit le message au client (envoi automatique ou après validation).

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  rectIntersection,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { motion } from "framer-motion";
import { Hand } from "lucide-react";
import { toast } from "sonner";
import type { CarteAtelier, Etape } from "@shared/types.ts";
import { ETAPES, ETAPE_LIBELLE } from "@shared/types.ts";
import { ConteneurPage, EntetePage } from "@/designs/actif";
import { Interrupteur } from "@/components/ui/divers";
import { cn } from "@/lib/utils";
import { useDonnees } from "@/store/donnees";
import { useSession } from "@/store/session";
import { CarteVoiture, COULEURS } from "./atelier/commun";
import { FeuilleMessage, type DemandeMessage } from "./atelier/FeuilleMessage";
import { FeuilleVoiture } from "./atelier/FeuilleVoiture";

const detection: CollisionDetection = (args) => {
  const sousLeDoigt = pointerWithin(args);
  return sousLeDoigt.length ? sousLeDoigt : rectIntersection(args);
};

function CarteDeplacable({ carte, aTraiter, surOuvrir, recente }: { carte: CarteAtelier; aTraiter: number; surOuvrir: () => void; recente: boolean }) {
  const vehicule = useDonnees((s) => s.vehicules.find((v) => v.id === carte.vehicule_id) ?? null);
  const client = useDonnees((s) => s.clients.find((c) => c.id === carte.client_id) ?? null);
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({ id: carte.id, data: { etape: carte.etape } });
  return (
    <motion.div
      initial={recente ? { scale: 0.9, opacity: 0, y: -10 } : { opacity: 0, y: 10 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 420, damping: recente ? 16 : 30 }}
    >
      <CarteVoiture
        ref={setNodeRef}
        {...attributes}
        {...listeners}
        carte={carte}
        vehicule={vehicule}
        client={client}
        aTraiter={aTraiter}
        fantome={isDragging}
        onClick={surOuvrir}
        className={cn("cursor-grab touch-manipulation active:cursor-grabbing", recente && "ring-2")}
        style={recente ? ({ "--tw-ring-color": `${COULEURS[carte.etape].hex}aa` } as React.CSSProperties) : undefined}
      />
    </motion.div>
  );
}

function Colonne({
  etape,
  cartes,
  aTraiter,
  surOuvrir,
  recente,
  glisse,
}: {
  etape: Etape;
  cartes: CarteAtelier[];
  aTraiter: Record<string, number>;
  surOuvrir: (id: string) => void;
  recente: string | null;
  glisse: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `col-${etape}`, data: { etape } });
  const c = COULEURS[etape];
  return (
    <section
      id={`col-${etape}`}
      ref={setNodeRef}
      aria-label={ETAPE_LIBELLE[etape]}
      className="flex w-[82vw] max-w-[330px] shrink-0 snap-start flex-col rounded-[var(--rayon-bloc,22px)] border border-ligne bg-colonne p-2.5 transition-[border-color,box-shadow,background-color] duration-200 sm:w-[272px] 2xl:w-auto 2xl:min-w-[230px] 2xl:max-w-none 2xl:flex-1"
      style={
        isOver
          ? { borderColor: c.hex, boxShadow: `0 0 0 1px ${c.hex}80, 0 0 46px -8px ${c.hex}aa`, backgroundColor: `${c.hex}0f` }
          : undefined
      }
    >
      <header className="flex items-center gap-2 px-1.5 pb-2.5 pt-1">
        <span className="size-2.5 rounded-full" style={{ background: c.hex, boxShadow: `0 0 12px ${c.hex}` }} />
        <h2 className="text-[14px] font-bold">{ETAPE_LIBELLE[etape]}</h2>
        <span className="ml-auto rounded-full bg-carte-3 px-2 py-0.5 text-xs font-bold text-doux tabular">{cartes.length}</span>
      </header>
      <div className="flex min-h-[140px] flex-1 flex-col gap-2.5">
        {cartes.map((carte) => (
          <CarteDeplacable key={carte.id} carte={carte} aTraiter={aTraiter[carte.id] ?? 0} surOuvrir={() => surOuvrir(carte.id)} recente={recente === carte.id} />
        ))}
        {cartes.length === 0 ? (
          <div
            className={cn(
              "grid flex-1 place-items-center rounded-2xl border border-dashed text-[12.5px] transition-colors",
              glisse ? "border-ligne-2 text-doux" : "border-ligne text-pale",
            )}
          >
            {glisse ? "Dépose ici" : "Aucune voiture"}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function PastilleEtape({ etape, nombre, glisse }: { etape: Etape; nombre: number; glisse: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: `pastille-${etape}`, data: { etape } });
  const c = COULEURS[etape];
  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={() => document.getElementById(`col-${etape}`)?.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" })}
      className={cn(
        "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-semibold transition-all duration-200",
        isOver ? "scale-110 text-[#0b0d10]" : glisse ? "border-ligne-2 bg-carte-2 text-texte" : "border-ligne bg-carte text-doux",
      )}
      style={isOver ? { background: c.hex, borderColor: c.hex, boxShadow: `0 0 24px ${c.hex}` } : undefined}
    >
      <span className="size-2 rounded-full" style={{ background: isOver ? "#0b0d10" : c.hex }} />
      {ETAPE_LIBELLE[etape]}
      <span className="tabular opacity-70">{nombre}</span>
    </button>
  );
}

export default function PageAtelier() {
  const atelier = useDonnees((s) => s.atelier);
  const vehicules = useDonnees((s) => s.vehicules);
  const clients = useDonnees((s) => s.clients);
  const messages = useDonnees((s) => s.messages);
  const reglages = useDonnees((s) => s.reglages);
  const enregistrer = useDonnees((s) => s.enregistrer);
  const majReglages = useDonnees((s) => s.majReglages);
  const statut = useSession((s) => s.statut);
  const [actif, setActif] = useState<string | null>(null);
  const [recente, setRecente] = useState<string | null>(null);
  const [demande, setDemande] = useState<DemandeMessage | null>(null);
  const [fiche, setFiche] = useState<string | null>(null);

  const capteurs = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 170, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );

  const parEtape = useMemo(() => {
    const r = Object.fromEntries(ETAPES.map((e) => [e, [] as CarteAtelier[]])) as Record<Etape, CarteAtelier[]>;
    for (const c of [...atelier].sort((a, b) => a.maj_le.localeCompare(b.maj_le))) r[c.etape].push(c);
    return r;
  }, [atelier]);

  const aTraiter = useMemo(() => {
    const r: Record<string, number> = {};
    for (const m of messages) if (m.carte_id && (m.statut === "a_valider" || m.statut === "transfere")) r[m.carte_id] = (r[m.carte_id] ?? 0) + 1;
    return r;
  }, [messages]);

  const deplacer = (carteId: string, etape: Etape) => {
    const c = atelier.find((x) => x.id === carteId);
    if (!c || c.etape === etape) return;
    const depuis = c.etape;
    enregistrer("atelier", { ...c, etape, maj_le: new Date().toISOString() });
    setRecente(carteId);
    setTimeout(() => setRecente((r) => (r === carteId ? null : r)), 1600);
    if ("vibrate" in navigator) navigator.vibrate?.(14);
    const v = vehicules.find((x) => x.id === c.vehicule_id);
    // La carte finit d'atterrir dans sa colonne, puis le message s'ouvre.
    if (reglages.etapes_messages[etape]) setTimeout(() => setDemande({ carteId, etape, depuis }), 420);
    else toast(`${v?.modele ?? "Voiture"} → ${ETAPE_LIBELLE[etape]}`);
  };

  const debut = (e: DragStartEvent) => {
    setActif(String(e.active.id));
    if ("vibrate" in navigator) navigator.vibrate?.(8);
  };
  const fin = (e: DragEndEvent) => {
    setActif(null);
    const etape = e.over?.data.current?.etape as Etape | undefined;
    if (etape) deplacer(String(e.active.id), etape);
  };

  const carteActive = atelier.find((c) => c.id === actif) ?? null;
  const enCours = atelier.filter((c) => c.etape !== "rendue").length;

  return (
    <ConteneurPage large>
      <EntetePage
        titre="Atelier"
        sousTitre={`${enCours} voiture${enCours > 1 ? "s" : ""} en cours · glisse une voiture pour changer d'étape`}
        actions={
          <label className="flex items-center gap-3 rounded-2xl border border-ligne bg-carte px-3.5 py-2">
            <div className="leading-tight">
              <div className="text-[13px] font-semibold">Envoi automatique</div>
              <div className="text-[11.5px] text-doux">{reglages.envoi_auto ? "les messages partent seuls" : "après ta validation"}{!statut?.sms ? " · SMS à configurer" : ""}</div>
            </div>
            <Interrupteur coche={reglages.envoi_auto} surChange={(v) => majReglages({ envoi_auto: v })} label="Envoi automatique des messages" />
          </label>
        }
      />

      <DndContext sensors={capteurs} collisionDetection={detection} onDragStart={debut} onDragEnd={fin} onDragCancel={() => setActif(null)}>
        <div className="sticky top-[calc(var(--haut-mobile,3.5rem)+env(safe-area-inset-top))] z-20 -mx-4 mb-3 flex gap-2 overflow-x-auto border-b border-ligne/60 bg-fond/85 px-4 py-2.5 backdrop-blur-xl sans-scrollbar sm:-mx-6 sm:px-6 lg:top-0 2xl:hidden">
          {ETAPES.map((e) => (
            <PastilleEtape key={e} etape={e} nombre={parEtape[e].length} glisse={actif !== null} />
          ))}
        </div>
        {actif ? (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-2 flex items-center gap-1.5 text-xs text-doux 2xl:hidden">
            <Hand className="size-3.5" /> Dépose sur une colonne ou sur une étape en haut
          </motion.p>
        ) : null}
        <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-6 scrollbar-fine sm:-mx-6 sm:px-6 lg:mx-0 lg:snap-none lg:px-0 2xl:overflow-visible">
          {ETAPES.map((e) => (
            <Colonne key={e} etape={e} cartes={parEtape[e]} aTraiter={aTraiter} surOuvrir={setFiche} recente={recente} glisse={actif !== null} />
          ))}
        </div>
        {createPortal(
        <DragOverlay dropAnimation={{ duration: 320, easing: "cubic-bezier(0.18, 1.25, 0.4, 1)" }}>
          {carteActive ? (
            <CarteVoiture
              carte={carteActive}
              vehicule={vehicules.find((v) => v.id === carteActive.vehicule_id) ?? null}
              client={clients.find((c) => c.id === carteActive.client_id) ?? null}
              enMain
            />
          ) : null}
        </DragOverlay>,
          document.body,
        )}
      </DndContext>

      <FeuilleMessage demande={demande} surFermer={() => setDemande(null)} />
      <FeuilleVoiture carteId={fiche} surFermer={() => setFiche(null)} surDeplacer={deplacer} />
    </ConteneurPage>
  );
}
