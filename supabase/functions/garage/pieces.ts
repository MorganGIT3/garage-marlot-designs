// Recherche de pièces d'occasion (et du prix neuf) en direct sur le web avec claude-sonnet-5-5
// et l'outil web_search de l'API Anthropic. Les sites consultés sont relayés à l'écran au fil de l'eau.
// Garde-fous anti-invention :
//   1. le modèle rend ses offres via un outil strict (schéma garanti) ;
//   2. le serveur rejette toute offre dont le lien n'a pas été vu pendant la recherche ;
//   3. le serveur ouvre chaque annonce : lien mort = offre retirée ; photo og:image ; prix retrouvé = « prix vérifié ».

import { dateDuJour, exigerCleIA, type MessageParam, ouvrirFlux, SONNET, verifierFin } from "../_shared/claude.ts";
import { db, verifier } from "../_shared/db.ts";
import { HttpError, lireJson, nouvelId, sse } from "../_shared/http.ts";
import type { Offre, OffreNeuf, ResultatRecherche, SourceVue, VehiculeInfo } from "../_shared/types.ts";

const nullable = (type: "string" | "number") => ({ anyOf: [{ type }, { type: "null" }] });

// Outil client à schéma strict. eager_input_streaming reste désactivé ici : on veut la validation
// du schéma par l'API (le flux d'entrée de l'outil n'est pas affiché, seul le résultat compte).
const OUTIL_RAPPORT = {
  name: "rapporter_offres",
  description:
    "Rapporte au garage les offres trouvées pendant la recherche web. À appeler une seule fois, à la fin. Uniquement des offres vues sur des pages réelles, avec leur URL exacte.",
  strict: true,
  input_schema: {
    type: "object" as const,
    properties: {
      offres: {
        type: "array",
        items: {
          type: "object",
          properties: {
            url: { type: "string", description: "URL exacte de l'annonce" },
            titre: { type: "string" },
            prix: { type: "number", description: "Prix de la pièce en euros TTC, tel qu'affiché" },
            port: { ...nullable("number"), description: "Frais de port vers la France ; 0 si gratuit ; null si non affiché" },
            etat: { type: "string" },
            garantie: nullable("string"),
            delai: nullable("string"),
            compatibilite: { type: "string", enum: ["sure", "a_verifier"] },
            raison_compatibilite: { type: "string" },
            reference: nullable("string"),
            vendeur: nullable("string"),
            extrait_prix: { type: "string" },
          },
          required: ["url", "titre", "prix", "port", "etat", "garantie", "delai", "compatibilite", "raison_compatibilite", "reference", "vendeur", "extrait_prix"],
          additionalProperties: false,
        },
      },
      neuf: {
        anyOf: [
          { type: "null" },
          {
            type: "object",
            properties: {
              url: { type: "string" },
              titre: { type: "string" },
              prix: { type: "number" },
              port: nullable("number"),
              reference: nullable("string"),
            },
            required: ["url", "titre", "prix", "port", "reference"],
            additionalProperties: false,
          },
        ],
      },
      mo_heures: nullable("number"),
      mo_justification: nullable("string"),
      remarque: nullable("string"),
    },
    required: ["offres", "neuf", "mo_heures", "mo_justification", "remarque"],
    additionalProperties: false,
  },
};

interface OffreBrute {
  url: string;
  titre: string;
  prix: number;
  port: number | null;
  etat: string;
  garantie: string | null;
  delai: string | null;
  compatibilite: "sure" | "a_verifier";
  raison_compatibilite: string;
  reference: string | null;
  vendeur: string | null;
  extrait_prix: string;
}

interface Rapport {
  offres: OffreBrute[];
  neuf: { url: string; titre: string; prix: number; port: number | null; reference: string | null } | null;
  mo_heures: number | null;
  mo_justification: string | null;
  remarque: string | null;
}

