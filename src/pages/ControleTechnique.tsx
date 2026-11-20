// Contrôle technique : photo du PV → l'IA lit chaque défaut, sa gravité, la date limite de contre-visite,
// propose les réparations (pièces au tarif du garage, main-d'œuvre) et le devis se remplit ligne par ligne.

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { create } from "zustand";
import { CalendarClock, Camera, Download, FileText, Recycle, RotateCcw, Save, ScanLine } from "lucide-react";
import { toast } from "sonner";
import type { Devis, Ligne } from "@shared/types.ts";
import { SPECIMEN_PV_VEHICULE } from "@shared/demo.ts";
import { ConteneurPage, EntetePage } from "@/designs/actif";
import { Bouton } from "@/components/ui/bouton";
import { Pastille } from "@/components/ui/divers";
import { AlerteErreur, BordIA, EtatIA } from "@/components/ia/ia";
import { Coche, Compteur } from "@/components/anim/anim";
import { LigneDevis, TotauxDevis } from "@/components/devis/Lignes";
import { Plaque } from "@/components/vehicule/Plaque";
import { flux } from "@/lib/api";
import { choisirPhoto, preparerImage, svgVersImage, type ImagePrete } from "@/lib/image";
import { pvSpecimen } from "@/lib/specimens";
import { dateCourte, joursEntre } from "@/lib/format";
import { trouverParPlaque, nomClient } from "@/lib/vehicules";
import { documentDevis, prochainNumero } from "@/lib/documents";
import { genererPdf, partagerOuTelecharger } from "@/pdf";
import { cn, id } from "@/lib/utils";
import { useDonnees } from "@/store/donnees";
import { usePieces } from "./pieces/etat";

interface EnTetePv {
  centre: string | null;
  date_controle: string | null;
  resultat: "favorable" | "defavorable" | "critique" | null;
  date_limite_contre_visite: string | null;
  limite_calculee: boolean;
  immatriculation: string | null;
  vehicule: string | null;
  km: number | null;
}
interface Defaut {
  code: string;
  libelle: string;
  gravite: "mineure" | "majeure" | "critique";
  localisation: string | null;
}
type LigneCt = Ligne & { occasion_possible?: boolean };
interface Reparation {
  code: string;
  travaux: string;
  lignes: LigneCt[];
}

interface EtatCt {
  photo: string | null;
  statut: "inactif" | "en_cours" | "fini" | "erreur";
  erreur: unknown;
  pv: EnTetePv | null;
  defauts: Defaut[];
  reparations: Reparation[];
  devisId: string | null;
  lire(image: ImagePrete): Promise<void>;
  maj(p: Partial<EtatCt>): void;
  reinitialiser(): void;
}

let ctrl: AbortController | null = null;

const useCt = create<EtatCt>()((set) => ({
  photo: null,
  statut: "inactif",
  erreur: null,
  pv: null,
  defauts: [],
  reparations: [],
  devisId: null,
  maj: (p) => set(p),
  reinitialiser() {
    ctrl?.abort();
    set({ photo: null, statut: "inactif", erreur: null, pv: null, defauts: [], reparations: [], devisId: null });
  },
  async lire(image) {
    ctrl?.abort();
    const c = new AbortController();
    ctrl = c;
    set({ photo: image.dataUrl, statut: "en_cours", erreur: null, pv: null, defauts: [], reparations: [], devisId: null });
    try {
      await flux(
        "/ia/pv",
        { image: image.base64, media_type: image.mediaType },
        (ev, d) => {
          if (ev === "pv") set({ pv: d as EnTetePv });
          else if (ev === "defaut") set((s) => ({ defauts: [...s.defauts, d as Defaut] }));
          else if (ev === "reparation") {
            const r = d as Reparation;
            r.lignes = r.lignes.map((l) => ({ ...l, id: id("l") }));
            set((s) => ({ reparations: [...s.reparations, r] }));
          }
        },
        c.signal,
      );
      if (!c.signal.aborted) set({ statut: "fini" });
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      set({ statut: "erreur", erreur: e });
    }
  },
}));

const GRAVITE = {
  mineure: { ton: "ambre" as const, libelle: "Mineure" },
  majeure: { ton: "rouge" as const, libelle: "Majeure" },
  critique: { ton: "violet" as const, libelle: "Critique" },
};

