// Devis en 2 versions côte à côte (pièce neuve / pièce d'occasion) et PDF au logo du garage.

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Check, Download, Leaf, Package, Save } from "lucide-react";
import { toast } from "sonner";
import type { Devis, VersionDevis } from "@shared/types.ts";
import { Feuille } from "@/components/ui/feuille";
import { Bouton } from "@/components/ui/bouton";
import { Liste } from "@/components/ui/champ";
import { Compteur } from "@/components/anim/anim";
import { Plaque } from "@/components/vehicule/Plaque";
import { euro, heures } from "@/lib/format";
import { totaux, versionsDepuisRecherche } from "@/lib/totaux";
import { documentDevis, prochainNumero } from "@/lib/documents";
import { genererPdf, partagerOuTelecharger } from "@/pdf";
import { cn, id } from "@/lib/utils";
import { useDonnees } from "@/store/donnees";
import { usePieces, vehiculeInfo } from "./etat";

function Colonne({ v, tva, mise, economie }: { v: VersionDevis; tva: number; mise: boolean; economie: number | null }) {
  const t = totaux(v.lignes, tva);
  const occasion = v.type === "occasion";
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 26, delay: occasion ? 0.12 : 0 }}
      className={cn(
        "relative flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-carte-2",
        occasion ? "border-vert/50 shadow-[0_12px_40px_-14px_rgba(34,197,94,0.55)]" : "border-ligne-2",
      )}
    >
      <div className={cn("px-3 py-2.5 sm:px-4", occasion ? "bg-vert/[0.12]" : "bg-texte/[0.03]")}>
        <div className={cn("flex items-center gap-1.5 text-[12.5px] font-semibold sm:text-sm", occasion ? "text-vert-texte" : "text-doux")}>
          {occasion ? <Leaf className="size-4" /> : <Package className="size-4" />}
          {v.nom}
        </div>
        <div className="mt-1 text-[22px] font-extrabold leading-none tabular sm:text-[28px]">{mise ? <Compteur valeur={t.ttc} duree={1.1} /> : euro(t.ttc)}</div>
        <div className="mt-0.5 text-[11px] text-doux">TTC</div>
      </div>
      <div className="flex-1 divide-y divide-ligne/70 px-3 sm:px-4">
        {v.lignes.map((l) => (
          <div key={l.id} className="py-2">
            <div className="text-[12px] font-medium leading-snug sm:text-[13px]">{l.libelle}</div>
            <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-doux sm:text-xs">
              <span className="truncate">{l.type === "mo" ? heures(l.quantite) : `× ${l.quantite}`}</span>
              <span className="font-semibold text-texte tabular">{l.prix_unitaire_ht === null ? "à chiffrer" : euro(l.prix_unitaire_ht * l.quantite)}</span>
            </div>
            {l.type === "piece" && l.source ? <div className="mt-0.5 truncate text-[10.5px] text-pale">{l.source}</div> : null}
          </div>
        ))}
      </div>
      <div className="border-t border-ligne px-3 py-2.5 text-[11.5px] sm:px-4 sm:text-[12.5px]">
        <div className="flex justify-between text-doux">
          <span>HT</span>
          <span className="tabular">{euro(t.ht)}</span>
        </div>
        <div className="flex justify-between text-doux">
          <span>TVA {tva} %</span>
          <span className="tabular">{euro(t.tva)}</span>
        </div>
        <div className="mt-1 flex justify-between font-bold">
          <span>TTC</span>
          <span className="tabular">{euro(t.ttc)}</span>
        </div>
      </div>
      {occasion && economie !== null && economie > 0 ? (
        <div className="bg-vert px-3 py-2 text-center text-[12px] font-bold text-sur-vert sm:text-[13px]">
          {euro(economie)} d'économie
        </div>
      ) : null}
    </motion.div>
  );
}

