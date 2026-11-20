// Clients et véhicules : fiche client, voitures, devis et historique des interventions.

import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, ChevronRight, Download, Mail, MapPin, PackageSearch, Phone, Search, UserPlus, Wrench, X } from "lucide-react";
import { toast } from "sonner";
import type { Client, Devis, Intervention, Vehicule } from "@shared/types.ts";
import { ConteneurPage, EntetePage } from "@/designs/actif";
import { Bouton } from "@/components/ui/bouton";
import { Groupe, Saisie, Zone } from "@/components/ui/champ";
import { Interrupteur, Pastille, Vide } from "@/components/ui/divers";
import { Feuille } from "@/components/ui/feuille";
import { Plaque } from "@/components/vehicule/Plaque";
import { Silhouette } from "@/components/vehicule/Silhouette";
import { dateCourte, euro, km, plaqueSaisie, plaqueValide, telephone } from "@/lib/format";
import { totalDevisTtc } from "@/lib/totaux";
import { devinerCarrosserie } from "@/lib/vehicules";
import { documentDevis, documentFacture } from "@/lib/documents";
import { genererPdf, partagerOuTelecharger } from "@/pdf";
import { cn, id, normaliserTexte } from "@/lib/utils";
import { useDonnees } from "@/store/donnees";
import { usePieces } from "./pieces/etat";

const TEINTES = ["#3b82f6", "#22c55e", "#f59e0b", "#a78bfa", "#ef4444", "#14b8a6", "#ec4899", "#eab308"];
const teinte = (s: string) => TEINTES[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % TEINTES.length];

const COULEURS_VOITURE: [string, string][] = [
  ["Blanc", "#EEF0F1"],
  ["Gris clair", "#A3A8AD"],
  ["Gris foncé", "#5E6267"],
  ["Noir", "#1D1F23"],
  ["Bleu", "#2D5FB0"],
  ["Rouge", "#B3261E"],
  ["Vert", "#3B6B4E"],
  ["Orange", "#E0661E"],
  ["Beige", "#C8B79A"],
];

const STATUT_DEVIS: Record<Devis["statut"], { libelle: string; ton: "neutre" | "ambre" | "vert" | "rouge" }> = {
  brouillon: { libelle: "Brouillon", ton: "neutre" },
  en_attente: { libelle: "En attente", ton: "ambre" },
  accepte: { libelle: "Accepté", ton: "vert" },
  refuse: { libelle: "Refusé", ton: "rouge" },
};

function Avatar({ c, taille = 40 }: { c: Client; taille?: number }) {
  return (
    <div
      className="grid shrink-0 place-items-center rounded-full font-bold text-white"
      style={{ width: taille, height: taille, fontSize: taille * 0.36, background: `linear-gradient(135deg, ${teinte(c.nom)}, ${teinte(c.prenom)}99)` }}
    >
      {c.prenom[0]}
      {c.nom[0]}
    </div>
  );
}

