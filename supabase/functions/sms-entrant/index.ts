// Edge Function « sms-entrant » : webhook Twilio pour les réponses des clients.
// Déployée sans vérification JWT ; la requête est authentifiée par la signature Twilio (X-Twilio-Signature).
// « STOP » désinscrit le client. Sinon, claude-haiku-5-5 répond avec les infos de sa voiture
// (envoi automatique ou à valider selon les réglages), ou passe la main au patron.

import { db, lireReglages, verifier } from "../_shared/db.ts";
import { nouvelId } from "../_shared/http.ts";
import { genererReponse } from "../_shared/redaction.ts";
import { envoyerSms, memeNumero } from "../_shared/sms.ts";
import type { CarteAtelier, Client, Devis, Message, RendezVous, Vehicule } from "../_shared/types.ts";
import { ETAPE_LIBELLE } from "../_shared/types.ts";

const TWIML_VIDE = '<?xml version="1.0" encoding="UTF-8"?><Response></Response>';
const reponseTwiml = () => new Response(TWIML_VIDE, { headers: { "Content-Type": "text/xml" } });

async function signatureValide(url: string, params: Record<string, string>, signature: string, jeton: string): Promise<boolean> {
  const donnees = url + Object.keys(params).sort().map((k) => k + params[k]).join("");
  const cle = await crypto.subtle.importKey("raw", new TextEncoder().encode(jeton), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", cle, new TextEncoder().encode(donnees)));
  const attendu = btoa(String.fromCharCode(...sig));
  if (attendu.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < attendu.length; i++) diff |= attendu.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}

function quand(iso: string | null): string | null {
  if (!iso) return null;
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

function totalDevis(d: Devis, tva: number): number {
  const v = d.versions[0];
  if (!v) return 0;
  const ht = v.lignes.reduce((s, l) => s + (l.prix_unitaire_ht ?? 0) * l.quantite, 0);
  return Math.round(ht * (1 + tva / 100) * 100) / 100;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Webhook SMS du Garage Marlot", { status: 200 });
  const jeton = Deno.env.get("TWILIO_AUTH_TOKEN");
  if (!jeton) return new Response("Ajoute TWILIO_AUTH_TOKEN dans les secrets Supabase pour activer les réponses SMS.", { status: 412 });

  const params: Record<string, string> = {};
  for (const [k, v] of new URLSearchParams(await req.text())) params[k] = v;
  const url = Deno.env.get("SMS_WEBHOOK_URL") ?? `${Deno.env.get("SUPABASE_URL")}/functions/v1/sms-entrant`;
  if (!(await signatureValide(url, params, req.headers.get("x-twilio-signature") ?? "", jeton))) {
    return new Response("Signature Twilio invalide", { status: 403 });
  }

  try {
    const de = params.From ?? "";
    const texte = (params.Body ?? "").trim();
    if (!de || !texte) return reponseTwiml();

    const clients = verifier(await db().from("clients").select("*"), "Lecture clients") as Client[];
    const client = clients.find((c) => memeNumero(c.telephone, de));
    if (!client) return reponseTwiml();

    const maintenant = new Date().toISOString();
    const entrant: Message = {
      id: nouvelId("m"),
      client_id: client.id,
      vehicule_id: null,
      carte_id: null,
      sens: "entrant",
      canal: "sms",
      texte,
      photo_url: null,
      statut: "recu",
      auteur: "client",
      fournisseur: "twilio",
      fournisseur_id: params.MessageSid ?? null,
      erreur: null,
      jeton: null,
      saisi_test: false,
      cree_le: maintenant,
    };

    if (/^(stop|arr[eê]t|stop sms|d[ée]sinscription)\b/i.test(texte)) {
      verifier(await db().from("messages").insert(entrant), "Enregistrement du message");
      verifier(await db().from("clients").update({ sms_optout: true }).eq("id", client.id), "Désinscription");
      return reponseTwiml();
    }

    const [reglages, vehiculesR, atelierR, devisR, rdvR, histoR] = await Promise.all([
      lireReglages(),
      db().from("vehicules").select("*").eq("client_id", client.id),
      db().from("atelier").select("*").eq("client_id", client.id),
      db().from("devis").select("*").eq("client_id", client.id),
      db().from("rendez_vous").select("*").eq("client_id", client.id).gte("debut", maintenant),
      db().from("messages").select("*").eq("client_id", client.id).order("cree_le", { ascending: false }).limit(10),
    ]);
    const vehicules = verifier(vehiculesR, "Lecture véhicules") as Vehicule[];
    const cartes = verifier(atelierR, "Lecture atelier") as CarteAtelier[];
    const devis = verifier(devisR, "Lecture devis") as Devis[];
    const rdvs = verifier(rdvR, "Lecture agenda") as RendezVous[];
    const historique = (verifier(histoR, "Lecture messages") as Message[]).reverse();

    const carte = cartes.filter((c) => c.etape !== "rendue").sort((a, b) => b.maj_le.localeCompare(a.maj_le))[0] ?? null;
    entrant.vehicule_id = carte?.vehicule_id ?? vehicules[0]?.id ?? null;
    entrant.carte_id = carte?.id ?? null;
    verifier(await db().from("messages").insert(entrant), "Enregistrement du message");

    const rep = await genererReponse({
      garage: {
        nom: reglages.garage.nom,
        telephone: reglages.garage.telephone,
        adresse: reglages.garage.adresse,
        ville: `${reglages.garage.code_postal} ${reglages.garage.ville}`,
        horaires: reglages.garage.horaires,
        patron: reglages.garage.patron,
      },
      signature: reglages.signature_sms,
      client: { civilite: client.civilite, prenom: client.prenom, nom: client.nom },
      voitures: vehicules.map((v) => {
        const c = cartes.find((x) => x.vehicule_id === v.id && x.etape !== "rendue");
        return {
          libelle: `${v.marque} ${v.modele}`,
          immatriculation: v.immatriculation,
          etape: c ? ETAPE_LIBELLE[c.etape] : null,
          travaux: c?.travaux ?? null,
          heure_promise: quand(c?.heure_promise ?? null),
          montant_estime_ttc: c?.montant_estime_ttc !== null && c?.montant_estime_ttc !== undefined ? Number(c.montant_estime_ttc) : null,
          mecanicien: c?.mecanicien ?? null,
        };
      }),
      devis: devis.filter((d) => d.statut !== "refuse").map((d) => ({ numero: d.numero, titre: d.titre, statut: d.statut, total_ttc: totalDevis(d, reglages.tva_pct) })),
      rendez_vous: rdvs.map((r) => ({ quand: quand(r.debut) ?? r.debut, motif: r.motif, statut: r.statut })),
      historique: historique.map((m) => ({ sens: m.sens, texte: m.texte, quand: quand(m.cree_le) ?? "" })),
      question: texte,
    });

    const sortant: Message = {
      id: nouvelId("m"),
      client_id: client.id,
      vehicule_id: entrant.vehicule_id,
      carte_id: entrant.carte_id,
      sens: "sortant",
      canal: rep.decision === "repondre" ? "sms" : "note",
      texte: rep.decision === "repondre" ? rep.texte : `Pour ${reglages.garage.patron} : ${rep.raison}`,
      photo_url: null,
      statut: rep.decision === "repondre" ? "a_valider" : "transfere",
      auteur: "ia",
      fournisseur: null,
      fournisseur_id: null,
      erreur: null,
      jeton: null,
      saisi_test: false,
      cree_le: new Date().toISOString(),
    };
    if (rep.decision === "repondre" && rep.texte && reglages.envoi_auto && !client.sms_optout) {
      try {
        const r = await envoyerSms(client.telephone, rep.texte);
        sortant.statut = "envoye";
        sortant.fournisseur = r.fournisseur;
        sortant.fournisseur_id = r.id;
      } catch (e) {
        sortant.statut = "echec";
        sortant.erreur = e instanceof Error ? e.message : "Envoi impossible";
      }
    }
    verifier(await db().from("messages").insert(sortant), "Enregistrement de la réponse");
  } catch (e) {
    console.error(e);
  }
  return reponseTwiml();
});