export function FeuilleDevis() {
  const { devisOuvert, definir, recherche, choix, mo, piece, vehiculeId, champs, devisId } = usePieces();
  const reglages = useDonnees((s) => s.reglages);
  const clients = useDonnees((s) => s.clients);
  const vehicules = useDonnees((s) => s.vehicules);
  const devisExistants = useDonnees((s) => s.devis);
  const enregistrer = useDonnees((s) => s.enregistrer);
  const res = recherche.resultat;
  const offre = res?.offres.find((o) => o.id === choix) ?? null;
  const vehicule = vehicules.find((v) => v.id === vehiculeId) ?? null;
  const [clientId, setClientId] = useState<string>(vehicule?.client_id ?? "");
  const [pdfEnCours, setPdfEnCours] = useState(false);

  const versions = useMemo(
    () => (res && offre ? versionsDepuisRecherche(piece.trim(), offre, res.neuf, mo, reglages) : []),
    [res, offre, piece, mo, reglages],
  );
  const neuf = versions.find((v) => v.type === "neuf");
  const occ = versions.find((v) => v.type === "occasion");
  const economie = neuf && occ ? totaux(neuf.lignes, reglages.tva_pct).ttc - totaux(occ.lignes, reglages.tva_pct).ttc : null;
  const clientChoisi = vehicule ? vehicule.client_id : clientId || null;

  const construire = (): Devis => {
    const existant = devisId ? devisExistants.find((x) => x.id === devisId) : null;
    return {
      id: existant?.id ?? id("d"),
      numero: existant?.numero ?? prochainNumero("D", devisExistants.map((x) => x.numero)),
      client_id: clientChoisi,
      vehicule_id: vehicule?.id ?? null,
      vehicule_info: vehicule ? null : vehiculeInfo(champs),
      statut: existant?.statut ?? "en_attente",
      source: "pieces",
      titre: `Remplacement : ${piece.trim().toLowerCase()}`,
      versions,
      validite_jours: reglages.validite_devis_jours,
      notes: null,
      recherche_id: recherche.id,
      cree_le: existant?.cree_le ?? new Date().toISOString(),
    };
  };

  const sauver = () => {
    const d = construire();
    enregistrer("devis", d);
    definir({ devisId: d.id });
    return d;
  };

  const pdf = async () => {
    setPdfEnCours(true);
    try {
      const d = sauver();
      const blob = await genererPdf(documentDevis(d, { clients, vehicules, reglages }));
      await partagerOuTelecharger(blob, `${d.numero}.pdf`, `Devis ${d.numero}`);
    } catch (e) {
      toast.error("PDF impossible", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setPdfEnCours(false);
    }
  };

  const plaque = vehicule?.immatriculation ?? champs.immatriculation?.valeur ?? null;
  const nomVehicule = vehicule ? `${vehicule.marque} ${vehicule.modele}` : `${champs.marque?.valeur ?? ""} ${champs.modele?.valeur ?? ""}`.trim();

  return (
    <Feuille
      ouvert={devisOuvert && versions.length > 0}
      surFermer={() => definir({ devisOuvert: false })}
      titre="Devis — neuf ou occasion"
      sousTitre={`Remplacement : ${piece.trim().toLowerCase()}`}
      large
      pied={
        <div className="flex gap-2">
          <Bouton taille="lg" className="flex-1" onClick={() => {
            const d = sauver();
            toast.success(`Devis ${d.numero} enregistré`, { description: "Il apparaît dans les devis en attente." });
          }}>
            {devisId ? <Check /> : <Save />} {devisId ? "Enregistré" : "Enregistrer"}
          </Bouton>
          <Bouton variante="primaire" taille="lg" className="flex-[1.4]" chargement={pdfEnCours} onClick={() => void pdf()}>
            {!pdfEnCours ? <Download /> : null} PDF du devis
          </Bouton>
        </div>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-ligne bg-carte-2 px-3 py-2.5">
        {plaque ? <Plaque numero={plaque} departement={vehicule?.departement} taille="sm" /> : null}
        <span className="text-sm font-semibold">{nomVehicule}</span>
        <span className="text-sm text-doux">·</span>
        {vehicule ? (
          <span className="text-sm text-doux">{clients.find((c) => c.id === vehicule.client_id)?.prenom} {clients.find((c) => c.id === vehicule.client_id)?.nom}</span>
        ) : (
          <div className="min-w-[180px] flex-1">
            <Liste value={clientId} onChange={(e) => setClientId(e.target.value)} className="h-9 text-sm">
              <option value="">Client de passage</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.prenom} {c.nom}
                </option>
              ))}
            </Liste>
          </div>
        )}
      </div>

      <div className={cn("grid gap-2.5 sm:gap-4", versions.length > 1 ? "grid-cols-2" : "grid-cols-1")}>
        {versions.map((v) => (
          <Colonne key={v.id} v={v} tva={reglages.tva_pct} mise={devisOuvert} economie={economie} />
        ))}
      </div>

      <p className="mt-4 rounded-2xl border border-ligne bg-carte-2 p-3 text-[11.5px] leading-relaxed text-doux">
        <span className="font-semibold text-texte">Pièces issues de l'économie circulaire. </span>
        {reglages.mention_occasion}
      </p>
      <p className="mt-2 text-[11px] text-pale">
        Prix des pièces : prix constaté en ligne (port compris) ramené en HT, plus la marge du garage ({reglages.marge_pieces_pct} %). Main-d'œuvre au taux de{" "}
        {euro(reglages.taux_horaire_ht)} HT de l'heure.
      </p>
    </Feuille>
  );
}
