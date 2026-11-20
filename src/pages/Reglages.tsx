// Réglages : garage, taux horaire, marge, mentions du devis, modèles de messages, rappels, clés, documents de démo.

import { useMemo, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, ChevronDown, CircleDashed, Download, Expand, FileText, KeyRound, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import type { Etape, Garage, Tarif } from "@shared/types.ts";
import { ETAPES, ETAPE_LIBELLE } from "@shared/types.ts";
import { SPECIMEN_PV_VEHICULE } from "@shared/demo.ts";
import { ConteneurPage, EntetePage } from "@/designs/actif";
import { Bouton } from "@/components/ui/bouton";
import { Groupe, Saisie, Zone } from "@/components/ui/champ";
import { Interrupteur } from "@/components/ui/divers";
import { Feuille } from "@/components/ui/feuille";
import { euro } from "@/lib/format";
import { carteGriseSpecimen, pvSpecimen, telechargerSvgEnImage } from "@/lib/specimens";
import { cn } from "@/lib/utils";
import { useDonnees } from "@/store/donnees";
import { useSession } from "@/store/session";

function Section({ titre, sousTitre, children, id }: { titre: string; sousTitre?: string; children: ReactNode; id?: string }) {
  return (
    <motion.section id={id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="carte p-5">
      <h2 className="text-[17px] font-bold">{titre}</h2>
      {sousTitre ? <p className="mt-0.5 text-sm text-doux">{sousTitre}</p> : null}
      <div className="mt-4">{children}</div>
    </motion.section>
  );
}

function EtatCle({ ok, nom, detail, commande }: { ok: boolean; nom: string; detail: string; commande: string }) {
  return (
    <div className={cn("flex items-start gap-3 rounded-2xl border p-3", ok ? "border-vert/25 bg-vert/[0.05]" : "border-ambre/30 bg-ambre/[0.05]")}>
      {ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-vert" /> : <CircleDashed className="mt-0.5 size-5 shrink-0 text-ambre" />}
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold">{nom}</div>
        <div className="text-xs text-doux">{detail}</div>
        {!ok ? <code className="mt-1.5 block overflow-x-auto rounded-lg bg-texte/[0.07] px-2 py-1 text-[11.5px] text-doux">{commande}</code> : null}
      </div>
    </div>
  );
}

function Specimen({ titre, svg, nom }: { titre: string; svg: string; nom: string }) {
  const [grand, setGrand] = useState(false);
  const src = useMemo(() => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, [svg]);
  return (
    <div className="rounded-2xl border border-ligne bg-carte-2 p-3">
      <button type="button" onClick={() => setGrand(true)} className="block w-full overflow-hidden rounded-xl bg-white">
        <img src={src} alt={titre} className="h-40 w-full object-cover object-top" />
      </button>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-sm font-semibold">
          <FileText className="size-4 text-doux" /> {titre}
        </div>
        <div className="flex gap-1">
          <Bouton variante="fantome" taille="icone-sm" aria-label="Agrandir" onClick={() => setGrand(true)}>
            <Expand />
          </Bouton>
          <Bouton variante="fantome" taille="icone-sm" aria-label="Télécharger en image" onClick={() => telechargerSvgEnImage(svg, nom)}>
            <Download />
          </Bouton>
        </div>
      </div>
      <Feuille ouvert={grand} surFermer={() => setGrand(false)} titre={titre} sousTitre="Document fictif marqué SPÉCIMEN : affiche-le en plein écran et prends-le en photo." large>
        <img src={src} alt={titre} className="w-full rounded-xl bg-white" />
      </Feuille>
    </div>
  );
}

function Tarifs() {
  const tarifs = useDonnees((s) => s.tarifs);
  const reglages = useDonnees((s) => s.reglages);
  const enregistrer = useDonnees((s) => s.enregistrer);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const parCategorie = useMemo(() => {
    const m = new Map<string, Tarif[]>();
    for (const t of tarifs) m.set(t.categorie, [...(m.get(t.categorie) ?? []), t]);
    return [...m.entries()];
  }, [tarifs]);
  return (
    <div className="divide-y divide-ligne/60 overflow-hidden rounded-2xl border border-ligne">
      {parCategorie.map(([cat, liste]) => (
        <div key={cat}>
          <button type="button" onClick={() => setOuvert(ouvert === cat ? null : cat)} className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-carte-2">
            <span className="text-sm font-semibold">{cat}</span>
            <span className="flex items-center gap-2 text-xs text-doux">
              {liste.length} articles <ChevronDown className={cn("size-4 transition-transform", ouvert === cat && "rotate-180")} />
            </span>
          </button>
          {ouvert === cat ? (
            <div className="space-y-2 bg-carte-2/40 px-4 pb-4 pt-1">
              {liste.map((t) => (
                <div key={t.id} className="grid grid-cols-[minmax(0,1fr)_92px_72px] items-center gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-medium">{t.libelle}</div>
                    <div className="text-[11px] text-pale">vente {euro(t.prix_achat_ht * (1 + reglages.marge_pieces_pct / 100))} HT</div>
                  </div>
                  <Saisie
                    type="number"
                    inputMode="decimal"
                    defaultValue={t.prix_achat_ht}
                    aria-label={`Prix d'achat HT de ${t.libelle}`}
                    className="h-9 px-2 text-right text-sm"
                    onBlur={(e) => enregistrer("tarifs", { ...t, prix_achat_ht: Number(e.target.value) || 0 })}
                  />
                  <Saisie
                    type="number"
                    inputMode="decimal"
                    step={0.1}
                    defaultValue={t.temps_mo ?? ""}
                    placeholder="h"
                    aria-label={`Temps barème de ${t.libelle}`}
                    className="h-9 px-2 text-right text-sm"
                    onBlur={(e) => enregistrer("tarifs", { ...t, temps_mo: e.target.value ? Number(e.target.value) : null })}
                  />
                </div>
              ))}
              <p className="text-[11px] text-pale">Colonnes : prix d'achat HT · temps barème (heures).</p>
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export default function PageReglages() {
  const reglages = useDonnees((s) => s.reglages);
  const majReglages = useDonnees((s) => s.majReglages);
  const reinitialiser = useDonnees((s) => s.reinitialiser);
  const vehicules = useDonnees((s) => s.vehicules);
  const clients = useDonnees((s) => s.clients);
  const statut = useSession((s) => s.statut);
  const [confirmation, setConfirmation] = useState(false);
  const [reinit, setReinit] = useState(false);
  const g = reglages.garage;

  const majGarage = (cle: keyof Garage, valeur: string) => majReglages({ garage: { ...g, [cle]: valeur } });
  const nombreSur = (fn: (n: number) => void) => (e: React.FocusEvent<HTMLInputElement>) => {
    const n = Number(e.target.value.replace(",", "."));
    if (Number.isFinite(n) && n >= 0) fn(n);
  };

  const vPv = vehicules.find((v) => v.id === SPECIMEN_PV_VEHICULE) ?? null;
  const cPv = vPv ? clients.find((c) => c.id === vPv.client_id) ?? null : null;
  const svgCg = useMemo(() => carteGriseSpecimen(), []);
  const svgPv = useMemo(() => pvSpecimen(vPv, cPv), [vPv, cPv]);

  return (
    <ConteneurPage>
      <EntetePage titre="Réglages" sousTitre="Ce que tu changes ici s'applique tout de suite aux devis, factures et messages." />
      <div className="space-y-4">
        <Section titre="Clés et services" sousTitre="Les clés restent côté serveur (secrets Supabase) : le navigateur ne les voit jamais.">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <EtatCle ok={Boolean(statut?.pin)} nom="Code d'accès" detail="GARAGE_PIN — protège l'app et tes crédits" commande="npx supabase secrets set GARAGE_PIN=123456" />
            <EtatCle ok={Boolean(statut?.anthropic)} nom="IA (Anthropic)" detail="ANTHROPIC_API_KEY — Sonnet 5.5 et Haiku 5.5" commande="npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-…" />
            <EtatCle
              ok={Boolean(statut?.sms)}
              nom={`SMS${statut?.sms ? ` (${statut.sms === "twilio" ? "Twilio" : "Brevo"})` : ""}`}
              detail="BREVO_API_KEY, ou TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + TWILIO_FROM"
              commande="npx supabase secrets set BREVO_API_KEY=xkeysib-…"
            />
            <EtatCle ok={Boolean(statut?.entrant)} nom="Réponses des clients" detail="Webhook Twilio → fonction sms-entrant" commande="npx supabase secrets set TWILIO_AUTH_TOKEN=…" />
          </div>
        </Section>

        <Section titre="Le garage">
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["nom", "Nom"],
                ["slogan", "Slogan"],
                ["patron", "Patron"],
                ["telephone", "Téléphone"],
                ["adresse", "Adresse"],
                ["code_postal", "Code postal"],
                ["ville", "Ville"],
                ["email", "E-mail"],
                ["siret", "SIRET"],
                ["tva_intra", "N° TVA"],
              ] as [keyof Garage, string][]
            ).map(([cle, label]) => (
              <Groupe key={cle} label={label}>
                <Saisie defaultValue={g[cle]} onBlur={(e) => e.target.value !== g[cle] && majGarage(cle, e.target.value)} />
              </Groupe>
            ))}
            <Groupe label="Horaires" className="sm:col-span-2">
              <Saisie defaultValue={g.horaires} onBlur={(e) => majGarage("horaires", e.target.value)} />
            </Groupe>
          </div>
        </Section>

        <Section titre="Tarifs" sousTitre="Utilisés par l'IA pour les devis du CT et les factures en vocal.">
          <div className="grid grid-cols-3 gap-3">
            <Groupe label="Taux horaire HT">
              <Saisie type="number" inputMode="decimal" defaultValue={reglages.taux_horaire_ht} onBlur={nombreSur((n) => majReglages({ taux_horaire_ht: n }))} />
            </Groupe>
            <Groupe label="Marge pièces (%)">
              <Saisie type="number" inputMode="decimal" defaultValue={reglages.marge_pieces_pct} onBlur={nombreSur((n) => majReglages({ marge_pieces_pct: n }))} />
            </Groupe>
            <Groupe label="TVA (%)">
              <Saisie type="number" inputMode="decimal" defaultValue={reglages.tva_pct} onBlur={nombreSur((n) => majReglages({ tva_pct: n }))} />
            </Groupe>
          </div>
          <div className="mt-4">
            <div className="mb-2 text-[13px] font-medium text-doux">Liste de prix des pièces courantes</div>
            <Tarifs />
          </div>
        </Section>

        <Section titre="Mentions du devis">
          <div className="grid gap-3">
            <Groupe label="Validité du devis (jours)" className="max-w-[200px]">
              <Saisie type="number" defaultValue={reglages.validite_devis_jours} onBlur={nombreSur((n) => majReglages({ validite_devis_jours: Math.round(n) }))} />
            </Groupe>
            <Groupe label="Mentions générales">
              <Zone defaultValue={reglages.mentions_devis} rows={3} onBlur={(e) => majReglages({ mentions_devis: e.target.value })} />
            </Groupe>
            <Groupe label="Information sur les pièces issues de l'économie circulaire" aide="Imprimée sur chaque devis qui propose une pièce d'occasion.">
              <Zone defaultValue={reglages.mention_occasion} rows={6} onBlur={(e) => majReglages({ mention_occasion: e.target.value })} />
            </Groupe>
          </div>
        </Section>

        <Section titre="Messages aux clients" sousTitre="À chaque changement d'étape de l'atelier, l'IA écrit le SMS en suivant ta consigne.">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-ligne bg-carte-2 p-3">
            <div>
              <div className="text-sm font-semibold">Envoi automatique</div>
              <div className="text-xs text-doux">{reglages.envoi_auto ? "Les messages partent dès qu'ils sont écrits." : "Tu valides chaque message avant l'envoi."}</div>
            </div>
            <Interrupteur coche={reglages.envoi_auto} surChange={(v) => majReglages({ envoi_auto: v })} label="Envoi automatique" />
          </div>
          <Groupe label="Signature des SMS" className="mt-3">
            <Saisie defaultValue={reglages.signature_sms} onBlur={(e) => majReglages({ signature_sms: e.target.value })} />
          </Groupe>
          <div className="mt-4 space-y-3">
            {ETAPES.map((e: Etape) => (
              <div key={e} className="rounded-2xl border border-ligne p-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold">{ETAPE_LIBELLE[e]}</span>
                  <Interrupteur
                    coche={reglages.etapes_messages[e]}
                    surChange={(v) => majReglages({ etapes_messages: { ...reglages.etapes_messages, [e]: v } })}
                    label={`Prévenir le client à l'étape ${ETAPE_LIBELLE[e]}`}
                  />
                </div>
                {reglages.etapes_messages[e] ? (
                  <Zone
                    className="mt-2 min-h-0 text-sm"
                    rows={2}
                    defaultValue={reglages.modeles_messages[e]}
                    onBlur={(ev) => majReglages({ modeles_messages: { ...reglages.modeles_messages, [e]: ev.target.value } })}
                  />
                ) : null}
              </div>
            ))}
          </div>
        </Section>

        <Section titre="Rappels" sousTitre="Révision au premier des deux termes atteint. Contrôle technique : tous les 2 ans.">
          <div className="grid grid-cols-3 gap-3">
            <Groupe label="Révision (mois)">
              <Saisie type="number" defaultValue={reglages.regle_revision_mois} onBlur={nombreSur((n) => majReglages({ regle_revision_mois: Math.round(n) }))} />
            </Groupe>
            <Groupe label="Révision (km)">
              <Saisie type="number" defaultValue={reglages.regle_revision_km} onBlur={nombreSur((n) => majReglages({ regle_revision_km: Math.round(n) }))} />
            </Groupe>
            <Groupe label="Prévenir (jours avant)">
              <Saisie type="number" defaultValue={reglages.rappel_avance_jours} onBlur={nombreSur((n) => majReglages({ rappel_avance_jours: Math.round(n) }))} />
            </Groupe>
          </div>
          <Groupe label="Adresse publique de l'app" className="mt-3" aide="Pour les liens des SMS (photo, réservation). Vide = l'adresse actuelle du navigateur.">
            <Saisie defaultValue={reglages.url_publique} placeholder={window.location.origin} onBlur={(e) => majReglages({ url_publique: e.target.value.trim().replace(/\/+$/, "") })} />
          </Groupe>
        </Section>

        <Section titre="Documents de démo" sousTitre="Créés pour l'app, avec des informations inventées et la mention SPÉCIMEN : tu peux les filmer sans montrer les papiers d'un vrai client.">
          <div className="grid gap-3 sm:grid-cols-2">
            <Specimen titre="Carte grise SPÉCIMEN" svg={svgCg} nom="carte-grise-specimen.png" />
            <Specimen titre="PV de contrôle technique SPÉCIMEN" svg={svgPv} nom="pv-controle-technique-specimen.png" />
          </div>
        </Section>

        <Section titre="Données de démo" sousTitre="Remet 25 clients, 30 voitures, 2 ans d'historique, 8 voitures à l'atelier et 6 devis, datés par rapport à aujourd'hui.">
          {confirmation ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-rouge-texte">Tout effacer et recharger la démo ?</span>
              <Bouton
                variante="danger"
                chargement={reinit}
                onClick={async () => {
                  setReinit(true);
                  try {
                    await reinitialiser();
                    toast.success("Données de démo rechargées");
                  } catch (e) {
                    toast.error("Réinitialisation impossible", { description: e instanceof Error ? e.message : undefined });
                  } finally {
                    setReinit(false);
                    setConfirmation(false);
                  }
                }}
              >
                Oui, réinitialiser
              </Bouton>
              <Bouton variante="fantome" onClick={() => setConfirmation(false)}>
                Annuler
              </Bouton>
            </div>
          ) : (
            <Bouton variante="danger" onClick={() => setConfirmation(true)}>
              <RotateCcw /> Réinitialiser la démo
            </Bouton>
          )}
          <p className="mt-3 flex items-center gap-1.5 text-xs text-pale">
            <KeyRound className="size-3.5" /> Les numéros de démo sont dans la tranche réservée à la fiction (06 39 98…) : mets ton numéro sur un client pour recevoir les SMS.
          </p>
        </Section>
      </div>
    </ConteneurPage>
  );
}
