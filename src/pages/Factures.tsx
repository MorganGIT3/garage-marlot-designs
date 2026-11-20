// Factures en vocal : le mécano dit ce qu'il a fait, l'IA écrit la facture au tarif du garage
// et signale les oublis (« Tu as changé les disques : tu factures aussi les plaquettes ? »).

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { create } from "zustand";
import { CheckCheck, Download, FileText, Lightbulb, PenLine, Plus, Receipt, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import type { Intervention, Ligne } from "@shared/types.ts";
import { ConteneurPage, EntetePage } from "@/designs/actif";
import { Bouton } from "@/components/ui/bouton";
import { Liste } from "@/components/ui/champ";
import { Pastille } from "@/components/ui/divers";
import { AlerteErreur, BordIA, EtatIA } from "@/components/ia/ia";
import { Coche } from "@/components/anim/anim";
import { BoutonMicro } from "@/components/communs";
import { LigneDevis, TotauxDevis } from "@/components/devis/Lignes";
import { Plaque } from "@/components/vehicule/Plaque";
import { Silhouette } from "@/components/vehicule/Silhouette";
import { flux } from "@/lib/api";
import { useDictee } from "@/lib/dictee";
import { useIntervalle } from "@/lib/hooks";
import { dateCourte, euro, isoJourParis } from "@/lib/format";
import { totaux } from "@/lib/totaux";
import { documentFacture, prochainNumero } from "@/lib/documents";
import { genererPdf, partagerOuTelecharger } from "@/pdf";
import { cn, id } from "@/lib/utils";
import { useDonnees } from "@/store/donnees";

interface Oubli {
  id: string;
  message: string;
  lignes: Ligne[];
  statut: "ouvert" | "ajoute" | "ignore";
}

interface EtatFacture {
  vehiculeId: string | null;
  mecanicien: string | null;
  dictee: string;
  phase: "inactif" | "redaction" | "fini" | "erreur" | "validee";
  lignes: Ligne[];
  oublis: Oubli[];
  titre: string;
  erreur: unknown;
  interventionId: string | null;
  maj(p: Partial<EtatFacture>): void;
  ecrire(): Promise<void>;
  reinitialiser(): void;
}

let ctrl: AbortController | null = null;

const useFacture = create<EtatFacture>()((set, get) => ({
  vehiculeId: null,
  mecanicien: null,
  dictee: "",
  phase: "inactif",
  lignes: [],
  oublis: [],
  titre: "",
  erreur: null,
  interventionId: null,
  maj: (p) => set(p),
  reinitialiser() {
    ctrl?.abort();
    set({ dictee: "", phase: "inactif", lignes: [], oublis: [], titre: "", erreur: null, interventionId: null });
  },
  async ecrire() {
    const { vehiculeId, dictee, mecanicien } = get();
    const d = useDonnees.getState();
    const v = d.vehicules.find((x) => x.id === vehiculeId);
    const c = d.clients.find((x) => x.id === v?.client_id);
    if (!v || !c) return;
    ctrl?.abort();
    const controle = new AbortController();
    ctrl = controle;
    set({ phase: "redaction", lignes: [], oublis: [], titre: "", erreur: null, interventionId: null });
    try {
      await flux(
        "/ia/facture",
        {
          dictee,
          vehicule: { marque: v.marque, modele: v.modele, motorisation: v.motorisation, energie: v.energie, kilometrage: v.kilometrage },
          client: { prenom: c.prenom, nom: c.nom },
          mecanicien,
        },
        (ev, data) => {
          if (ev === "ligne") set((s) => ({ lignes: [...s.lignes, { ...(data as Ligne), id: id("l") }] }));
          else if (ev === "oubli")
            set((s) => ({
              oublis: [...s.oublis, { id: id("o"), message: data.message, lignes: (data.lignes as Ligne[]).map((l) => ({ ...l, id: id("l") })), statut: "ouvert" }],
            }));
          else if (ev === "titre") set({ titre: data.texte });
        },
        controle.signal,
      );
      if (!controle.signal.aborted) set({ phase: "fini" });
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      set({ phase: "erreur", erreur: e });
    }
  },
}));

function Chrono({ actif }: { actif: boolean }) {
  const [debut, setDebut] = useState<number | null>(null);
  const [s, setS] = useState(0);
  useEffect(() => {
    if (actif) {
      setDebut(Date.now());
      setS(0);
    } else setDebut(null);
  }, [actif]);
  useIntervalle(() => debut && setS(Math.floor((Date.now() - debut) / 1000)), actif ? 250 : null);
  return <span className="tabular">{`${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`}</span>;
}

export default function PageFactures() {
  const etat = useFacture();
  const { vehiculeId, mecanicien, dictee, phase, lignes, oublis, titre, erreur, maj, ecrire, reinitialiser } = etat;
  const atelier = useDonnees((s) => s.atelier);
  const vehicules = useDonnees((s) => s.vehicules);
  const clients = useDonnees((s) => s.clients);
  const interventions = useDonnees((s) => s.interventions);
  const reglages = useDonnees((s) => s.reglages);
  const enregistrer = useDonnees((s) => s.enregistrer);
  const voix = useDictee();
  const [pdfId, setPdfId] = useState<string | null>(null);

  const enCours = useMemo(() => atelier.filter((c) => c.etape !== "rendue" && c.etape !== "arrivee"), [atelier]);
  const vehicule = vehicules.find((v) => v.id === vehiculeId) ?? null;
  const client = clients.find((c) => c.id === vehicule?.client_id) ?? null;
  const carte = atelier.find((c) => c.vehicule_id === vehiculeId && c.etape !== "rendue") ?? null;

  useEffect(() => {
    if (!vehiculeId && enCours.length) {
      const prefere = enCours.find((c) => c.etape === "reparation") ?? enCours[0];
      maj({ vehiculeId: prefere.vehicule_id, mecanicien: prefere.mecanicien });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enCours.length]);

  useEffect(() => {
    if (voix.ecoute || voix.final) maj({ dictee: voix.texte });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voix.texte]);

  const recentes = useMemo(() => [...interventions].sort((a, b) => b.cree_le.localeCompare(a.cree_le)).slice(0, 8), [interventions]);

  const valider = () => {
    if (!vehicule || !client) return;
    const t = totaux(lignes, reglages.tva_pct);
    const auj = isoJourParis();
    const intervention: Intervention = {
      id: id("i"),
      vehicule_id: vehicule.id,
      client_id: client.id,
      date: auj,
      km: vehicule.kilometrage,
      titre: titre || "Travaux d'atelier",
      type: lignes.some((l) => l.tarif_id === "t-revision") ? "revision" : "reparation",
      lignes,
      total_ht: t.ht,
      total_ttc: t.ttc,
      mecanicien: mecanicien ?? carte?.mecanicien ?? "",
      facture_numero: prochainNumero("F", interventions.map((i) => i.facture_numero)),
      statut_facture: "emise",
      dictee,
      cree_le: new Date().toISOString(),
    };
    enregistrer("interventions", intervention);
    if (intervention.type === "revision") enregistrer("vehicules", { ...vehicule, date_derniere_revision: auj, km_derniere_revision: vehicule.kilometrage });
    if (carte) enregistrer("atelier", { ...carte, montant_estime_ttc: t.ttc, maj_le: new Date().toISOString() });
    maj({ phase: "validee", interventionId: intervention.id });
    toast.success(`Facture ${intervention.facture_numero} prête`, { description: `${euro(t.ttc)} TTC — ${client.prenom} ${client.nom}` });
  };

  const pdf = async (it: Intervention) => {
    setPdfId(it.id);
    try {
      const blob = await genererPdf(documentFacture(it, { clients, vehicules, reglages }));
      await partagerOuTelecharger(blob, `${it.facture_numero}.pdf`, `Facture ${it.facture_numero}`);
    } catch (e) {
      toast.error("PDF impossible", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setPdfId(null);
    }
  };

  const ouverts = oublis.filter((o) => o.statut === "ouvert");
  const interventionValidee = interventions.find((i) => i.id === etat.interventionId) ?? null;

  return (
    <ConteneurPage>
      <EntetePage
        titre="Factures en vocal"
        sousTitre="Dis ce que tu as fait : la facture s'écrit au tarif du garage, et l'IA repère les oublis."
        actions={
          phase !== "inactif" ? (
            <Bouton variante="fantome" taille="sm" onClick={reinitialiser}>
              <RotateCcw /> Nouvelle facture
            </Bouton>
          ) : null
        }
      />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          {/* Voiture */}
          <div className="carte p-4">
            <div className="mb-3 text-[13px] font-medium text-doux">Voiture</div>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sans-scrollbar">
              {enCours.map((c) => {
                const v = vehicules.find((x) => x.id === c.vehicule_id);
                if (!v) return null;
                const choisi = v.id === vehiculeId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => maj({ vehiculeId: v.id, mecanicien: c.mecanicien })}
                    className={cn(
                      "flex shrink-0 flex-col items-start gap-1.5 rounded-2xl border px-3 py-2.5 text-left transition-all",
                      choisi ? "border-bleu/70 bg-bleu/[0.08] lueur" : "border-ligne bg-carte-2 hover:border-ligne-2",
                    )}
                  >
                    <Silhouette carrosserie={v.carrosserie} couleur={v.couleur_hex} className="w-[86px]" />
                    <span className="text-[13px] font-semibold">
                      {v.marque} {v.modele}
                    </span>
                    <Plaque numero={v.immatriculation} departement={v.departement} taille="xs" />
                  </button>
                );
              })}
            </div>
            <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <Liste value={vehiculeId ?? ""} onChange={(e) => maj({ vehiculeId: e.target.value || null })} aria-label="Autre voiture">
                <option value="">Autre voiture…</option>
                {vehicules.map((v) => {
                  const c = clients.find((x) => x.id === v.client_id);
                  return (
                    <option key={v.id} value={v.id}>
                      {v.immatriculation} — {v.marque} {v.modele} ({c?.prenom} {c?.nom})
                    </option>
                  );
                })}
              </Liste>
              <Liste value={mecanicien ?? ""} onChange={(e) => maj({ mecanicien: e.target.value })} aria-label="Mécanicien" className="w-32">
                {reglages.mecaniciens.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </Liste>
            </div>
          </div>

          {/* Dictée */}
          <div className={cn("carte relative overflow-hidden p-5 text-center", voix.ecoute && "border-rouge/40")}>
            {voix.ecoute ? <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-rouge/[0.07] to-transparent" /> : null}
            <div className="relative">
              <div className="flex justify-center py-3">
                <BoutonMicro taille="xl" ecoute={voix.ecoute} surClic={() => (voix.ecoute ? voix.arreter() : voix.demarrer(dictee))} disabled={phase === "redaction"} />
              </div>
              <div className="mt-2 h-6 text-sm font-semibold">
                {voix.ecoute ? (
                  <span className="text-rouge-texte">
                    J'écoute… <Chrono actif={voix.ecoute} />
                  </span>
                ) : (
                  <span className="text-doux">Appuie et dis ce que tu as fait</span>
                )}
              </div>
              <div className="mt-3 min-h-[96px] rounded-2xl border border-ligne bg-champ p-3.5 text-left">
                {voix.ecoute ? (
                  <p className="text-[18px] font-medium leading-relaxed">
                    {voix.final}
                    {voix.provisoire ? <span className="text-doux"> {voix.provisoire}</span> : null}
                    <span className="curseur" />
                  </p>
                ) : (
                  <textarea
                    value={dictee}
                    onChange={(e) => maj({ dictee: e.target.value })}
                    rows={3}
                    placeholder="« Disques et plaquettes avant, vidange, une heure trente »"
                    className="w-full resize-none bg-transparent text-[18px] font-medium leading-relaxed outline-none placeholder:text-pale"
                  />
                )}
              </div>
              {voix.erreur ? <p className="mt-2 text-left text-sm text-ambre-texte">{voix.erreur}</p> : null}
              <Bouton
                variante="primaire"
                taille="xl"
                className="mt-4 w-full"
                disabled={!dictee.trim() || !vehicule || phase === "redaction"}
                onClick={() => {
                  voix.arreter();
                  void ecrire();
                }}
              >
                <PenLine /> Écrire la facture
              </Bouton>
            </div>
          </div>
        </div>

        {/* Facture */}
        <div className="space-y-4">
          <AnimatePresence>
            {ouverts.map((o) => (
              <motion.div
                key={o.id}
                layout
                initial={{ opacity: 0, y: -12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
                transition={{ type: "spring", stiffness: 380, damping: 26 }}
                className="flex items-start gap-3 rounded-2xl border border-ambre/35 bg-ambre/[0.08] p-3.5 lueur-ambre"
              >
                <Lightbulb className="mt-0.5 size-5 shrink-0 text-ambre" />
                <div className="min-w-0 flex-1">
                  <p className="text-[14.5px] font-semibold text-ambre-texte">{o.message}</p>
                  {o.lignes.length ? <p className="mt-0.5 text-xs text-ambre-texte/75">{o.lignes.map((l) => l.libelle).join(" + ")}</p> : null}
                  <div className="mt-2.5 flex gap-2">
                    <Bouton
                      variante="ambre"
                      taille="sm"
                      onClick={() => maj({ lignes: [...lignes, ...o.lignes], oublis: oublis.map((x) => (x.id === o.id ? { ...x, statut: "ajoute" } : x)) })}
                    >
                      <Plus /> Oui, ajouter
                    </Bouton>
                    <Bouton variante="fantome" taille="sm" onClick={() => maj({ oublis: oublis.map((x) => (x.id === o.id ? { ...x, statut: "ignore" } : x)) })}>
                      <X /> Non
                    </Bouton>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          <BordIA actif={phase === "redaction"} className="rounded-[var(--rayon-bloc,22px)]">
            <div className="carte p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold uppercase tracking-wide text-doux">Facture</div>
                  <div className="truncate text-[18px] font-bold">{titre || (phase === "inactif" ? "En attente de la dictée" : "…")}</div>
                  {vehicule && client ? (
                    <div className="mt-0.5 truncate text-[13px] text-doux">
                      {client.prenom} {client.nom} · {vehicule.marque} {vehicule.modele} · {vehicule.immatriculation}
                    </div>
                  ) : null}
                </div>
                {phase === "redaction" ? <EtatIA className="text-xs">L'IA écrit</EtatIA> : phase === "fini" || phase === "validee" ? <Coche /> : <Receipt className="size-5 text-pale" />}
              </div>

              <div className="mt-3 divide-y divide-ligne/60">
                <AnimatePresence initial={false}>
                  {lignes.map((l) => (
                    <LigneDevis
                      key={l.id}
                      ligne={l}
                      surPrix={l.prix_unitaire_ht === null && phase !== "validee" ? (p) => maj({ lignes: lignes.map((x) => (x.id === l.id ? { ...x, prix_unitaire_ht: p, source: "prix saisi" } : x)) }) : undefined}
                      surSupprimer={phase === "fini" ? () => maj({ lignes: lignes.filter((x) => x.id !== l.id) }) : undefined}
                    />
                  ))}
                </AnimatePresence>
                {phase === "redaction" && lignes.length === 0 ? (
                  <div className="space-y-2 py-2">
                    <div className="squelette h-11 rounded-xl" />
                    <div className="squelette h-11 rounded-xl opacity-60" />
                  </div>
                ) : null}
              </div>
              {lignes.length ? <TotauxDevis lignes={lignes} tva={reglages.tva_pct} className="mt-3" /> : null}

              {phase === "erreur" ? <AlerteErreur erreur={erreur} className="mt-3" surReessayer={() => void ecrire()} /> : null}

              {phase === "fini" && lignes.length > 0 ? (
                <Bouton variante="vert" taille="lg" className="mt-4 w-full" onClick={valider}>
                  <CheckCheck /> Valider la facture
                </Bouton>
              ) : null}
              {phase === "validee" && interventionValidee ? (
                <div className="mt-4 flex gap-2">
                  <div className="flex flex-1 items-center gap-2 rounded-xl border border-vert/30 bg-vert/[0.08] px-3 text-sm font-semibold text-vert-texte">
                    <FileText className="size-4" /> {interventionValidee.facture_numero}
                  </div>
                  <Bouton variante="primaire" taille="lg" chargement={pdfId === interventionValidee.id} onClick={() => void pdf(interventionValidee)}>
                    {pdfId !== interventionValidee.id ? <Download /> : null} PDF
                  </Bouton>
                </div>
              ) : null}
            </div>
          </BordIA>

          <div className="carte overflow-hidden">
            <div className="flex items-center justify-between border-b border-ligne px-4 py-3">
              <span className="font-semibold">Dernières factures</span>
              <Pastille>{interventions.length}</Pastille>
            </div>
            <div className="divide-y divide-ligne/60">
              {recentes.map((it) => {
                const v = vehicules.find((x) => x.id === it.vehicule_id);
                const c = clients.find((x) => x.id === it.client_id);
                return (
                  <button key={it.id} type="button" onClick={() => void pdf(it)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-carte-2">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14px] font-semibold">{it.titre}</div>
                      <div className="truncate text-xs text-doux">
                        {it.facture_numero} · {dateCourte(it.date)} · {c?.prenom} {c?.nom} · {v?.modele}
                      </div>
                    </div>
                    <span className="text-sm font-bold tabular">{euro(it.total_ttc)}</span>
                    {pdfId === it.id ? <span className="size-4 animate-spin rounded-full border-2 border-bleu border-t-transparent" /> : <Download className="size-4 text-pale" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </ConteneurPage>
  );
}