function Depart() {
  const lire = useCt((s) => s.lire);
  const vehicules = useDonnees((s) => s.vehicules);
  const clients = useDonnees((s) => s.clients);
  const photo = async () => {
    const f = await choisirPhoto({ camera: true });
    if (f) void lire(await preparerImage(f));
  };
  const specimen = async () => {
    const v = vehicules.find((x) => x.id === SPECIMEN_PV_VEHICULE) ?? vehicules[0] ?? null;
    const c = v ? clients.find((x) => x.id === v.client_id) ?? null : null;
    void lire(await svgVersImage(pvSpecimen(v, c), 1568));
  };
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="carte relative overflow-hidden p-5 sm:p-7">
      <div className="halo pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-bleu/15 blur-3xl" />
      <div className="relative">
        <Pastille ton="bleu" point>
          Procès-verbal
        </Pastille>
        <h2 className="mt-4 text-[26px] font-extrabold leading-tight tracking-tight sm:text-[32px]">
          Photo du PV,
          <br />
          <span className="texte-degrade">devis prêt.</span>
        </h2>
        <p className="mt-2 max-w-lg text-[15px] text-doux">
          L'IA lit chaque défaillance, sa gravité et la date limite de contre-visite, puis chiffre les réparations au tarif du garage.
        </p>
        <Bouton variante="primaire" taille="xl" className="mt-6 h-16 w-full justify-start rounded-2xl px-5 sm:w-auto" onClick={() => void photo()}>
          <span className="grid size-9 place-items-center rounded-xl bg-sur-accent/15">
            <Camera />
          </span>
          Prendre le PV en photo
        </Bouton>
        <button type="button" onClick={() => void specimen()} className="mt-4 flex items-center gap-2 text-sm font-medium text-doux hover:text-texte">
          <FileText className="size-4" /> Utiliser le PV <span className="font-semibold text-rouge-texte">SPÉCIMEN</span> (démo)
        </button>
      </div>
    </motion.div>
  );
}

