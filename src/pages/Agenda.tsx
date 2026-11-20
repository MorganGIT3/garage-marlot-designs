// Agenda : les rendez-vous de la semaine (dont ceux pris par les clients via le lien du SMS de rappel).

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarPlus, Check, ChevronLeft, ChevronRight, Clock3, Smartphone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { RendezVous } from "@shared/types.ts";
import { ConteneurPage, EntetePage } from "@/designs/actif";
import { Bouton } from "@/components/ui/bouton";
import { Groupe, Liste, Saisie } from "@/components/ui/champ";
import { Pastille, Vide } from "@/components/ui/divers";
import { Feuille } from "@/components/ui/feuille";
import { Plaque } from "@/components/vehicule/Plaque";
import { heureParlee, heures, isoJourParis } from "@/lib/format";
import { cn, id } from "@/lib/utils";
import { useDonnees } from "@/store/donnees";

function jourParisDe(iso: string) {
  return isoJourParis(new Date(iso));
}

function decale(iso: string, n: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function lundiDe(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  return decale(iso, -((d.getUTCDay() + 6) % 7));
}

const fmtJour = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { ...o, timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

function CarteRdv({ r, surConfirmer, surSupprimer }: { r: RendezVous; surConfirmer: () => void; surSupprimer: () => void }) {
  const client = useDonnees((s) => s.clients.find((c) => c.id === r.client_id) ?? null);
  const vehicule = useDonnees((s) => s.vehicules.find((v) => v.id === r.vehicule_id) ?? null);
  const fin = new Date(new Date(r.debut).getTime() + r.duree_min * 60000);
  const demande = r.statut === "demande";
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      className={cn("carte relative overflow-hidden p-3.5", demande && "border-ambre/40", r.statut === "annule" && "opacity-50")}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1", demande ? "bg-ambre" : "bg-bleu")} />
      <div className="flex items-start gap-3 pl-1.5">
        <div className="w-[64px] shrink-0">
          <div className="text-[17px] font-extrabold leading-none tabular">{heureParlee(r.debut)}</div>
          <div className="mt-1 text-[11.5px] text-doux tabular">→ {heureParlee(fin)}</div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[14.5px] font-semibold leading-snug">{r.motif}</div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-doux">
            <span>{client ? `${client.prenom} ${client.nom}` : (r.nom_libre ?? "Client")}</span>
            {vehicule ? (
              <>
                <span>·</span>
                <span>{vehicule.modele}</span>
                <Plaque numero={vehicule.immatriculation} departement={vehicule.departement} taille="xs" />
              </>
            ) : null}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {r.mecanicien ? <Pastille>{r.mecanicien}</Pastille> : null}
            {r.source === "lien_sms" ? (
              <Pastille ton="ambre">
                <Smartphone className="size-3" /> Réservé par SMS
              </Pastille>
            ) : null}
            {demande ? (
              <Bouton variante="ambre" taille="sm" className="h-7 px-2.5 text-xs" onClick={surConfirmer}>
                <Check /> Confirmer
              </Bouton>
            ) : null}
          </div>
        </div>
        <button type="button" onClick={surSupprimer} className="text-pale transition-colors hover:text-rouge-texte" aria-label="Annuler le rendez-vous">
          <Trash2 className="size-4" />
        </button>
      </div>
    </motion.div>
  );
}

export default function PageAgenda() {
  const rendezVous = useDonnees((s) => s.rendez_vous);
  const vehicules = useDonnees((s) => s.vehicules);
  const clients = useDonnees((s) => s.clients);
  const reglages = useDonnees((s) => s.reglages);
  const enregistrer = useDonnees((s) => s.enregistrer);
  const supprimer = useDonnees((s) => s.supprimer);
  const auj = isoJourParis();
  const [lundi, setLundi] = useState(lundiDe(auj));
  const [jour, setJour] = useState(auj);
  const [nouveau, setNouveau] = useState(false);
  const [form, setForm] = useState({ vehiculeId: "", date: auj, heure: "09:00", duree: "60", motif: "", mecanicien: reglages.mecaniciens[0] ?? "" });

  const jours = useMemo(() => Array.from({ length: 6 }, (_, i) => decale(lundi, i)), [lundi]);
  const parJour = useMemo(() => {
    const m: Record<string, RendezVous[]> = {};
    for (const j of jours) m[j] = [];
    for (const r of rendezVous) {
      const j = jourParisDe(r.debut);
      if (m[j]) m[j].push(r);
    }
    for (const j of jours) m[j].sort((a, b) => a.debut.localeCompare(b.debut));
    return m;
  }, [rendezVous, jours]);
  const demandes = rendezVous.filter((r) => r.statut === "demande").length;

  const changerSemaine = (n: number) => {
    const l = decale(lundi, 7 * n);
    setLundi(l);
    setJour(n === 0 ? auj : l);
  };

  const creer = () => {
    const v = vehicules.find((x) => x.id === form.vehiculeId);
    if (!v || !form.motif.trim()) return;
    const [h, mi] = form.heure.split(":").map(Number);
    const local = new Date(`${form.date}T${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}:00`);
    enregistrer("rendez_vous", {
      id: id("r"),
      client_id: v.client_id,
      vehicule_id: v.id,
      nom_libre: null,
      debut: local.toISOString(),
      duree_min: Number(form.duree),
      motif: form.motif.trim(),
      statut: "confirme",
      source: "garage",
      mecanicien: form.mecanicien,
      rappel_id: null,
      cree_le: new Date().toISOString(),
    });
    setNouveau(false);
    setJour(form.date);
    toast.success("Rendez-vous ajouté");
  };

  const colonne = (j: string) => (
    <div className="space-y-2.5">
      <AnimatePresence initial={false}>
        {parJour[j]?.map((r) => (
          <CarteRdv key={r.id} r={r} surConfirmer={() => enregistrer("rendez_vous", { ...r, statut: "confirme" })} surSupprimer={() => supprimer("rendez_vous", [r.id])} />
        ))}
      </AnimatePresence>
      {parJour[j]?.length === 0 ? <div className="rounded-2xl border border-dashed border-ligne py-6 text-center text-xs text-pale">Libre</div> : null}
    </div>
  );

  return (
    <ConteneurPage large>
      <EntetePage
        titre="Agenda"
        sousTitre={`Semaine du ${fmtJour(lundi, { day: "numeric", month: "long" })}${demandes ? ` · ${demandes} demande${demandes > 1 ? "s" : ""} à confirmer` : ""}`}
        actions={
          <>
            <div className="flex items-center rounded-xl border border-ligne bg-carte">
              <button type="button" className="grid size-10 place-items-center text-doux hover:text-texte" onClick={() => changerSemaine(-1)} aria-label="Semaine précédente">
                <ChevronLeft className="size-5" />
              </button>
              <button type="button" className="px-2 text-[13px] font-semibold" onClick={() => changerSemaine(0)}>
                Aujourd'hui
              </button>
              <button type="button" className="grid size-10 place-items-center text-doux hover:text-texte" onClick={() => changerSemaine(1)} aria-label="Semaine suivante">
                <ChevronRight className="size-5" />
              </button>
            </div>
            <Bouton variante="primaire" onClick={() => setNouveau(true)}>
              <CalendarPlus /> Rendez-vous
            </Bouton>
          </>
        }
      />

      {/* Téléphone : bandeau des jours + liste du jour */}
      <div className="lg:hidden">
        <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sans-scrollbar">
          {jours.map((j) => {
            const actif = j === jour;
            return (
              <button
                key={j}
                type="button"
                onClick={() => setJour(j)}
                className={cn(
                  "relative flex w-[58px] shrink-0 flex-col items-center rounded-2xl border py-2.5 transition-colors",
                  actif ? "border-bleu bg-bleu text-white lueur" : "border-ligne bg-carte text-doux",
                )}
              >
                <span className="text-[11px] font-semibold uppercase">{fmtJour(j, { weekday: "short" }).replace(".", "")}</span>
                <span className="text-[20px] font-extrabold tabular">{fmtJour(j, { day: "numeric" })}</span>
                <span className={cn("mt-0.5 text-[10.5px] tabular", actif ? "text-white/80" : "text-pale")}>{parJour[j]?.length ?? 0} rdv</span>
                {j === auj && !actif ? <span className="absolute -top-1 right-2 size-2 rounded-full bg-bleu" /> : null}
              </button>
            );
          })}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={jour} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold first-letter:uppercase text-doux">
              <Clock3 className="size-4" /> {fmtJour(jour, { weekday: "long", day: "numeric", month: "long" })}
            </div>
            {parJour[jour] ? colonne(jour) : <Vide icone={<Clock3 />} titre="Jour hors de la semaine affichée" />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Ordinateur : la semaine en colonnes */}
      <div className="hidden gap-3 lg:grid lg:grid-cols-6">
        {jours.map((j) => (
          <div key={j} className={cn("min-w-0 rounded-[var(--rayon-bloc,22px)] border p-2.5", j === auj ? "border-bleu/40 bg-bleu/[0.04]" : "border-ligne bg-colonne")}>
            <div className="mb-2.5 flex items-baseline justify-between px-1">
              <span className="text-[13px] font-bold first-letter:uppercase">{fmtJour(j, { weekday: "long" })}</span>
              <span className={cn("text-[13px] font-semibold tabular", j === auj ? "text-bleu-clair" : "text-doux")}>{fmtJour(j, { day: "numeric", month: "short" })}</span>
            </div>
            {colonne(j)}
          </div>
        ))}
      </div>

      <Feuille
        ouvert={nouveau}
        surFermer={() => setNouveau(false)}
        titre="Nouveau rendez-vous"
        pied={
          <Bouton variante="primaire" taille="lg" className="w-full" disabled={!form.vehiculeId || !form.motif.trim()} onClick={creer}>
            <CalendarPlus /> Ajouter
          </Bouton>
        }
      >
        <div className="grid gap-3">
          <Groupe label="Voiture">
            <Liste value={form.vehiculeId} onChange={(e) => setForm({ ...form, vehiculeId: e.target.value })}>
              <option value="">Choisir…</option>
              {vehicules.map((v) => {
                const c = clients.find((x) => x.id === v.client_id);
                return (
                  <option key={v.id} value={v.id}>
                    {v.immatriculation} — {v.marque} {v.modele} ({c?.prenom} {c?.nom})
                  </option>
                );
              })}
            </Liste>
          </Groupe>
          <Groupe label="Motif">
            <Saisie value={form.motif} onChange={(e) => setForm({ ...form, motif: e.target.value })} placeholder="Révision, pneus, diagnostic…" />
          </Groupe>
          <div className="grid grid-cols-2 gap-3">
            <Groupe label="Date">
              <Saisie type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </Groupe>
            <Groupe label="Heure">
              <Saisie type="time" value={form.heure} step={900} onChange={(e) => setForm({ ...form, heure: e.target.value })} />
            </Groupe>
            <Groupe label="Durée">
              <Liste value={form.duree} onChange={(e) => setForm({ ...form, duree: e.target.value })}>
                {[30, 45, 60, 90, 120, 180, 240].map((m) => (
                  <option key={m} value={m}>
                    {heures(m / 60)}
                  </option>
                ))}
              </Liste>
            </Groupe>
            <Groupe label="Mécanicien">
              <Liste value={form.mecanicien} onChange={(e) => setForm({ ...form, mecanicien: e.target.value })}>
                {reglages.mecaniciens.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </Liste>
            </Groupe>
          </div>
        </div>
      </Feuille>
    </ConteneurPage>
  );
}