function systeme(): string {
  return `Tu es l'acheteur de pièces du Garage Marlot, garage automobile indépendant à Ivry-sur-Seine (Val-de-Marne). Nous sommes le ${dateDuJour()}.
Mission : pour la pièce et le véhicule indiqués, trouve sur le web des offres RÉELLES et ACTUELLES de pièces d'occasion (issues de l'économie circulaire : centres VHU agréés, casses, reconditionneurs, plateformes de pièces de réemploi, annonces de professionnels), livrables en France. Puis trouve le prix de la même pièce neuve pour comparer.

Méthode :
1. Plusieurs recherches web ciblées en français : marque, modèle, génération, années, motorisation ou options utiles (« électrique », « rabattable », « avec sonde »…) + « occasion ». Une recherche pour la pièce neuve (référence d'origine si tu la trouves).
2. Ouvre avec web_fetch les annonces les plus prometteuses pour lire le prix exact, les frais de port, l'état, la garantie, le délai et la compatibilité (référence constructeur, années, version).
3. Appelle l'outil rapporter_offres une seule fois, à la fin. N'écris pas de longue réponse en texte.

Règles absolues :
- Chaque offre vient d'une page vue dans tes résultats de recherche ou ouverte : URL exacte de l'annonce (jamais une page d'accueil ni une page de catégorie), prix tel qu'affiché.
- N'invente jamais une offre, un prix, des frais de port, une garantie, un délai ou une référence. Inconnu = null.
- Prix en euros TTC tels qu'affichés. Port : montant affiché pour une livraison en France ; 0 si la livraison gratuite est affichée ; null si rien n'est affiché.
- compatibilite = "sure" seulement si l'annonce correspond explicitement au véhicule : même référence constructeur, ou même modèle + génération + années + options demandées. Sinon "a_verifier", avec la raison précise (ce que le mécano doit contrôler).
- etat : formulation courte en français (« Occasion — bon état », « Reconditionné », « Occasion — rayures légères »…).
- extrait_prix : quelques mots de la page où figure le prix.
- 8 offres au maximum, avec prix visible, vendeur en Union européenne livrant en France.
- neuf : la même pièce neuve (origine ou qualité équivalente) chez un distributeur en ligne français, avec prix et port ; null si aucun prix fiable.
- mo_heures : temps de main-d'œuvre estimé (barème habituel) pour remplacer cette pièce sur ce véhicule ; mo_justification : une phrase qui dit que c'est une estimation et sur quoi elle repose.
- remarque : une phrase utile au mécano (exemple : nombre de broches du connecteur à vérifier), ou null.`;
}

function demandeTexte(v: VehiculeInfo, piece: string): string {
  const ligne = (label: string, val?: string | null) => (val ? `- ${label} : ${val}\n` : "");
  return `Véhicule :
${ligne("Immatriculation", v.immatriculation)}${ligne("Marque", v.marque)}${ligne("Modèle", v.modele)}${ligne("Version", v.version)}${ligne("Motorisation", v.motorisation)}${ligne("Énergie", v.energie)}${ligne("VIN", v.vin)}${ligne("1re immatriculation", v.date_premiere_immatriculation)}
Pièce recherchée : « ${piece} »`;
}