function CarteVehiculeClient({ v, interventions }: { v: Vehicule; interventions: Intervention[] }) {
  const navigate = useNavigate();
  const preparer = usePieces((s) => s.preparer);
  const nb = interventions.filter((i) => i.vehicule_id === v.id).length;
  return (
    <div className="carte p-4">
      <div className="flex items-center gap-3">
        <div className="grid h-14 w-[100px] shrink-0 place-items-center rounded-xl bg-gradient-to-b from-carte-3 to-carte-2">
          <Silhouette carrosserie={v.carrosserie} couleur={v.couleur_hex} className="w-[92px]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate font-bold">
            {v.marque} {v.modele}
          </div>
          <div className="truncate text-xs text-doux">
            {v.version} · {v.motorisation}
          </div>
          <Plaque numero={v.immatriculation} departement={v.departement} taille="sm" className="mt-1.5" />
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11.5px]">
        <div className="rounded-xl bg-carte-2 px-2 py-2">
          <div className="text-doux">Kilométrage</div>
          <div className="mt-0.5 font-semibold tabular">{km(v.kilometrage)}</div>
        </div>
        <div className="rounded-xl bg-carte-2 px-2 py-2">
          <div className="text-doux">Révision</div>
          <div className="mt-0.5 font-semibold tabular">{v.date_derniere_revision ? dateCourte(v.date_derniere_revision) : "—"}</div>
        </div>
        <div className="rounded-xl bg-carte-2 px-2 py-2">
          <div className="text-doux">Contrôle tech.</div>
          <div className="mt-0.5 font-semibold tabular">{v.date_dernier_ct ? dateCourte(v.date_dernier_ct) : "—"}</div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-xs text-pale">
          {nb} intervention{nb > 1 ? "s" : ""} · VIN {v.vin ?? "—"}
        </span>
        <Bouton
          taille="sm"
          onClick={() => {
            preparer(v.id, {}, "");
            navigate("/pieces");
          }}
        >
          <PackageSearch /> Chercher une pièce
        </Bouton>
      </div>
    </div>
  );
}

