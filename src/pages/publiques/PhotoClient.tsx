// Page publique ouverte par le client depuis le SMS : la photo de sa voiture et le message du garage.

import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Clock3, MapPin, Phone } from "lucide-react";
import type { Carrosserie } from "@shared/types.ts";
import { Logo } from "@/designs/actif";
import { Plaque } from "@/components/vehicule/Plaque";
import { Silhouette } from "@/components/vehicule/Silhouette";
import { AlerteErreur } from "@/components/ia/ia";
import { appelPublic } from "@/lib/api";
import { dateLongue, heure } from "@/lib/format";

interface Donnees {
  message: { texte: string; photo_url: string | null; cree_le: string };
  client: { prenom: string };
  vehicule: { marque: string; modele: string; couleur: string; couleur_hex: string; carrosserie: Carrosserie; immatriculation: string; departement: string } | null;
  garage: { nom: string; slogan: string; adresse: string; code_postal: string; ville: string; telephone: string; horaires: string };
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function EnTetePublique(_: { nom: string; slogan: string }) {
  return <Logo />;
}

export function InfosGarage({ g }: { g: Donnees["garage"] }) {
  return (
    <div className="carte space-y-2.5 p-4 text-sm">
      <div className="flex items-start gap-2.5">
        <MapPin className="mt-0.5 size-4 shrink-0 text-doux" />
        <span>
          {g.adresse}, {g.code_postal} {g.ville}
        </span>
      </div>
      <div className="flex items-start gap-2.5">
        <Clock3 className="mt-0.5 size-4 shrink-0 text-doux" />
        <span>{g.horaires}</span>
      </div>
      <a href={`tel:${g.telephone.replace(/\s/g, "")}`} className="mt-1 flex h-12 items-center justify-center gap-2 rounded-xl bg-bleu font-semibold text-white lueur">
        <Phone className="size-4" /> Appeler le garage
      </a>
    </div>
  );
}

export default function PhotoClient() {
  const { jeton = "" } = useParams();
  const [d, setD] = useState<Donnees | null>(null);
  const [erreur, setErreur] = useState<unknown>(null);

  useEffect(() => {
    appelPublic<Donnees>("/message", { jeton }).then(setD, setErreur);
  }, [jeton]);

  return (
    <div className="fond-grille haut-sur bas-sur min-h-dvh px-4 py-6">
      <div className="mx-auto w-full max-w-md space-y-4">
        {d ? <EnTetePublique nom={d.garage.nom} slogan={d.garage.slogan} /> : null}
        {erreur ? <AlerteErreur erreur={erreur} /> : null}
        {!d && !erreur ? <div className="squelette h-80 rounded-3xl" /> : null}
        {d ? (
          <>
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="carte overflow-hidden">
              {d.message.photo_url ? (
                <motion.img initial={{ scale: 1.04 }} animate={{ scale: 1 }} transition={{ duration: 0.8 }} src={d.message.photo_url} alt="Votre voiture" className="max-h-[420px] w-full object-cover" />
              ) : d.vehicule ? (
                <div className="bg-gradient-to-b from-carte-3 to-carte px-6 pb-4 pt-8">
                  <Silhouette carrosserie={d.vehicule.carrosserie} couleur={d.vehicule.couleur_hex} className="mx-auto w-full max-w-[300px]" />
                </div>
              ) : null}
              <div className="p-5">
                {d.vehicule ? (
                  <div className="mb-3 flex items-center gap-2">
                    <Plaque numero={d.vehicule.immatriculation} departement={d.vehicule.departement} taille="sm" />
                    <span className="text-sm font-semibold">
                      {d.vehicule.marque} {d.vehicule.modele}
                    </span>
                  </div>
                ) : null}
                <p className="whitespace-pre-wrap text-[16.5px] leading-relaxed">{d.message.texte}</p>
                <p className="mt-3 text-xs first-letter:uppercase text-pale">
                  {dateLongue(d.message.cree_le)} à {heure(d.message.cree_le)}
                </p>
              </div>
            </motion.div>
            <InfosGarage g={d.garage} />
          </>
        ) : null}
      </div>
    </div>
  );
}