export function domaine(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function cleUrl(u: string): { complete: string; chemin: string } | null {
  try {
    const url = new URL(u);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    url.hash = "";
    for (const k of [...url.searchParams.keys()]) if (/^(utm_|gclid|fbclid|srsltid|_gl)/i.test(k)) url.searchParams.delete(k);
    const hote = url.hostname.replace(/^www\./, "").toLowerCase();
    const chemin = decodeURIComponent(url.pathname).replace(/\/+$/, "").toLowerCase();
    return { complete: `${hote}${chemin}${url.search}`.toLowerCase(), chemin: `${hote}${chemin}` };
  } catch {
    return null;
  }
}

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15";

async function lireDebut(rep: Response, max: number): Promise<string> {
  if (!rep.body) return "";
  const lecteur = rep.body.getReader();
  const morceaux: Uint8Array[] = [];
  let total = 0;
  while (total < max) {
    const { value, done } = await lecteur.read();
    if (done || !value) break;
    morceaux.push(value);
    total += value.byteLength;
  }
  lecteur.cancel().catch(() => {});
  const tout = new Uint8Array(total);
  let pos = 0;
  for (const m of morceaux) {
    tout.set(m.subarray(0, Math.min(m.byteLength, total - pos)), pos);
    pos += m.byteLength;
    if (pos >= total) break;
  }
  return new TextDecoder().decode(tout);
}

function decoderEntites(s: string): string {
  return s.replace(/&amp;/g, "&").replace(/&#x2F;/gi, "/").replace(/&#47;/g, "/").replace(/&quot;/g, '"');
}

function extraireImage(html: string, base: string): string | null {
  const motifs = [
    /<meta[^>]+(?:property|name)=["'](?:og:image(?::secure_url|:url)?|twitter:image(?::src)?)["'][^>]*content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["'](?:og:image(?::secure_url|:url)?|twitter:image(?::src)?)["']/i,
    /"image"\s*:\s*\[?\s*"(https?:[^"]+)"/i,
  ];
  for (const m of motifs) {
    const r = html.match(m);
    if (r?.[1]) {
      try {
        const url = new URL(decoderEntites(r[1].replace(/\\\//g, "/")), base);
        if (url.protocol === "https:" || url.protocol === "http:") return url.toString();
      } catch {
        // ignorée
      }
    }
  }
  return null;
}

function prixPresent(html: string, prix: number): boolean {
  const propre = html.replace(/[   ]/g, " ");
  const entier = Math.floor(prix);
  const cents = prix.toFixed(2);
  const variantes = new Set<string>([cents.replace(".", ","), cents]);
  const milliers = (n: string, sep: string) => n.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  if (entier >= 1000) {
    variantes.add(`${milliers(String(entier), " ")},${cents.slice(-2)}`);
    variantes.add(`${milliers(String(entier), ".")},${cents.slice(-2)}`);
  }
  if (Number.isInteger(prix)) {
    for (const s of [`${entier} €`, `${entier}€`, `${entier},00`, `${entier}.00`, `"price":"${entier}"`, `"price":${entier}`]) variantes.add(s);
  }
  for (const v of variantes) if (propre.includes(v)) return true;
  return false;
}

async function inspecterPage(url: string, prix: number): Promise<{ photo: string | null; prix_verifie: boolean; mort: boolean }> {
  const ctrl = new AbortController();
  const minuteur = setTimeout(() => ctrl.abort(), 6500);
  try {
    const rep = await fetch(url, {
      headers: { "User-Agent": UA, "Accept-Language": "fr-FR,fr;q=0.9", Accept: "text/html,application/xhtml+xml" },
      redirect: "follow",
      signal: ctrl.signal,
    });
    if (rep.status === 404 || rep.status === 410) return { photo: null, prix_verifie: false, mort: true };
    if (!rep.ok) return { photo: null, prix_verifie: false, mort: false };
    const html = await lireDebut(rep, 900_000);
    return { photo: extraireImage(html, rep.url || url), prix_verifie: prixPresent(html, prix), mort: false };
  } catch {
    return { photo: null, prix_verifie: false, mort: false };
  } finally {
    clearTimeout(minuteur);
  }
}

const arrondi2 = (n: number) => Math.round(n * 100) / 100;

export async function pieces(req: Request): Promise<Response> {
  const { vehicule, piece, vehicule_id } = await lireJson<{ vehicule: VehiculeInfo; piece: string; vehicule_id?: string | null }>(req);
  if (!piece?.trim()) throw new HttpError(400, "piece", "Dis ou écris la pièce recherchée.");
  if (!vehicule?.marque && !vehicule?.modele) throw new HttpError(400, "vehicule", "Identifie d'abord le véhicule (carte grise ou plaque).");
  exigerCleIA();

  return sse(async (envoyer) => {
    const dureeMax = Number(Deno.env.get("DUREE_MAX_RECHERCHE_S") ?? "135") * 1000;
    const ctrl = new AbortController();
    const minuteur = setTimeout(() => ctrl.abort(), dureeMax);

    const sources = new Map<string, SourceVue>();
    const urlsVues = new Set<string>();
    const cheminsVus = new Set<string>();
    const requetes: string[] = [];

    const memoriser = (url: string) => {
      const k = cleUrl(url);
      if (!k) return;
      urlsVues.add(k.complete);
      cheminsVus.add(k.chemin);
    };
    const ajouterSource = (url: string, titre: string) => {
      memoriser(url);
      const k = cleUrl(url);
      if (!k || sources.has(k.complete)) return;
      const s: SourceVue = { url, site: domaine(url), titre: titre || domaine(url) };
      sources.set(k.complete, s);
      envoyer("site", s);
    };

    envoyer("etape", { etape: "recherche" });

    const messages: MessageParam[] = [{ role: "user", content: demandeTexte(vehicule, piece.trim()) }];
    let rapport: Rapport | null = null;
    let relance = false;

    try {
      for (let tour = 0; tour < 6 && !rapport; tour++) {
        const flux = ouvrirFlux(
          SONNET,
          {
            max_tokens: 16000,
            output_config: { effort: "medium" },
            system: systeme(),
            tools: [
              {
                type: "web_search_20260209",
                name: "web_search",
                max_uses: 6,
                user_location: { type: "approximate", city: "Ivry-sur-Seine", region: "Île-de-France", country: "FR", timezone: "Europe/Paris" },
              },
              { type: "web_fetch_20260209", name: "web_fetch", max_uses: 6, max_content_tokens: 12000 },
              OUTIL_RAPPORT,
            ],
            messages,
          },
          ctrl.signal,
        );

        const blocs = new Map<number, { type: string; nom: string; json: string; initiale?: Record<string, unknown> }>();
        for await (const ev of flux) {
          if (ev.type === "content_block_start") {
            const b = ev.content_block;
            if (b.type === "server_tool_use") {
              const initiale = b.input && typeof b.input === "object" && Object.keys(b.input).length ? (b.input as Record<string, unknown>) : undefined;
              blocs.set(ev.index, { type: b.type, nom: b.name, json: "", initiale });
            } else if (b.type === "tool_use") {
              blocs.set(ev.index, { type: b.type, nom: b.name, json: "" });
              envoyer("etape", { etape: "redaction" });
            } else if (b.type === "web_search_tool_result") {
              if (Array.isArray(b.content)) for (const r of b.content) ajouterSource(r.url, r.title);
            } else if (b.type === "web_fetch_tool_result") {
              const c = b.content;
              if (c.type === "web_fetch_result") {
                ajouterSource(c.url, c.content?.title ?? "");
                const src = c.content?.source as { type?: string; data?: string } | undefined;
                if (src?.type === "text" && typeof src.data === "string") {
                  for (const m of src.data.matchAll(/https?:\/\/[^\s"'<>()\]]+/g)) memoriser(m[0]);
                }
              }
            }
          } else if (ev.type === "content_block_delta") {
            if (ev.delta.type === "input_json_delta") {
              const bl = blocs.get(ev.index);
              if (bl) bl.json += ev.delta.partial_json;
            } else if (ev.delta.type === "text_delta") {
              envoyer("note", { texte: ev.delta.text });
            }
          } else if (ev.type === "content_block_stop") {
            const bl = blocs.get(ev.index);
            if (bl?.type === "server_tool_use") {
              try {
                // L'entrée arrive soit en morceaux (appel direct), soit complète dès le début (appel lancé
                // depuis le filtrage dynamique) : on prend ce qui est disponible.
                const entree = (bl.json ? JSON.parse(bl.json) : bl.initiale ?? {}) as { query?: string; url?: string };
                if (bl.nom === "web_search" && entree.query) {
                  requetes.push(entree.query);
                  envoyer("requete", { texte: entree.query });
                } else if (bl.nom === "web_fetch" && entree.url) {
                  memoriser(entree.url);
                  envoyer("ouverture", { url: entree.url, site: domaine(entree.url) });
                }
              } catch {
                // entrée partielle : ignorée
              }
            }
          }
        }

        const final = await flux.finalMessage();
        verifierFin(final);
        const outil = final.content.find((b) => b.type === "tool_use" && b.name === "rapporter_offres");
        if (outil && outil.type === "tool_use") {
          if (final.stop_reason === "max_tokens") throw new HttpError(502, "tronque", "La réponse de l'IA a été coupée. Relance la recherche.");
          rapport = outil.input as Rapport;
          break;
        }
        messages.push({ role: "assistant", content: final.content });
        if (final.stop_reason === "pause_turn") continue;
        if (relance) break;
        relance = true;
        messages.push({ role: "user", content: "Appelle maintenant l'outil rapporter_offres avec les offres que tu as réellement vues (liste vide si aucune)." });
      }
    } finally {
      clearTimeout(minuteur);
    }

    if (!rapport) throw new HttpError(502, "sans_resultat", "L'IA n'a pas rendu de résultat. Relance la recherche.");

    // ---- vérification des offres
    envoyer("etape", { etape: "verification" });
    const vuA = new Date().toISOString();
    let rejetees = 0;
    const candidates = (rapport.offres ?? []).filter((o) => {
      const k = cleUrl(o.url);
      const ok =
        k !== null &&
        (urlsVues.has(k.complete) || cheminsVus.has(k.chemin)) &&
        typeof o.prix === "number" &&
        o.prix > 0 &&
        o.prix < 20000 &&
        k.chemin.split("/").length > 1;
      if (!ok) rejetees++;
      return ok;
    });

    const inspections = await Promise.all(candidates.map((o) => inspecterPage(o.url, o.prix)));
    const offres: Offre[] = [];
    candidates.forEach((o, i) => {
      const insp = inspections[i];
      if (insp.mort) {
        rejetees++;
        return;
      }
      const port = typeof o.port === "number" && o.port >= 0 ? o.port : null;
      offres.push({
        id: nouvelId("o"),
        site: domaine(o.url),
        url: o.url,
        titre: o.titre,
        prix: arrondi2(o.prix),
        port: port === null ? null : arrondi2(port),
        total: arrondi2(o.prix + (port ?? 0)),
        etat: o.etat,
        garantie: o.garantie,
        delai: o.delai,
        photo: insp.photo,
        compatibilite: o.compatibilite === "sure" ? "sure" : "a_verifier",
        raison_compatibilite: o.raison_compatibilite,
        reference: o.reference,
        vendeur: o.vendeur,
        vu_a: vuA,
        prix_verifie: insp.prix_verifie,
      });
    });
    offres.sort((a, b) => a.total - b.total);

    let neuf: OffreNeuf | null = null;
    if (rapport.neuf && typeof rapport.neuf.prix === "number" && rapport.neuf.prix > 0) {
      const k = cleUrl(rapport.neuf.url);
      if (k && (urlsVues.has(k.complete) || cheminsVus.has(k.chemin))) {
        const insp = await inspecterPage(rapport.neuf.url, rapport.neuf.prix);
        if (!insp.mort) {
          const port = typeof rapport.neuf.port === "number" && rapport.neuf.port >= 0 ? rapport.neuf.port : null;
          neuf = {
            site: domaine(rapport.neuf.url),
            url: rapport.neuf.url,
            titre: rapport.neuf.titre,
            prix: arrondi2(rapport.neuf.prix),
            port: port === null ? null : arrondi2(port),
            total: arrondi2(rapport.neuf.prix + (port ?? 0)),
            reference: rapport.neuf.reference,
            vu_a: vuA,
            prix_verifie: insp.prix_verifie,
          };
        }
      }
    }

    const resultat: ResultatRecherche = {
      offres,
      neuf,
      mo_heures: typeof rapport.mo_heures === "number" && rapport.mo_heures > 0 && rapport.mo_heures < 40 ? rapport.mo_heures : null,
      mo_justification: rapport.mo_justification,
      remarque: rapport.remarque,
      requetes,
      sources: [...sources.values()],
      rejetees,
      termine_le: vuA,
    };

    const id = nouvelId("s");
    const enreg = await db().from("recherches").insert({ id, vehicule, vehicule_id: vehicule_id ?? null, piece: piece.trim(), resultat, cree_le: vuA });
    try {
      verifier(enreg, "Enregistrement de la recherche");
    } catch (e) {
      console.error(e);
    }
    envoyer("resultat", { id, resultat });
  });
}