function BandeauPv() {
  const pv = useCt((s) => s.pv);
  const vehicules = useDonnees((s) => s.vehicules);
  const clients = useDonnees((s) => s.clients);
  if (!pv) return null;
  const v = pv.immatriculation ? trouverParPlaque(vehicules, pv.immatriculation) : null;
  const c = v ? clients.find((x) => x.id === v.client_id) : null;
  const jours = pv.date_limite_contre_visite ? joursEntre(new Date(), pv.date_limite_contre_visite) : null;
  const defavorable = pv.resultat && pv.resultat !== "favorable";
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      className={cn("carte overflow-hidden", defavorable ? "border-rouge/40" : "border-vert/40")}
    >
      <div className={cn("flex items-center justify-between gap-3 px-4 py-3", defavorable ? "bg-rouge/[0.09]" : "bg-vert/[0.09]")}>
        <div>
          <div className={cn("text-xs font-semibold uppercase tracking-wide", defavorable ? "text-rouge-texte" : "text-vert-texte")}>Résultat</div>
          <div className="text-lg font-extrabold">{pv.resultat === "favorable" ? "Favorable" : pv.resultat === "critique" ? "Défavorable — critique" : "Défavorable"}</div>
        </div>
        {jours !== null ? (
          <div className="text-right">
            <div className="text-xs font-semibold text-doux">Contre-visite</div>
            <div className="text-[28px] font-black leading-none tabular">
              J−<Compteur valeur={Math.max(0, jours)} format={(n) => String(Math.round(n))} duree={1} />
            </div>
          </div>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 py-3 text-sm">
        <div>
          <div className="text-xs text-doux">À faire avant le</div>
          <div className="flex items-center gap-1.5 font-semibold">
            <CalendarClock className="size-4 text-ambre" />
            {pv.date_limite_contre_visite ? dateCourte(pv.date_limite_contre_visite) : "—"}
          </div>
          {pv.limite_calculee ? <div className="text-[11px] text-pale">calculée : contrôle + 2 mois</div> : null}
        </div>
        <div>
          <div className="text-xs text-doux">Contrôle du</div>
          <div className="font-semibold">{pv.date_controle ? dateCourte(pv.date_controle) : "—"}</div>
          {pv.km ? <div className="text-[11px] text-pale">{pv.km.toLocaleString("fr-FR")} km</div> : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-ligne px-4 py-3 text-sm">
        {pv.immatriculation ? <Plaque numero={pv.immatriculation} departement={v?.departement} taille="sm" /> : null}
        <span className="font-semibold">{pv.vehicule}</span>
        {c ? <span className="text-doux">· {nomClient(c)}</span> : <span className="text-pale">· voiture pas encore dans les fiches</span>}
      </div>
    </motion.div>
  );
}

function Defauts() {
  const defauts = useCt((s) => s.defauts);
  const statut = useCt((s) => s.statut);
  if (!defauts.length && statut !== "en_cours") return null;
  return (
    <div className="carte p-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-bold">Défaillances relevées</h3>
        <span className="text-xs text-doux tabular">{defauts.length}</span>
      </div>
      <div className="divide-y divide-ligne/60">
        <AnimatePresence initial={false}>
          {defauts.map((d, i) => (
            <motion.div
              key={`${d.code}-${i}`}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className="flex items-start gap-3 py-2.5"
            >
              <Pastille ton={GRAVITE[d.gravite].ton} className="mt-0.5 w-[78px] justify-center">
                {GRAVITE[d.gravite].libelle}
              </Pastille>
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-medium leading-snug">{d.libelle}</div>
                <div className="text-xs text-pale">
                  <span className="font-mono">{d.code}</span>
                  {d.localisation ? ` · ${d.localisation}` : ""}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {statut === "en_cours" && defauts.length === 0 ? <div className="squelette my-2 h-10 rounded-xl" /> : null}
      </div>
    </div>
  );
}

function DevisCt() {
  const { reparations, statut, pv, devisId, maj } = useCt();
  const navigate = useNavigate();
  const preparer = usePieces((s) => s.preparer);
  const reglages = useDonnees((s) => s.reglages);
  const vehicules = useDonnees((s) => s.vehicules);
  const clients = useDonnees((s) => s.clients);
  const devisExistants = useDonnees((s) => s.devis);
  const enregistrer = useDonnees((s) => s.enregistrer);
  const [pdfEnCours, setPdfEnCours] = useState(false);
  const toutes = useMemo(() => reparations.flatMap((r) => r.lignes), [reparations]);
  const v = pv?.immatriculation ? trouverParPlaque(vehicules, pv.immatriculation) : null;

  const majLigne = (ligneId: string, prix: number | null) =>
    maj({ reparations: reparations.map((r) => ({ ...r, lignes: r.lignes.map((l) => (l.id === ligneId ? { ...l, prix_unitaire_ht: prix, source: prix === null ? l.source : "prix saisi" } : l)) })) });
  const retirer = (ligneId: string) => maj({ reparations: reparations.map((r) => ({ ...r, lignes: r.lignes.filter((l) => l.id !== ligneId) })).filter((r) => r.lignes.length) });

  const construire = (): Devis => {
    const existant = devisId ? devisExistants.find((d) => d.id === devisId) : null;
    return {
      id: existant?.id ?? id("d"),
      numero: existant?.numero ?? prochainNumero("D", devisExistants.map((d) => d.numero)),
      client_id: v?.client_id ?? null,
      vehicule_id: v?.id ?? null,
      vehicule_info: v ? null : { immatriculation: pv?.immatriculation ?? null, marque: pv?.vehicule ?? null },
      statut: "en_attente",
      source: "ct",
      titre: `Réparations pour la contre-visite${pv?.date_limite_contre_visite ? ` (avant le ${dateCourte(pv.date_limite_contre_visite)})` : ""}`,
      versions: [{ id: id("v"), nom: "Devis", type: "standard", lignes: toutes.map(({ occasion_possible: _o, ...l }) => l) }],
      validite_jours: reglages.validite_devis_jours,
      notes: null,
      recherche_id: null,
      cree_le: existant?.cree_le ?? new Date().toISOString(),
    };
  };
  const sauver = () => {
    const d = construire();
    enregistrer("devis", d);
    maj({ devisId: d.id });
    return d;
  };
  const pdf = async () => {
    setPdfEnCours(true);
    try {
      const d = sauver();
      await partagerOuTelecharger(await genererPdf(documentDevis(d, { clients, vehicules, reglages })), `${d.numero}.pdf`, `Devis ${d.numero}`);
    } catch (e) {
      toast.error("PDF impossible", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setPdfEnCours(false);
    }
  };

  return (
    <BordIA actif={statut === "en_cours"} className="rounded-[var(--rayon-bloc,22px)]">
      <div className="carte p-4 sm:p-5">
        <div className="mb-1 flex items-center justify-between gap-2">
          <h3 className="text-[17px] font-bold">Devis de contre-visite</h3>
          {statut === "en_cours" ? <EtatIA className="text-xs">L'IA chiffre</EtatIA> : statut === "fini" ? <Coche taille={22} /> : null}
        </div>
        {reparations.length === 0 && statut === "en_cours" ? (
          <div className="space-y-2 py-3">
            <div className="squelette h-12 rounded-xl" />
            <div className="squelette h-12 rounded-xl opacity-70" />
          </div>
        ) : null}
        <AnimatePresence initial={false}>
          {reparations.map((r, i) => (
            <motion.div key={`${r.code}-${i}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-3">
              <div className="flex items-baseline justify-between gap-2 border-b border-ligne pb-1.5">
                <div className="text-[13px] font-semibold text-bleu-clair">{r.travaux}</div>
                <span className="shrink-0 font-mono text-[11px] text-pale">{r.code}</span>
              </div>
              <div className="divide-y divide-ligne/50">
                <AnimatePresence initial={false}>
                  {r.lignes.map((l) => (
                    <LigneDevis
                      key={l.id}
                      ligne={l}
                      surPrix={l.prix_unitaire_ht === null ? (p) => majLigne(l.id, p) : undefined}
                      surSupprimer={statut !== "en_cours" ? () => retirer(l.id) : undefined}
                      action={
                        l.type === "piece" && l.occasion_possible ? (
                          <button
                            type="button"
                            onClick={() => {
                              preparer(v?.id ?? null, { immatriculation: pv?.immatriculation ?? null, marque: pv?.vehicule ?? null }, l.libelle);
                              navigate("/pieces");
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-vert/30 bg-vert/[0.08] px-2.5 py-1 text-xs font-semibold text-vert-texte transition-colors hover:bg-vert/15"
                          >
                            <Recycle className="size-3.5" /> Chercher en occasion
                          </button>
                        ) : null
                      }
                    />
                  ))}
                </AnimatePresence>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {toutes.length > 0 ? <TotauxDevis lignes={toutes} tva={reglages.tva_pct} className="mt-4" /> : null}
        {statut === "fini" && toutes.length > 0 ? (
          <div className="mt-4 flex gap-2">
            <Bouton taille="lg" className="flex-1" onClick={() => toast.success(`Devis ${sauver().numero} enregistré`)}>
              <Save /> {devisId ? "Mettre à jour" : "Enregistrer"}
            </Bouton>
            <Bouton variante="primaire" taille="lg" className="flex-[1.3]" chargement={pdfEnCours} onClick={() => void pdf()}>
              {!pdfEnCours ? <Download /> : null} PDF
            </Bouton>
          </div>
        ) : null}
      </div>
    </BordIA>
  );
}

export default function PageControleTechnique() {
  const { photo, statut, erreur, reinitialiser } = useCt();
  return (
    <ConteneurPage>
      <EntetePage
        titre="Contrôle technique"
        sousTitre="Le PV en photo : défaillances, date limite de contre-visite et devis des réparations."
        actions={
          statut !== "inactif" ? (
            <Bouton variante="fantome" taille="sm" onClick={reinitialiser}>
              <RotateCcw /> Nouveau PV
            </Bouton>
          ) : null
        }
      />
      {statut === "inactif" ? (
        <Depart />
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <div className="space-y-4">
            {photo ? (
              <BordIA actif={statut === "en_cours"} className="rounded-[var(--rayon-bloc,22px)]">
                <div className="carte overflow-hidden p-2">
                  <div className="relative overflow-hidden rounded-2xl bg-white">
                    <img src={photo} alt="Procès-verbal" className={cn("max-h-[300px] w-full object-cover object-top transition-[filter] duration-700 lg:max-h-[420px]", statut === "en_cours" && "brightness-[0.8]")} />
                    {statut === "en_cours" ? (
                      <div className="halo pointer-events-none absolute inset-0">
                        <div className="ligne-balayage absolute inset-x-0 top-0 h-[10%] bg-gradient-to-b from-transparent via-bleu/50 to-transparent shadow-[0_0_30px_var(--ombre-accent)]" />
                      </div>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between px-2 pb-1 pt-3">
                    {statut === "en_cours" ? (
                      <EtatIA>L'IA lit le procès-verbal</EtatIA>
                    ) : statut === "fini" ? (
                      <span className="flex items-center gap-2 text-sm font-semibold text-vert-texte">
                        <Coche taille={20} /> PV lu et chiffré
                      </span>
                    ) : (
                      <span className="text-sm text-doux">Procès-verbal</span>
                    )}
                    <span className="flex items-center gap-1 text-xs text-pale">
                      <ScanLine className="size-3.5" /> Lecture automatique
                    </span>
                  </div>
                </div>
              </BordIA>
            ) : null}
            {statut === "erreur" ? <AlerteErreur erreur={erreur} surReessayer={reinitialiser} /> : null}
            <BandeauPv />
            <Defauts />
          </div>
          {statut !== "erreur" ? <DevisCt /> : null}
        </div>
      )}
    </ConteneurPage>
  );
}
