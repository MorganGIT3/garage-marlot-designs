// Page publique ouverte depuis le SMS de rappel : le client choisit un créneau, ou se désinscrit.

import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarCheck2 } from "lucide-react";
import type { Carrosserie } from "@shared/types.ts";
import { Plaque } from "@/components/vehicule/Plaque";
import { Silhouette } from "@/components/vehicule/Silhouette";
import { AlerteErreur } from "@/components/ia/ia";
import { Coche } from "@/components/anim/anim";
import { Bouton } from "@/components/ui/bouton";
import { appelPublic } from "@/lib/api";
import { dateLongue, dateMoyenne, heureParlee, isoJourParis } from "@/lib/format";
import { cn } from "@/lib/utils";
import { EnTetePublique, InfosGarage } from "./PhotoClient";

interface Donnees {
  rappel: { motif: "revision" | "ct"; echeance: string; statut: string };
  client: { prenom: string; desinscrit: boolean };
  vehicule: { marque: string; modele: string; couleur_hex: string; carrosserie: Carrosserie; immatriculation: string; departement: string } | null;
  garage: { nom: string; slogan: string; adresse: string; code_postal: string; ville: string; telephone: string; horaires: string };
  rendez_vous: { debut: string; statut: string } | null;
  creneaux: string[];
}

export default function Reservation() {
  const { jeton = "" } = useParams();
  const [d, setD] = useState<Donnees | null>(null);
  const [erreur, setErreur] = useState<unknown>(null);
  const [choix, setChoix] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [desinscrit, setDesinscrit] = useState(false);

  useEffect(() => {
    appelPublic<Donnees>("/rappel", { jeton }).then(setD, setErreur);
  }, [jeton]);

  const parJour = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const c of d?.creneaux ?? []) {
      const j = isoJourParis(new Date(c));
      m.set(j, [...(m.get(j) ?? []), c]);
    }
    return [...m.entries()].slice(0, 6);
  }, [d]);

  const reserver = async () => {
    if (!choix) return;
    setEnvoi(true);
    setErreur(null);
    try {
      const r = await appelPublic<{ rendez_vous: { debut: string; statut: string } }>("/rappel", {}, { jeton, debut: choix });
      setD((x) => (x ? { ...x, rendez_vous: r.rendez_vous } : x));
    } catch (e) {
      setErreur(e);
    } finally {
      setEnvoi(false);
    }
  };

  const stop = async () => {
    try {
      await appelPublic("/stop", {}, { jeton });
      setDesinscrit(true);
    } catch (e) {
      setErreur(e);
    }
  };

  const objet = d?.rappel.motif === "ct" ? "contrôle technique" : "révision";

  return (
    <div className="fond-grille haut-sur bas-sur min-h-dvh px-4 py-6">
      <div className="mx-auto w-full max-w-md space-y-4">
        {d ? <EnTetePublique nom={d.garage.nom} slogan={d.garage.slogan} /> : null}
        {erreur ? <AlerteErreur erreur={erreur} /> : null}
        {!d && !erreur ? <div className="squelette h-80 rounded-3xl" /> : null}
        {d ? (
          <>
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="carte overflow-hidden">
              {d.vehicule ? (
                <div className="bg-gradient-to-b from-carte-3 to-carte px-6 pb-3 pt-6">
                  <Silhouette carrosserie={d.vehicule.carrosserie} couleur={d.vehicule.couleur_hex} className="mx-auto w-full max-w-[280px]" />
                </div>
              ) : null}
              <div className="p-5">
                <h1 className="text-[22px] font-extrabold leading-tight">Bonjour {d.client.prenom},</h1>
                <p className="mt-1.5 text-[15px] text-doux">
                  Votre {d.vehicule ? `${d.vehicule.marque} ${d.vehicule.modele}` : "voiture"} arrive à sa {objet} : à faire avant le {dateMoyenne(d.rappel.echeance)}.
                </p>
                {d.vehicule ? <Plaque numero={d.vehicule.immatriculation} departement={d.vehicule.departement} taille="sm" className="mt-3" /> : null}
              </div>
            </motion.div>

            <AnimatePresence mode="wait">
              {d.rendez_vous ? (
                <motion.div key="ok" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="carte flex flex-col items-center p-6 text-center lueur-verte">
                  <Coche taille={48} />
                  <h2 className="mt-3 text-xl font-extrabold">C'est noté !</h2>
                  <p className="mt-1 text-[15px] text-doux">
                    Rendez-vous demandé le <span className="font-semibold text-texte">{dateLongue(d.rendez_vous.debut)}</span> à{" "}
                    <span className="font-semibold text-texte">{heureParlee(d.rendez_vous.debut)}</span>. Le garage vous confirme par SMS.
                  </p>
                </motion.div>
              ) : (
                <motion.div key="choix" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="carte p-5">
                  <div className="flex items-center gap-2 font-bold">
                    <CalendarCheck2 className="size-5 text-bleu-clair" /> Choisissez un créneau
                  </div>
                  <div className="mt-4 space-y-4">
                    {parJour.map(([jour, liste]) => (
                      <div key={jour}>
                        <div className="mb-2 text-sm font-semibold first-letter:uppercase text-doux">{dateLongue(`${jour}T12:00:00Z`)}</div>
                        <div className="flex flex-wrap gap-2">
                          {liste.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setChoix(c)}
                              className={cn(
                                "rounded-xl border px-3.5 py-2 text-[15px] font-semibold tabular transition-all",
                                choix === c ? "border-bleu bg-bleu text-sur-accent lueur" : "border-ligne-2 bg-carte-2 hover:border-bleu/50",
                              )}
                            >
                              {heureParlee(c)}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                    {parJour.length === 0 ? <p className="text-sm text-doux">Plus de créneau en ligne : appelez le garage.</p> : null}
                  </div>
                  <Bouton variante="primaire" taille="xl" className="mt-5 w-full" disabled={!choix} chargement={envoi} onClick={() => void reserver()}>
                    Réserver ce créneau
                  </Bouton>
                </motion.div>
              )}
            </AnimatePresence>

            <InfosGarage g={d.garage} />
            <div className="pb-4 text-center">
              {desinscrit || d.client.desinscrit ? (
                <p className="text-xs text-doux">Vous ne recevrez plus nos rappels par SMS.</p>
              ) : (
                <button type="button" onClick={() => void stop()} className="text-xs text-pale underline underline-offset-2">
                  Ne plus recevoir de rappels (STOP)
                </button>
              )}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
