// Lecture d'une carte grise (photo) avec claude-sonnet-5-5 : chaque champ part à l'écran dès qu'il est lu.

import { decoupeurLignes, exigerCleIA, fluxTexte, imageBloc, SONNET } from "../_shared/claude.ts";
import { HttpError, lireJson, sse } from "../_shared/http.ts";

const CHAMPS = [
  "immatriculation",
  "marque",
  "modele",
  "version",
  "motorisation",
  "energie",
  "vin",
  "date_premiere_immatriculation",
  "puissance_fiscale",
] as const;

const CONSIGNE = `Lis cette carte grise (certificat d'immatriculation français) et écris exactement ces lignes, dans cet ordre, une par ligne, au format « cle: valeur » :
immatriculation: (case A, au format AB-123-CD)
marque: (case D.1)
modele: (case D.3, dénomination commerciale)
version: (case D.2 : type, variante, version, recopiés tels quels)
motorisation: (cylindrée P.1 en cm³, puissance nette P.2 en kW avec l'équivalent en ch = kW × 1,36 arrondi, et l'énergie P.3 en clair — exemple : « 1 461 cm³ · 66 kW (90 ch) · Diesel »)
energie: (P.3 en clair : Essence, Diesel, Hybride essence, Hybride rechargeable, Électrique, GPL…)
vin: (case E, 17 caractères)
date_premiere_immatriculation: (case B, JJ/MM/AAAA)
puissance_fiscale: (case P.6, en CV, exemple « 5 CV »)
Si une case est illisible ou absente, écris « ? » comme valeur. Ne devine jamais une valeur.
Si l'image n'est pas une carte grise française, écris une seule ligne : erreur: <ce que tu vois>.
Une mention « SPÉCIMEN » sur le document ne change rien : lis les cases normalement.`;

function normaliser(cle: string, valeur: string): { valeur: string | null; alerte?: string } {
  const v = valeur.replace(/^[«"']|[»"']$/g, "").trim();
  if (!v || v === "?" || /^illisible$/i.test(v)) return { valeur: null, alerte: "Illisible sur la photo" };
  if (cle === "immatriculation") {
    const brut = v.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const m = brut.match(/^([A-Z]{2})(\d{3})([A-Z]{2})$/);
    return m ? { valeur: `${m[1]}-${m[2]}-${m[3]}` } : { valeur: v.toUpperCase(), alerte: "Format inhabituel" };
  }
  if (cle === "vin") {
    const vin = v.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (vin.length !== 17) return { valeur: vin, alerte: `${vin.length} caractères au lieu de 17 : à vérifier` };
    if (/[IOQ]/.test(vin)) return { valeur: vin, alerte: "Contient I, O ou Q : à vérifier" };
    return { valeur: vin };
  }
  return { valeur: v };
}

export async function carteGrise(req: Request): Promise<Response> {
  const { image, media_type } = await lireJson<{ image: string; media_type: string }>(req);
  if (!image || image.length < 1000) throw new HttpError(400, "image", "Photo manquante.");
  exigerCleIA();

  return sse(async (envoyer) => {
    const lus: Record<string, string | null> = {};
    let erreur: string | null = null;
    const lignes = decoupeurLignes((ligne) => {
      // Tolère « - **marque :** RENAULT » ou « Marque : RENAULT ».
      const propre = ligne.replace(/^[\s>*•-]+/, "").replace(/\*\*/g, "").replace(/`/g, "");
      const i = propre.indexOf(":");
      if (i < 0) return;
      const cle = propre
        .slice(0, i)
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/\s+/g, "_");
      const brut = propre.slice(i + 1).trim();
      if (cle === "erreur") {
        erreur = brut;
        return;
      }
      if (!(CHAMPS as readonly string[]).includes(cle) || cle in lus) return;
      const { valeur, alerte } = normaliser(cle, brut);
      lus[cle] = valeur;
      envoyer("champ", { cle, valeur, alerte: alerte ?? null });
    });

    await fluxTexte(
      SONNET,
      {
        max_tokens: 4096,
        output_config: { effort: "low" },
        system: "Tu lis des documents de véhicules pour un garage automobile français. Tu recopies ce qui est imprimé, case par case, sans jamais inventer.",
        messages: [{ role: "user", content: [imageBloc(image, media_type), { type: "text", text: CONSIGNE }] }],
      },
      (morceau) => lignes.pousser(morceau),
    );
    lignes.terminer();

    if (erreur) throw new HttpError(422, "pas_carte_grise", `Ce n'est pas une carte grise lisible : ${erreur}`);
    for (const cle of CHAMPS) {
      if (!(cle in lus)) envoyer("champ", { cle, valeur: null, alerte: "Non trouvé sur la photo" });
    }
    envoyer("resultat", { champs: lus });
  });
}
