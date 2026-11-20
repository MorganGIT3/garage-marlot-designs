// Rappels : révisions et contrôles techniques qui arrivent (historique + règle du garage).
// L'IA écrit chaque rappel, le patron valide, il part en SMS avec un lien pour réserver et « STOP ».

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BellRing, CalendarCheck2, Check, MessageCircle, PenLine, Send, Undo2, X } from "lucide-react";
import { toast } from "sonner";
import type { Rappel } from "@shared/types.ts";
import { ConteneurPage, EntetePage } from "@/designs/actif";
import { Bouton } from "@/components/ui/bouton";
import { Pastille, Vide } from "@/components/ui/divers";
import { BordIA, EtatIA, AlerteErreur } from "@/components/ia/ia";
import { Cascade, Element } from "@/components/anim/anim";
import { Plaque } from "@/components/vehicule/Plaque";
import { Silhouette } from "@/components/vehicule/Silhouette";
import { flux } from "@/lib/api";
import { dateCourte, dateMoyenne, nombre } from "@/lib/format";
import { calculerEcheances, rappelAFaire, type Echeance } from "@/lib/rappels";
import { composerRappel, envoyerSms, lienLocal, lienWhatsapp, messageErreur, urlPublique } from "@/lib/messagerie";
import { cn, id, jeton } from "@/lib/utils";
import { useDonnees } from "@/store/donnees";
import { useSession } from "@/store/session";

function delai(jours: number): { texte: string; ton: "rouge" | "ambre" | "bleu" } {
  if (jours < 0) return { texte: `en retard de ${-jours} j`, ton: "rouge" };
  if (jours === 0) return { texte: "aujourd'hui", ton: "rouge" };
  if (jours <= 15) return { texte: `dans ${jours} j`, ton: "ambre" };
  return { texte: `dans ${jours} j`, ton: "bleu" };
}

function CarteRappel({
  e,
  enEcriture,
  texteFlux,
  valide,
  surValider,
  surIgnorer,
  envoiEnCours,
  surWhatsapp,
}: {
  e: Echeance;
  enEcriture: boolean;
  texteFlux: string;
  valide: boolean;
  surValider: () => void;
  surIgnorer: () => void;
  envoiEnCours: boolean;
  surWhatsapp: () => void;
}) {
  const reglages = useDonnees((s) => s.reglages);
  const base = urlPublique(reglages.url_publique);
  const d = delai(e.joursRestants);
  const r = e.rappel;
  const texte = r?.texte ?? (enEcriture ? texteFlux : "");
  const statut = r?.statut;

  return (
    <BordIA actif={enEcriture} className="rounded-[var(--rayon-bloc,22px)]">
      <motion.div layout className={cn("carte p-4", valide && statut === "a_valider" && "border-vert/45")}>
        <div className="flex items-start gap-3">
          <div className="grid h-12 w-[84px] shrink-0 place-items-center rounded-xl bg-gradient-to-b from-carte-3 to-carte-2">
            <Silhouette carrosserie={e.vehicule.carrosserie} couleur={e.vehicule.couleur_hex} className="w-[76px]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <span className="truncate text-[15px] font-bold">
                {e.client.prenom} {e.client.nom}
              </span>
              <Pastille ton={d.ton} className="shrink-0">
                {d.texte}
              </Pastille>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[13px] text-doux">
              <Pastille ton={e.motif === "ct" ? "violet" : "bleu"}>{e.motif === "ct" ? "Contrôle technique" : "Révision"}</Pastille>
              <span className="truncate">
                {e.vehicule.marque} {e.vehicule.modele}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-xs text-pale">
              <Plaque numero={e.vehicule.immatriculation} departement={e.vehicule.departement} taille="xs" />
              échéance {dateCourte(e.echeance)}
            </div>
          </div>
        </div>
        <p className="mt-3 text-[12.5px] leading-relaxed text-doux">{e.raison}</p>

        {texte ? (
          <div className="mt-3 rounded-2xl rounded-br-md bg-[#0A84FF]/95 px-3.5 py-2.5 text-[14px] leading-snug text-white">
            <span className={cn("whitespace-pre-wrap", enEcriture && !r && "curseur [&::after]:!bg-white")}>{texte}</span>
            {r ? (
              <span className="mt-1 block whitespace-pre-wrap text-white/75">
                {`Réserver : ${base}/r/${r.jeton}\nRépondez STOP pour ne plus recevoir nos rappels.`}
              </span>
            ) : null}
          </div>
        ) : enEcriture ? (
          <div className="squelette mt-3 h-16 rounded-2xl" />
        ) : null}

        {r && statut === "a_valider" ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Bouton variante={valide ? "vert" : "secondaire"} taille="sm" onClick={surValider}>
              {valide ? <Check /> : null} {valide ? "Validé" : "Valider"}
            </Bouton>
            <Bouton variante="fantome" taille="sm" onClick={surWhatsapp}>
              <MessageCircle /> WhatsApp
            </Bouton>
            <Bouton variante="fantome" taille="sm" onClick={surIgnorer} className="ml-auto">
              <X /> Ignorer
            </Bouton>
          </div>
        ) : null}
        {r && statut === "echec" ? <p className="mt-2 text-xs text-rouge-texte">Échec de l'envoi : {r.erreur}</p> : null}
        {envoiEnCours ? <EtatIA className="mt-2 text-xs">Envoi du SMS</EtatIA> : null}
      </motion.div>
    </BordIA>
  );
}

