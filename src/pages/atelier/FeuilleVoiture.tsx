// Fiche d'une voiture à l'atelier : infos, photo, conversation avec le client (réponses de l'IA ou du patron).

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, FlaskConical, MessageCircle, Phone, Send, UserRound } from "lucide-react";
import { toast } from "sonner";
import type { Etape, Message } from "@shared/types.ts";
import { ETAPES, ETAPE_LIBELLE } from "@shared/types.ts";
import { Feuille } from "@/components/ui/feuille";
import { Bouton } from "@/components/ui/bouton";
import { Groupe, Liste, Saisie, Zone } from "@/components/ui/champ";
import { AlerteErreur, EtatIA } from "@/components/ia/ia";
import { Plaque } from "@/components/vehicule/Plaque";
import { Silhouette } from "@/components/vehicule/Silhouette";
import { envoyerPhoto, flux } from "@/lib/api";
import { useIntervalle } from "@/lib/hooks";
import { choisirPhoto, preparerImage } from "@/lib/image";
import { telephone } from "@/lib/format";
import { contexteReponse, envoyerSms, lienWhatsapp, messageErreur, texteSms, urlPublique } from "@/lib/messagerie";
import { cn, id, jeton } from "@/lib/utils";
import { useDonnees } from "@/store/donnees";
import { useSession } from "@/store/session";
import { COULEURS } from "./commun";
import { BulleEnCours, BulleClientEcrit, BulleMessage, CadreTelephone, MentionChiffrement } from "./Telephone";

function versLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function FeuilleVoiture({ carteId, surFermer, surDeplacer }: { carteId: string | null; surFermer: () => void; surDeplacer: (id: string, etape: Etape) => void }) {
  const donnees = useDonnees();
  const { atelier, vehicules, clients, messages, reglages, enregistrer, mode, rafraichirTable } = donnees;
  const statut = useSession((s) => s.statut);
  const carte = atelier.find((c) => c.id === carteId) ?? null;
  const vehicule = vehicules.find((v) => v.id === carte?.vehicule_id) ?? null;
  const client = clients.find((c) => c.id === carte?.client_id) ?? null;
  const [question, setQuestion] = useState("");
  const [composer, setComposer] = useState("");
  const [ia, setIa] = useState<{ phase: "inactif" | "attente" | "ecrit"; texte: string; erreur: unknown }>({ phase: "inactif", texte: "", erreur: null });
  const [envoiId, setEnvoiId] = useState<string | null>(null);
  const [photoEnvoi, setPhotoEnvoi] = useState(false);
  const base = urlPublique(reglages.url_publique);
  const smsActif = Boolean(statut?.sms);

  const fil = useMemo(
    () => (client ? messages.filter((m) => m.client_id === client.id).sort((a, b) => a.cree_le.localeCompare(b.cree_le)) : []),
    [messages, client],
  );

  // Réponses réelles des clients (webhook Twilio) : on relit les messages toutes les 5 s pendant que la fiche est ouverte.
  useIntervalle(() => void rafraichirTable("messages"), carte && mode === "serveur" ? 5000 : null);

  if (!carte || !vehicule || !client) return null;

  const maj = (patch: Partial<typeof carte>) => enregistrer("atelier", { ...carte, ...patch, maj_le: new Date().toISOString() });

  const envoyer = async (m: Message) => {
    setEnvoiId(m.id);
    try {
      const r = await envoyerSms({ telephone: client.telephone, texte: texteSms(m, base), message_id: m.id });
      enregistrer("messages", { ...m, statut: "envoye", canal: "sms", fournisseur: r.fournisseur, fournisseur_id: r.id, erreur: null });
      toast.success("SMS envoyé", { description: r.fournisseur === "sms" ? `Bien reçu par ${client.prenom}.` : `Accepté par ${r.fournisseur}.` });
    } catch (e) {
      enregistrer("messages", { ...m, statut: "echec", erreur: messageErreur(e) });
      toast.error("SMS non envoyé", { description: messageErreur(e) });
    } finally {
      setEnvoiId(null);
    }
  };

  const nouveauSortant = (texte: string, auteur: Message["auteur"]): Message => ({
    id: id("m"),
    client_id: client.id,
    vehicule_id: vehicule.id,
    carte_id: carte.id,
    sens: "sortant",
    canal: "sms",
    texte,
    photo_url: null,
    statut: "a_valider",
    auteur,
    fournisseur: null,
    fournisseur_id: null,
    erreur: null,
    jeton: jeton(),
    saisi_test: false,
    cree_le: new Date().toISOString(),
  });

  const testerReponse = async () => {
    const q = question.trim();
    if (!q) return;
    setQuestion("");
    const entrant: Message = {
      ...nouveauSortant(q, "client"),
      sens: "entrant",
      statut: "recu",
      jeton: null,
      saisi_test: true,
    };
    enregistrer("messages", entrant);
    setIa({ phase: "attente", texte: "", erreur: null });
    let texte = "";
    let resultat: { decision: "repondre" | "transferer"; texte: string; raison: string } | null = null;
    try {
      await flux("/ia/reponse", contexteReponse(client, q, useDonnees.getState()), (ev, d) => {
        if (ev === "texte") {
          texte += d.t;
          setIa({ phase: "ecrit", texte, erreur: null });
        } else if (ev === "resultat") resultat = d;
      });
      setIa({ phase: "inactif", texte: "", erreur: null });
      const r = resultat as { decision: "repondre" | "transferer"; texte: string; raison: string } | null;
      if (!r) return;
      if (r.decision === "repondre" && r.texte) {
        const m = nouveauSortant(r.texte, "ia");
        enregistrer("messages", m);
        if (reglages.envoi_auto && smsActif && !client.sms_optout) void envoyer(m);
      } else {
        enregistrer("messages", { ...nouveauSortant(`Pour ${reglages.garage.patron} : ${r.raison}`, "ia"), canal: "note", statut: "transfere", jeton: null });
        toast(`${reglages.garage.patron}, à toi de répondre`, { description: r.raison });
      }
    } catch (e) {
      setIa({ phase: "inactif", texte: "", erreur: e });
    }
  };

  const envoyerManuel = (canal: "sms" | "whatsapp") => {
    const t = composer.trim();
    if (!t) return;
    const m = nouveauSortant(t, "patron");
    setComposer("");
    if (canal === "whatsapp") {
      enregistrer("messages", { ...m, canal: "whatsapp", statut: "brouillon" });
      window.open(lienWhatsapp(client.telephone, t), "_blank", "noopener");
    } else {
      enregistrer("messages", m);
      void envoyer(m);
    }
  };

  const photo = async () => {
    const f = await choisirPhoto({ camera: true });
    if (!f) return;
    setPhotoEnvoi(true);
    try {
      const image = await preparerImage(f, 1280, 0.82);
      maj({ photo_url: await envoyerPhoto(image.blob, "atelier") });
    } catch (e) {
      toast.error("Photo non envoyée", { description: messageErreur(e) });
    } finally {
      setPhotoEnvoi(false);
    }
  };

  const aValider = fil.filter((m) => m.sens === "sortant" && m.canal !== "note" && (m.statut === "a_valider" || m.statut === "echec"));

  return (
    <Feuille
      ouvert={Boolean(carteId)}
      surFermer={surFermer}
      titre={`${vehicule.marque} ${vehicule.modele}`}
      sousTitre={`${client.prenom} ${client.nom} · ${vehicule.couleur}`}
      large
    >
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-3xl border border-ligne bg-gradient-to-b from-carte-3 to-carte-2 px-4 pb-4 pt-6">
            <div className="absolute inset-x-0 top-0 h-1" style={{ background: COULEURS[carte.etape].hex }} />
            <Silhouette carrosserie={vehicule.carrosserie} couleur={vehicule.couleur_hex} className="mx-auto w-full max-w-[300px]" />
            <div className="mt-3 flex items-center justify-between">
              <Plaque numero={vehicule.immatriculation} departement={vehicule.departement} taille="md" />
              <span className="text-xs text-doux">{vehicule.motorisation}</span>
            </div>
          </div>

          <div>
            <div className="mb-2 text-[13px] font-medium text-doux">Étape</div>
            <div className="flex flex-wrap gap-1.5">
              {ETAPES.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => e !== carte.etape && surDeplacer(carte.id, e)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-[12.5px] font-semibold transition-colors",
                    e === carte.etape ? "border-transparent text-[#0b0d10]" : "border-ligne-2 bg-carte-2 text-doux hover:text-texte",
                  )}
                  style={e === carte.etape ? { background: COULEURS[e].hex } : undefined}
                >
                  {ETAPE_LIBELLE[e]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Groupe label="Mécanicien">
              <Liste value={carte.mecanicien} onChange={(e) => maj({ mecanicien: e.target.value })}>
                {reglages.mecaniciens.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </Liste>
            </Groupe>
            <Groupe label="Montant prévu (TTC)">
              <Saisie
                type="number"
                inputMode="decimal"
                defaultValue={carte.montant_estime_ttc ?? ""}
                placeholder="Non communiqué"
                onBlur={(e) => maj({ montant_estime_ttc: e.target.value ? Number(e.target.value) : null })}
              />
            </Groupe>
            <Groupe label="Prête prévue" className="col-span-2">
              <Saisie type="datetime-local" defaultValue={versLocal(carte.heure_promise)} onBlur={(e) => maj({ heure_promise: e.target.value ? new Date(e.target.value).toISOString() : null })} />
            </Groupe>
            <Groupe label="Travaux" className="col-span-2">
              <Zone defaultValue={carte.travaux} rows={2} onBlur={(e) => maj({ travaux: e.target.value })} className="min-h-0" />
            </Groupe>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-ligne bg-carte-2 p-3">
            {carte.photo_url ? (
              <img src={carte.photo_url} alt="Voiture" className="size-16 rounded-xl object-cover" />
            ) : (
              <div className="grid size-16 place-items-center rounded-xl bg-carte-3 text-pale">
                <Camera className="size-6" />
              </div>
            )}
            <div className="min-w-0 flex-1 text-sm">
              <div className="font-semibold">Photo de la voiture</div>
              <div className="text-xs text-doux">Jointe aux messages envoyés au client.</div>
            </div>
            <Bouton taille="sm" chargement={photoEnvoi} onClick={() => void photo()}>
              {!photoEnvoi ? <Camera /> : null} {carte.photo_url ? "Changer" : "Prendre"}
            </Bouton>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-ligne bg-carte-2 p-3 text-sm">
            <UserRound className="size-5 text-doux" />
            <div className="min-w-0 flex-1">
              <div className="font-semibold">
                {client.prenom} {client.nom}
              </div>
              <div className="text-xs text-doux">
                {telephone(client.telephone)}
                {client.sms_optout ? " · désinscrit des SMS" : ""}
              </div>
            </div>
            <a href={`tel:${client.telephone.replace(/\s/g, "")}`} className="grid size-9 place-items-center rounded-xl border border-ligne-2 text-doux hover:text-texte" aria-label="Appeler">
              <Phone className="size-4" />
            </a>
          </div>
        </div>

        <div className="space-y-3">
          <CadreTelephone nom={`${client.prenom} ${client.nom}`} sousTitre={telephone(client.telephone)}>
            <MentionChiffrement />
            {fil.length === 0 && ia.phase === "inactif" ? <p className="py-10 text-center text-[13px] text-white/35">Pas encore de message avec ce client.</p> : null}
            {fil.map((m) => (
              <BulleMessage key={m.id} m={m} />
            ))}
            <AnimatePresence>
              {ia.phase === "attente" ? <BulleClientEcrit key="attente" /> : null}
              {ia.phase === "ecrit" ? <BulleEnCours key="ecrit" texte={ia.texte} /> : null}
            </AnimatePresence>
          </CadreTelephone>
          {ia.phase !== "inactif" ? <EtatIA className="text-xs">L'IA répond avec les infos de la voiture</EtatIA> : null}
          {ia.erreur ? <AlerteErreur erreur={ia.erreur} /> : null}

          {aValider.length > 0 ? (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-ambre/30 bg-ambre/[0.06] p-3">
              <div className="text-[13px] font-semibold text-ambre-texte">{aValider.length === 1 ? "1 message à valider" : `${aValider.length} messages à valider`}</div>
              {aValider.map((m) => (
                <div key={m.id} className="mt-2 flex items-center gap-2">
                  <p className="min-w-0 flex-1 truncate text-[13px] text-texte/85">{m.texte}</p>
                  {smsActif ? (
                    <Bouton variante="vert" taille="sm" chargement={envoiId === m.id} onClick={() => void envoyer(m)}>
                      {envoiId !== m.id ? <Send /> : null} SMS
                    </Bouton>
                  ) : null}
                  <Bouton
                    taille="sm"
                    onClick={() => {
                      window.open(lienWhatsapp(client.telephone, texteSms(m, base)), "_blank", "noopener");
                      enregistrer("messages", { ...m, canal: "whatsapp", statut: "brouillon" });
                    }}
                  >
                    <MessageCircle />
                  </Bouton>
                </div>
              ))}
            </motion.div>
          ) : null}

          <div className="rounded-2xl border border-ligne bg-carte-2 p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[12.5px] font-semibold text-doux">
              <FlaskConical className="size-3.5" /> Tester une réponse du client
            </div>
            <div className="flex gap-2">
              <Saisie
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void testerReponse()}
                placeholder="« Elle est prête ? », « Ça va coûter combien ? »"
                className="h-10"
              />
              <Bouton variante="primaire" taille="icone" disabled={!question.trim() || ia.phase !== "inactif"} onClick={() => void testerReponse()} aria-label="Envoyer la question test">
                <Send />
              </Bouton>
            </div>
            <p className="mt-1.5 text-[11px] text-pale">Le message est marqué « saisi pour le test ». Les vraies réponses des clients arrivent par SMS (Twilio).</p>
          </div>

          <div className="rounded-2xl border border-ligne bg-carte-2 p-3">
            <div className="mb-2 text-[12.5px] font-semibold text-doux">Écrire au client</div>
            <Zone value={composer} onChange={(e) => setComposer(e.target.value)} rows={2} placeholder={`Message de ${reglages.garage.patron}…`} className="min-h-0" />
            <div className="mt-2 flex gap-2">
              {smsActif ? (
                <Bouton variante="primaire" taille="sm" className="flex-1" disabled={!composer.trim()} onClick={() => envoyerManuel("sms")}>
                  <Send /> SMS
                </Bouton>
              ) : null}
              <Bouton taille="sm" className="flex-1" disabled={!composer.trim()} onClick={() => envoyerManuel("whatsapp")}>
                <MessageCircle /> WhatsApp
              </Bouton>
            </div>
          </div>
        </div>
      </div>
    </Feuille>
  );
}
