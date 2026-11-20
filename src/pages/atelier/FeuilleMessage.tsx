// Changement d'étape : l'IA écrit le message au client (avec la photo), envoi automatique ou après validation.

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Camera, Check, ImageMinus, KeyRound, MessageCircle, Pencil, Send, Share2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import type { Etape, Message } from "@shared/types.ts";
import { ETAPE_LIBELLE } from "@shared/types.ts";
import { Feuille } from "@/components/ui/feuille";
import { Bouton } from "@/components/ui/bouton";
import { AlerteErreur, BordIA, EtatIA } from "@/components/ia/ia";
import { Coche } from "@/components/anim/anim";
import { envoyerPhoto, flux } from "@/lib/api";
import { choisirPhoto, preparerImage } from "@/lib/image";
import { quandParle, telephone } from "@/lib/format";
import { lienLocal, lienWhatsapp, messageErreur, partagerAvecPhoto, texteSms, urlPublique, envoyerSms } from "@/lib/messagerie";
import { id, jeton } from "@/lib/utils";
import { useDonnees } from "@/store/donnees";
import { useSession } from "@/store/session";
import { COULEURS } from "./commun";
import { BulleEnCours, BulleMessage, CadreTelephone, MentionChiffrement } from "./Telephone";

export interface DemandeMessage {
  carteId: string;
  etape: Etape;
  depuis: Etape;
}

type Phase = "redaction" | "pret" | "envoi" | "envoye" | "erreur";