export default function PageRappels() {
  const donnees = useDonnees();
  const { vehicules, clients, rappels, atelier, reglages, enregistrer } = donnees;
  const statut = useSession((s) => s.statut);
  const base = urlPublique(reglages.url_publique);
  const echeances = useMemo(() => calculerEcheances({ vehicules, clients, rappels, atelier, reglages }), [vehicules, clients, rappels, atelier, reglages]);
  const aFaire = echeances.filter(rappelAFaire);
  const faits = echeances.filter((e) => e.rappel && (e.rappel.statut === "envoye" || e.rappel.statut === "reserve"));
  const desinscrits = echeances.filter((e) => e.client.sms_optout);

  const [ecriture, setEcriture] = useState<{ cle: string | null; texte: string; actif: boolean; erreur: unknown }>({ cle: null, texte: "", actif: false, erreur: null });
  const [valides, setValides] = useState<Set<string>>(new Set());
  const [envoi, setEnvoi] = useState<string | null>(null);
  const smsActif = Boolean(statut?.sms);

  const ecrireTout = async () => {
    const cibles = aFaire.filter((e) => !e.rappel);
    setEcriture({ cle: null, texte: "", actif: true, erreur: null });
    try {
      for (const e of cibles) {
        let texte = "";
        setEcriture({ cle: e.cle, texte: "", actif: true, erreur: null });
        await flux(
          "/ia/rappel",
          {
            client: { civilite: e.client.civilite, prenom: e.client.prenom, nom: e.client.nom },
            vehicule: { marque: e.vehicule.marque, modele: e.vehicule.modele, immatriculation: e.vehicule.immatriculation },
            motif: e.motif,
            echeance: dateMoyenne(e.echeance),
            raison: e.raison,
          },
          (ev, d) => {
            if (ev === "texte") {
              texte += d.t;
              setEcriture((s) => ({ ...s, texte }));
            } else if (ev === "resultat") texte = d.texte;
          },
        );
        const r: Rappel = {
          id: id("rp"),
          client_id: e.client.id,
          vehicule_id: e.vehicule.id,
          motif: e.motif,
          echeance: e.echeance,
          raison: e.raison,
          texte: texte.trim(),
          statut: "a_valider",
          jeton: jeton(),
          canal: null,
          envoye_le: null,
          erreur: null,
          cree_le: new Date().toISOString(),
        };
        enregistrer("rappels", r);
      }
      setEcriture({ cle: null, texte: "", actif: false, erreur: null });
    } catch (err) {
      setEcriture({ cle: null, texte: "", actif: false, erreur: err });
    }
  };

  const envoyerValides = async () => {
    const liste = aFaire.filter((e) => e.rappel && valides.has(e.rappel.id));
    let ok = 0;
    for (const e of liste) {
      const r = e.rappel!;
      setEnvoi(r.id);
      try {
        const res = await envoyerSms({ telephone: e.client.telephone, texte: composerRappel(r.texte ?? "", `${base}/r/${r.jeton}`), rappel_id: r.id });
        enregistrer("rappels", { ...r, statut: "envoye", canal: "sms", envoye_le: res.envoye_le, erreur: null });
        ok++;
      } catch (err) {
        enregistrer("rappels", { ...r, statut: "echec", erreur: messageErreur(err) });
        toast.error(`Rappel non envoyé à ${e.client.prenom}`, { description: messageErreur(err) });
      }
    }
    setEnvoi(null);
    setValides(new Set());
    if (ok) toast.success(`${ok} rappel${ok > 1 ? "s" : ""} envoyé${ok > 1 ? "s" : ""}`);
  };

  const sansTexte = aFaire.filter((e) => !e.rappel).length;
  const aValider = aFaire.filter((e) => e.rappel?.statut === "a_valider" || e.rappel?.statut === "echec");
  const nbValides = aValider.filter((e) => valides.has(e.rappel!.id)).length;

  return (
    <ConteneurPage>
      <EntetePage
        titre="Rappels"
        sousTitre={`Révision tous les ${reglages.regle_revision_mois} mois ou ${nombre(reglages.regle_revision_km)} km, contrôle technique tous les 2 ans. On prévient ${reglages.rappel_avance_jours} jours avant.`}
        actions={
          sansTexte > 0 ? (
            <Bouton variante="primaire" chargement={ecriture.actif} onClick={() => void ecrireTout()}>
              {!ecriture.actif ? <PenLine /> : null} Écrire les {sansTexte} rappels
            </Bouton>
          ) : null
        }
      />

      <div className="mb-4 grid grid-cols-3 gap-2.5">
        {[
          { n: aFaire.length, l: "à prévenir", c: "text-ambre" },
          { n: faits.length, l: "déjà prévenus", c: "text-vert-texte" },
          { n: desinscrits.length, l: "désinscrits (STOP)", c: "text-doux" },
        ].map((x) => (
          <div key={x.l} className="carte px-3 py-3">
            <div className={cn("text-[26px] font-extrabold leading-none tabular", x.c)}>{x.n}</div>
            <div className="mt-1 text-xs text-doux">{x.l}</div>
          </div>
        ))}
      </div>

      {ecriture.erreur ? <AlerteErreur erreur={ecriture.erreur} className="mb-4" surReessayer={() => void ecrireTout()} /> : null}
      {lienLocal(base) && aValider.length > 0 ? (
        <p className="mb-3 text-xs text-ambre-texte">Le lien de réservation pointe vers {base} : déploie l'app (ou règle l'URL publique) pour que les clients puissent l'ouvrir.</p>
      ) : null}

      {aFaire.length === 0 ? (
        <div className="carte">
          <Vide icone={<BellRing />} titre="Aucun rappel à faire" texte="Toutes les voitures sont à jour pour les prochaines semaines." />
        </div>
      ) : (
        <Cascade className="space-y-3">
          {aFaire.map((e) => (
            <Element key={e.cle}>
              <CarteRappel
                e={e}
                enEcriture={ecriture.cle === e.cle}
                texteFlux={ecriture.texte}
                valide={Boolean(e.rappel && valides.has(e.rappel.id))}
                surValider={() =>
                  setValides((s) => {
                    const n = new Set(s);
                    if (e.rappel) {
                      if (n.has(e.rappel.id)) n.delete(e.rappel.id);
                      else n.add(e.rappel.id);
                    }
                    return n;
                  })
                }
                surIgnorer={() => e.rappel && enregistrer("rappels", { ...e.rappel, statut: "ignore" })}
                envoiEnCours={envoi === e.rappel?.id}
                surWhatsapp={() => {
                  if (!e.rappel) return;
                  window.open(lienWhatsapp(e.client.telephone, composerRappel(e.rappel.texte ?? "", `${base}/r/${e.rappel.jeton}`)), "_blank", "noopener");
                }}
              />
            </Element>
          ))}
        </Cascade>
      )}

      {faits.length > 0 ? (
        <div className="mt-6">
          <h2 className="mb-2 px-1 text-[15px] font-bold text-doux">Déjà prévenus</h2>
          <div className="carte divide-y divide-ligne/60">
            {faits.map((e) => (
              <div key={e.cle} className="flex items-center gap-3 px-4 py-3">
                {e.rappel?.statut === "reserve" ? <CalendarCheck2 className="size-5 text-vert" /> : <Send className="size-5 text-bleu-clair" />}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">
                    {e.client.prenom} {e.client.nom} · {e.vehicule.modele}
                  </div>
                  <div className="text-xs text-doux">
                    {e.rappel?.statut === "reserve" ? "A réservé un créneau depuis le lien" : `SMS envoyé${e.rappel?.envoye_le ? ` le ${dateCourte(e.rappel.envoye_le)}` : ""}`}
                  </div>
                </div>
                <Bouton variante="fantome" taille="icone-sm" aria-label="Annuler le statut" onClick={() => e.rappel && enregistrer("rappels", { ...e.rappel, statut: "a_valider" })}>
                  <Undo2 />
                </Bouton>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <AnimatePresence>
        {aValider.length > 0 ? (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="bas-sur sticky bottom-[var(--bas-mobile,0px)] z-20 -mx-4 mt-5 border-t border-ligne bg-fond/85 px-4 pt-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:mx-0 lg:rounded-2xl lg:border lg:bg-carte lg:p-4"
          >
            {smsActif ? (
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1 text-sm">
                  <div className="font-semibold">
                    {nbValides} / {aValider.length} validé{nbValides > 1 ? "s" : ""}
                  </div>
                  <button type="button" className="text-xs text-bleu-clair" onClick={() => setValides(new Set(aValider.map((e) => e.rappel!.id)))}>
                    Tout valider
                  </button>
                </div>
                <Bouton variante="vert" taille="lg" disabled={nbValides === 0 || envoi !== null} chargement={envoi !== null} onClick={() => void envoyerValides()}>
                  {envoi === null ? <Send /> : null} Envoyer {nbValides || ""} SMS
                </Bouton>
              </div>
            ) : (
              <p className="pb-1 text-[13px] text-ambre-texte">
                Ajoute ta clé BREVO_API_KEY ou tes identifiants Twilio pour envoyer les rappels par SMS. En attendant, envoie-les un par un avec WhatsApp.
              </p>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </ConteneurPage>
  );
}