function Fiche({ client }: { client: Client }) {
  const { vehicules, interventions, devis, messages, reglages, clients, enregistrer } = useDonnees();
  const [pdf, setPdf] = useState<string | null>(null);
  const siens = vehicules.filter((v) => v.client_id === client.id);
  const histo = useMemo(() => interventions.filter((i) => i.client_id === client.id).sort((a, b) => b.date.localeCompare(a.date)), [interventions, client.id]);
  const sesDevis = useMemo(() => devis.filter((d) => d.client_id === client.id).sort((a, b) => b.cree_le.localeCompare(a.cree_le)), [devis, client.id]);
  const nbMessages = messages.filter((m) => m.client_id === client.id && m.canal !== "note").length;
  const total = histo.reduce((s, i) => s + i.total_ttc, 0);

  const ouvrirPdf = async (cle: string, faire: () => Promise<Blob>, nom: string) => {
    setPdf(cle);
    try {
      await partagerOuTelecharger(await faire(), nom, nom);
    } catch (e) {
      toast.error("PDF impossible", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setPdf(null);
    }
  };

  return (
    <motion.div key={client.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="space-y-4">
      <div className="carte p-5">
        <div className="flex items-center gap-4">
          <Avatar c={client} taille={56} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-xl font-extrabold">
              {client.prenom} {client.nom}
            </h2>
            <div className="text-sm text-doux">
              Client depuis {new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(new Date(client.cree_le))} · {euro(total)} TTC facturés
            </div>
          </div>
        </div>
        <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <a href={`tel:${client.telephone.replace(/\s/g, "")}`} className="flex items-center gap-2 rounded-xl bg-carte-2 px-3 py-2.5 hover:bg-carte-3">
            <Phone className="size-4 text-doux" /> {telephone(client.telephone)}
          </a>
          {client.email ? (
            <a href={`mailto:${client.email}`} className="flex items-center gap-2 truncate rounded-xl bg-carte-2 px-3 py-2.5 hover:bg-carte-3">
              <Mail className="size-4 shrink-0 text-doux" /> <span className="truncate">{client.email}</span>
            </a>
          ) : null}
          {client.adresse ? (
            <div className="flex items-center gap-2 rounded-xl bg-carte-2 px-3 py-2.5 sm:col-span-2">
              <MapPin className="size-4 shrink-0 text-doux" /> {client.adresse}, {client.code_postal} {client.ville}
            </div>
          ) : null}
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-ligne px-3 py-2.5">
          <div className="text-sm">
            <div className="font-semibold">SMS et rappels</div>
            <div className="text-xs text-doux">{client.sms_optout ? "Désinscrit (STOP)" : `${nbMessages} message${nbMessages > 1 ? "s" : ""} échangé${nbMessages > 1 ? "s" : ""}`}</div>
          </div>
          <Interrupteur coche={!client.sms_optout} surChange={(v) => enregistrer("clients", { ...client, sms_optout: !v })} label="Accepte les SMS" />
        </div>
        <Zone
          className="mt-3 min-h-0"
          rows={2}
          defaultValue={client.notes ?? ""}
          placeholder="Notes sur le client…"
          onBlur={(e) => enregistrer("clients", { ...client, notes: e.target.value.trim() || null })}
        />
      </div>

      <div className="grid gap-3 xl:grid-cols-2">
        {siens.map((v) => (
          <CarteVehiculeClient key={v.id} v={v} interventions={interventions} />
        ))}
      </div>

      {sesDevis.length ? (
        <div className="carte overflow-hidden">
          <div className="border-b border-ligne px-4 py-3 font-bold">Devis</div>
          <div className="divide-y divide-ligne/60">
            {sesDevis.map((d) => (
              <div key={d.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-semibold first-letter:uppercase">{d.titre}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-doux">
                    {d.numero} · {dateCourte(d.cree_le)}
                    <Pastille ton={STATUT_DEVIS[d.statut].ton}>{STATUT_DEVIS[d.statut].libelle}</Pastille>
                    {d.versions.length > 1 ? <Pastille ton="vert">neuf / occasion</Pastille> : null}
                  </div>
                </div>
                <span className="text-sm font-bold tabular">{euro(totalDevisTtc(d, reglages.tva_pct))}</span>
                {d.statut === "en_attente" ? (
                  <div className="flex gap-1">
                    <Bouton variante="fantome" taille="icone-sm" aria-label="Accepté" onClick={() => enregistrer("devis", { ...d, statut: "accepte" })}>
                      <Check className="text-vert" />
                    </Bouton>
                    <Bouton variante="fantome" taille="icone-sm" aria-label="Refusé" onClick={() => enregistrer("devis", { ...d, statut: "refuse" })}>
                      <X className="text-rouge" />
                    </Bouton>
                  </div>
                ) : null}
                <Bouton
                  variante="fantome"
                  taille="icone-sm"
                  aria-label="PDF du devis"
                  chargement={pdf === d.id}
                  onClick={() => void ouvrirPdf(d.id, () => genererPdf(documentDevis(d, { clients, vehicules, reglages })), `${d.numero}.pdf`)}
                >
                  {pdf !== d.id ? <Download /> : null}
                </Bouton>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="carte overflow-hidden">
        <div className="flex items-center justify-between border-b border-ligne px-4 py-3">
          <span className="font-bold">Historique des interventions</span>
          <span className="text-xs text-doux">{histo.length}</span>
        </div>
        <div className="relative px-4 py-2">
          <div className="absolute bottom-4 left-[27px] top-4 w-px bg-ligne" />
          {histo.map((i) => {
            const v = vehicules.find((x) => x.id === i.vehicule_id);
            return (
              <button
                key={i.id}
                type="button"
                onClick={() => void ouvrirPdf(i.id, () => genererPdf(documentFacture(i, { clients, vehicules, reglages })), `${i.facture_numero}.pdf`)}
                className="relative flex w-full items-start gap-3 rounded-xl py-2.5 pr-1 text-left transition-colors hover:bg-carte-2"
              >
                <span className="relative z-10 mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border border-ligne-2 bg-carte text-doux">
                  <Wrench className="size-3" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-semibold">{i.titre}</div>
                  <div className="truncate text-xs text-doux">
                    {dateCourte(i.date)} · {v?.modele} · {km(i.km)} · {i.mecanicien} · {i.facture_numero}
                  </div>
                </div>
                <span className="text-sm font-bold tabular">{euro(i.total_ttc)}</span>
                {pdf === i.id ? <span className="mt-1 size-4 animate-spin rounded-full border-2 border-bleu border-t-transparent" /> : <Download className="mt-0.5 size-4 text-pale" />}
              </button>
            );
          })}
          {histo.length === 0 ? <p className="py-6 text-center text-sm text-doux">Pas encore d'intervention.</p> : null}
        </div>
      </div>
    </motion.div>
  );
}

function NouveauClient({ ouvert, surFermer }: { ouvert: boolean; surFermer: (id?: string) => void }) {
  const enregistrer = useDonnees((s) => s.enregistrer);
  const [f, setF] = useState({ prenom: "", nom: "", telephone: "", email: "", plaque: "", marque: "", modele: "", couleur: 4 });
  const pret = f.prenom.trim() && f.nom.trim() && f.telephone.replace(/\D/g, "").length >= 10;
  const creer = () => {
    const c: Client = {
      id: id("c"),
      civilite: null,
      prenom: f.prenom.trim(),
      nom: f.nom.trim(),
      telephone: telephone(f.telephone),
      email: f.email.trim() || null,
      adresse: null,
      code_postal: null,
      ville: null,
      sms_optout: false,
      notes: null,
      cree_le: new Date().toISOString(),
    };
    enregistrer("clients", c);
    if (plaqueValide(f.plaque) && f.marque.trim() && f.modele.trim()) {
      const [nomCouleur, hex] = COULEURS_VOITURE[f.couleur];
      enregistrer("vehicules", {
        id: id("v"),
        client_id: c.id,
        marque: f.marque.trim(),
        modele: f.modele.trim(),
        version: null,
        motorisation: null,
        energie: null,
        couleur: nomCouleur,
        couleur_hex: hex,
        carrosserie: devinerCarrosserie(f.modele),
        immatriculation: f.plaque,
        departement: "94",
        vin: null,
        date_mise_circulation: null,
        kilometrage: 0,
        km_par_an: 13000,
        date_dernier_ct: null,
        date_derniere_revision: null,
        km_derniere_revision: null,
        photo_url: null,
        cree_le: new Date().toISOString(),
      });
    }
    setF({ prenom: "", nom: "", telephone: "", email: "", plaque: "", marque: "", modele: "", couleur: 4 });
    toast.success(`${c.prenom} ${c.nom} ajouté`);
    surFermer(c.id);
  };
  return (
    <Feuille
      ouvert={ouvert}
      surFermer={() => surFermer()}
      titre="Nouveau client"
      pied={
        <Bouton variante="primaire" taille="lg" className="w-full" disabled={!pret} onClick={creer}>
          <UserPlus /> Ajouter le client
        </Bouton>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Groupe label="Prénom">
          <Saisie value={f.prenom} onChange={(e) => setF({ ...f, prenom: e.target.value })} />
        </Groupe>
        <Groupe label="Nom">
          <Saisie value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} />
        </Groupe>
        <Groupe label="Téléphone portable">
          <Saisie type="tel" inputMode="tel" value={f.telephone} onChange={(e) => setF({ ...f, telephone: e.target.value })} placeholder="06 …" />
        </Groupe>
        <Groupe label="E-mail">
          <Saisie type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </Groupe>
      </div>
      <div className="mt-5 text-[13px] font-semibold text-doux">Voiture (facultatif)</div>
      <div className="mt-2 grid grid-cols-2 gap-3">
        <Groupe label="Plaque">
          <Saisie value={f.plaque} onChange={(e) => setF({ ...f, plaque: plaqueSaisie(e.target.value) })} placeholder="AB-123-CD" className="font-semibold uppercase" />
        </Groupe>
        <Groupe label="Marque">
          <Saisie value={f.marque} onChange={(e) => setF({ ...f, marque: e.target.value })} />
        </Groupe>
        <Groupe label="Modèle">
          <Saisie value={f.modele} onChange={(e) => setF({ ...f, modele: e.target.value })} />
        </Groupe>
        <Groupe label="Couleur">
          <div className="flex flex-wrap gap-1.5 pt-1">
            {COULEURS_VOITURE.map(([nom, hex], i) => (
              <button
                key={nom}
                type="button"
                title={nom}
                onClick={() => setF({ ...f, couleur: i })}
                className={cn("size-7 rounded-full ring-2 ring-offset-2 ring-offset-carte transition-all", f.couleur === i ? "ring-bleu" : "ring-transparent")}
                style={{ background: hex }}
              />
            ))}
          </div>
        </Groupe>
      </div>
    </Feuille>
  );
}

export default function PageClients() {
  const { id: idParam } = useParams();
  const navigate = useNavigate();
  const clients = useDonnees((s) => s.clients);
  const vehicules = useDonnees((s) => s.vehicules);
  const devis = useDonnees((s) => s.devis);
  const [q, setQ] = useState("");
  const [nouveau, setNouveau] = useState(false);

  const liste = useMemo(() => {
    const n = normaliserTexte(q).replace(/[-\s]/g, "");
    return [...clients]
      .sort((a, b) => a.nom.localeCompare(b.nom, "fr"))
      .filter((c) => {
        if (!n) return true;
        const plaques = vehicules.filter((v) => v.client_id === c.id).map((v) => `${v.immatriculation} ${v.marque} ${v.modele}`);
        return normaliserTexte(`${c.prenom}${c.nom}${c.nom}${c.prenom}${c.telephone}${plaques.join("")}`).replace(/[-\s]/g, "").includes(n);
      });
  }, [clients, vehicules, q]);

  const choisi = clients.find((c) => c.id === idParam) ?? null;

  return (
    <ConteneurPage large>
      <EntetePage
        titre="Clients et véhicules"
        sousTitre={`${clients.length} clients · ${vehicules.length} voitures`}
        actions={
          <Bouton variante="primaire" onClick={() => setNouveau(true)}>
            <UserPlus /> Nouveau client
          </Bouton>
        }
      />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
        <div className={cn("space-y-3", choisi && "hidden lg:block")}>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-pale" />
            <Saisie value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, téléphone ou plaque" className="h-12 pl-10" />
          </div>
          <div className="carte divide-y divide-ligne/60 overflow-hidden">
            {liste.map((c) => {
              const siens = vehicules.filter((v) => v.client_id === c.id);
              const attente = devis.filter((d) => d.client_id === c.id && d.statut === "en_attente").length;
              return (
                <Link
                  key={c.id}
                  to={`/clients/${c.id}`}
                  className={cn("flex items-center gap-3 px-3.5 py-3 transition-colors hover:bg-carte-2", choisi?.id === c.id && "bg-bleu/[0.08]")}
                >
                  <Avatar c={c} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-semibold">
                        {c.prenom} {c.nom}
                      </span>
                      {attente ? <Pastille ton="ambre">{attente} devis</Pastille> : null}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {siens.map((v) => (
                        <Plaque key={v.id} numero={v.immatriculation} departement={v.departement} taille="xs" />
                      ))}
                    </div>
                  </div>
                  <ChevronRight className="size-4 text-pale" />
                </Link>
              );
            })}
            {liste.length === 0 ? <Vide icone={<Search />} titre="Aucun résultat" texte="Essaie un nom, un numéro ou une plaque." /> : null}
          </div>
        </div>
        <div className={cn(!choisi && "hidden lg:block")}>
          <AnimatePresence mode="wait">
            {choisi ? (
              <div key={choisi.id}>
                <Bouton variante="fantome" taille="sm" className="mb-3 lg:hidden" onClick={() => navigate("/clients")}>
                  <ArrowLeft /> Tous les clients
                </Bouton>
                <Fiche client={choisi} />
              </div>
            ) : (
              <div className="carte">
                <Vide icone={<Search />} titre="Choisis un client" texte="Sa fiche, ses voitures, ses devis et tout l'historique s'affichent ici." />
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <NouveauClient
        ouvert={nouveau}
        surFermer={(nouvelId) => {
          setNouveau(false);
          if (nouvelId) navigate(`/clients/${nouvelId}`);
        }}
      />
    </ConteneurPage>
  );
}