export function FeuilleMessage({ demande, surFermer }: { demande: DemandeMessage | null; surFermer: () => void }) {
  const atelier = useDonnees((s) => s.atelier);
  const vehicules = useDonnees((s) => s.vehicules);
  const clients = useDonnees((s) => s.clients);
  const messages = useDonnees((s) => s.messages);
  const reglages = useDonnees((s) => s.reglages);
  const enregistrer = useDonnees((s) => s.enregistrer);
  const statut = useSession((s) => s.statut);

  const carte = atelier.find((c) => c.id === demande?.carteId) ?? null;
  const vehicule = vehicules.find((v) => v.id === carte?.vehicule_id) ?? null;
  const client = clients.find((c) => c.id === carte?.client_id) ?? null;

  const [phase, setPhase] = useState<Phase>("redaction");
  const [texte, setTexte] = useState("");
  const [erreur, setErreur] = useState<unknown>(null);
  const [messageId, setMessageId] = useState<string | null>(null);
  const [edition, setEdition] = useState(false);
  const [photoEnvoi, setPhotoEnvoi] = useState(false);
  const ctrlRef = useRef<AbortController | null>(null);

  const message = messages.find((m) => m.id === messageId) ?? null;
  const smsActif = Boolean(statut?.sms);
  const base = urlPublique(reglages.url_publique);
  const historique = useMemo(
    () =>
      messages
        .filter((m) => m.client_id === client?.id && m.id !== messageId)
        .sort((a, b) => a.cree_le.localeCompare(b.cree_le))
        .slice(-3),
    [messages, client?.id, messageId],
  );

  const envoyer = async (m: Message) => {
    if (!client) return;
    setPhase("envoi");
    try {
      const r = await envoyerSms({ telephone: client.telephone, texte: texteSms(m, base), message_id: m.id });
      enregistrer("messages", { ...m, statut: "envoye", canal: "sms", fournisseur: r.fournisseur, fournisseur_id: r.id, erreur: null });
      setPhase("envoye");
    } catch (e) {
      enregistrer("messages", { ...m, statut: "echec", erreur: messageErreur(e) });
      setErreur(e);
      setPhase("erreur");
    }
  };

  useEffect(() => {
    if (!demande || !carte || !vehicule || !client) return;
    ctrlRef.current?.abort();
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    setPhase("redaction");
    setTexte("");
    setErreur(null);
    setMessageId(null);
    setEdition(false);
    let accu = "";
    void flux(
      "/ia/message",
      {
        etape: demande.etape,
        client: { civilite: client.civilite, prenom: client.prenom, nom: client.nom },
        vehicule: { marque: vehicule.marque, modele: vehicule.modele, couleur: vehicule.couleur },
        travaux: carte.travaux,
        heure_promise: quandParle(carte.heure_promise),
        montant_estime_ttc: carte.montant_estime_ttc,
        mecanicien: carte.mecanicien,
        avec_photo: Boolean(carte.photo_url),
      },
      (ev, d) => {
        if (ev === "texte") {
          accu += d.t;
          setTexte(accu);
        } else if (ev === "resultat") {
          accu = d.texte;
          setTexte(d.texte);
        }
      },
      ctrl.signal,
    )
      .then(() => {
        if (ctrl.signal.aborted) return;
        const m: Message = {
          id: id("m"),
          client_id: client.id,
          vehicule_id: vehicule.id,
          carte_id: carte.id,
          sens: "sortant",
          canal: "sms",
          texte: accu.trim(),
          photo_url: carte.photo_url,
          statut: "a_valider",
          auteur: "ia",
          fournisseur: null,
          fournisseur_id: null,
          erreur: null,
          jeton: jeton(),
          saisi_test: false,
          cree_le: new Date().toISOString(),
        };
        enregistrer("messages", m);
        setMessageId(m.id);
        setPhase("pret");
        if (reglages.envoi_auto && smsActif && !client.sms_optout) void envoyer(m);
      })
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setErreur(e);
        setPhase("erreur");
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demande?.carteId, demande?.etape]);

  const ajouterPhoto = async () => {
    const f = await choisirPhoto({ camera: true });
    if (!f || !carte) return;
    setPhotoEnvoi(true);
    try {
      const image = await preparerImage(f, 1280, 0.82);
      const url = await envoyerPhoto(image.blob, "atelier");
      enregistrer("atelier", { ...carte, photo_url: url, maj_le: new Date().toISOString() });
      if (message) enregistrer("messages", { ...message, photo_url: url });
    } catch (e) {
      toast.error("Photo non envoyée", { description: messageErreur(e) });
    } finally {
      setPhotoEnvoi(false);
    }
  };

  const retirerPhoto = () => {
    if (message) enregistrer("messages", { ...message, photo_url: null });
  };

  const whatsapp = () => {
    if (!message || !client) return;
    window.open(lienWhatsapp(client.telephone, texteSms(message, base)), "_blank", "noopener");
    enregistrer("messages", { ...message, canal: "whatsapp", statut: "brouillon" });
  };

  const partager = async () => {
    if (!message) return;
    const ok = await partagerAvecPhoto(message.texte, message.photo_url);
    if (ok) enregistrer("messages", { ...message, canal: "whatsapp", statut: "brouillon" });
    else toast("Partage indisponible sur cet appareil");
  };

  if (!demande || !carte || !vehicule || !client) return null;
  const couleur = COULEURS[demande.etape].hex;
  const photoActuelle = message ? message.photo_url : carte.photo_url;

  return (
    <Feuille
      ouvert={Boolean(demande)}
      surFermer={surFermer}
      titre={`Message à ${client.prenom}`}
      sousTitre={
        <span className="inline-flex flex-wrap items-center gap-1.5">
          {vehicule.marque} {vehicule.modele}
          <span className="text-pale">·</span>
          <span>{ETAPE_LIBELLE[demande.depuis]}</span>
          <ArrowRight className="size-3.5" />
          <span className="font-semibold" style={{ color: couleur }}>
            {ETAPE_LIBELLE[demande.etape]}
          </span>
        </span>
      }
      pied={
        <div className="space-y-2">
          {phase === "envoye" ? (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-center gap-2 py-1.5 text-[15px] font-semibold text-vert-texte">
              <Coche taille={24} /> SMS envoyé à {telephone(client.telephone)}
            </motion.div>
          ) : (
            <>
              {smsActif ? (
                <Bouton
                  variante="vert"
                  taille="lg"
                  className="w-full"
                  disabled={phase !== "pret" || !message || client.sms_optout}
                  chargement={phase === "envoi"}
                  onClick={() => message && void envoyer(message)}
                >
                  {phase !== "envoi" ? <Send /> : null}
                  {phase === "envoi" ? "Envoi…" : client.sms_optout ? "Client désinscrit des SMS" : "Valider et envoyer le SMS"}
                </Bouton>
              ) : (
                <div className="flex items-start gap-2 rounded-xl border border-ambre/30 bg-ambre/[0.07] px-3 py-2 text-[12.5px] text-ambre-texte">
                  <KeyRound className="mt-0.5 size-4 shrink-0" />
                  <span>
                    Ajoute ta clé BREVO_API_KEY ou tes identifiants Twilio pour l'envoi automatique par SMS. En attendant, le message part par WhatsApp.
                  </span>
                </div>
              )}
              <div className="flex gap-2">
                <Bouton taille="lg" className="flex-1" disabled={!message} onClick={whatsapp}>
                  <MessageCircle /> WhatsApp
                </Bouton>
                {"share" in navigator ? (
                  <Bouton taille="lg" className="flex-1" disabled={!message} onClick={() => void partager()}>
                    <Share2 /> Partager
                  </Bouton>
                ) : null}
              </div>
            </>
          )}
        </div>
      }
    >
      <BordIA actif={phase === "redaction"} className="rounded-[40px]">
        <CadreTelephone nom={`${client.prenom} ${client.nom}`} sousTitre={telephone(client.telephone)}>
          <MentionChiffrement />
          {historique.map((m) => (
            <BulleMessage key={m.id} m={m} apparition={false} />
          ))}
          <AnimatePresence mode="popLayout">
            {message && !edition ? (
              <BulleMessage key={message.id} m={message} />
            ) : phase === "redaction" ? (
              <BulleEnCours key="encours" texte={texte} photo={carte.photo_url} />
            ) : null}
          </AnimatePresence>
          {edition && message ? (
            <div className="self-stretch">
              <textarea
                defaultValue={message.texte}
                autoFocus
                rows={5}
                onBlur={(e) => {
                  enregistrer("messages", { ...message, texte: e.target.value.trim() || message.texte });
                  setEdition(false);
                }}
                className="w-full rounded-2xl border border-[#0A84FF]/60 bg-[#0b1220] p-3 text-[14.5px] text-white outline-none"
              />
            </div>
          ) : null}
        </CadreTelephone>
      </BordIA>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        {phase === "redaction" ? <EtatIA>L'IA écrit le message</EtatIA> : phase === "pret" ? <span className="flex items-center gap-1.5 text-sm text-doux"><Check className="size-4 text-vert" /> Message prêt{reglages.envoi_auto && smsActif ? " — envoi automatique" : " — à valider"}</span> : <span />}
        <div className="flex gap-1.5">
          {message && phase === "pret" ? (
            <Bouton variante="fantome" taille="sm" onClick={() => setEdition(true)}>
              <Pencil /> Modifier
            </Bouton>
          ) : null}
          {phase !== "envoye" ? (
            photoActuelle && message ? (
              <Bouton variante="fantome" taille="sm" onClick={retirerPhoto}>
                <ImageMinus /> Sans photo
              </Bouton>
            ) : (
              <Bouton variante="contour" taille="sm" chargement={photoEnvoi} onClick={() => void ajouterPhoto()}>
                {!photoEnvoi ? <Camera /> : null} {photoActuelle ? "Changer la photo" : "Ajouter une photo"}
              </Bouton>
            )
          ) : null}
        </div>
      </div>
      {photoActuelle && lienLocal(base) ? (
        <p className="mt-2 flex items-start gap-1.5 text-[11.5px] text-ambre-texte">
          <TriangleAlert className="mt-px size-3.5 shrink-0" /> Le lien de la photo pointe vers {base} : déploie l'app (ou mets l'URL publique dans Réglages) pour que le client puisse l'ouvrir.
        </p>
      ) : null}
      {phase === "erreur" ? <AlerteErreur erreur={erreur} className="mt-3" /> : null}
    </Feuille>
  );
}
