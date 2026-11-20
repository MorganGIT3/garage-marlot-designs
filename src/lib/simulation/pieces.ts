// Mode démo : recherche de pièces simulée (sites, requêtes, offres, prix neuf), avec des sites fictifs.

import type { Offre, OffreNeuf, ResultatRecherche, SourceVue, VehiculeInfo } from "@shared/types.ts";
import { useDonnees } from "@/store/donnees";
import { arrondi2, id } from "@/lib/utils";
import { choisir, graine, normaliser, pause, type Emettre } from "./outils";

interface Profil {
  cle: string;
  mots: string[];
  neuf: number;
  occasion: [number, number];
  mo: number;
  forme: "retro" | "optique" | "tournant" | "carrosserie" | "generique";
  remarque: string;
  justification: string;
}

const PROFILS: Profil[] = [
  { cle: "retro", mots: ["retro", "retroviseur"], neuf: 189.9, occasion: [42, 98], mo: 0.8, forme: "retro", remarque: "Vérifie si la glace est chauffante et le nombre de broches du connecteur avant de commander.", justification: "Estimation : dépose du panneau de porte, du rétroviseur et raccordement électrique, environ 0,8 h au barème habituel." },
  { cle: "alternateur", mots: ["alternateur"], neuf: 289, occasion: [79, 165], mo: 1.5, forme: "tournant", remarque: "Contrôle la courroie d'accessoires et le galet en même temps.", justification: "Estimation : dépose de la courroie d'accessoires et de l'alternateur, environ 1,5 h." },
  { cle: "demarreur", mots: ["demarreur"], neuf: 219, occasion: [65, 129], mo: 1.2, forme: "tournant", remarque: "Vérifie l'état de la batterie et des cosses avant de conclure au démarreur.", justification: "Estimation : accès par le dessous, environ 1,2 h." },
  { cle: "phare", mots: ["phare", "projecteur", "optique avant"], neuf: 329, occasion: [89, 189], mo: 0.8, forme: "optique", remarque: "Pense au réglage des projecteurs après le montage.", justification: "Estimation : dépose du bouclier partielle et réglage, environ 0,8 h." },
  { cle: "feu", mots: ["feu arriere", "feu ar", "feu"], neuf: 119, occasion: [32, 69], mo: 0.4, forme: "optique", remarque: "Vérifie le connecteur et le porte-lampe (LED ou ampoules).", justification: "Estimation : dépose du feu par le coffre, environ 0,4 h." },
  { cle: "clim", mots: ["compresseur", "clim"], neuf: 449, occasion: [139, 259], mo: 2.5, forme: "tournant", remarque: "Prévoir la recharge de gaz et le filtre déshydratant.", justification: "Estimation : vidange du circuit, dépose, repose et recharge, environ 2,5 h." },
  { cle: "essuie", mots: ["essuie", "essuie-glace", "moteur d essuie"], neuf: 139, occasion: [39, 79], mo: 1.0, forme: "tournant", remarque: "Vérifie la tringlerie : elle est souvent en cause.", justification: "Estimation : dépose de l'auvent et de la tringlerie, environ 1 h." },
  { cle: "pare-chocs", mots: ["pare-choc", "parechoc", "pare choc", "bouclier"], neuf: 279, occasion: [85, 169], mo: 1.2, forme: "carrosserie", remarque: "Pièce souvent à peindre : prévois la peinture si la teinte n'est pas la même.", justification: "Estimation : dépose et repose du bouclier, environ 1,2 h hors peinture." },
  { cle: "turbo", mots: ["turbo"], neuf: 890, occasion: [319, 529], mo: 3.5, forme: "tournant", remarque: "Change les joints et contrôle l'arrivée d'huile en même temps.", justification: "Estimation : dépose de la ligne d'échappement avant et du turbo, environ 3,5 h." },
  { cle: "boite", mots: ["boite", "boîte"], neuf: 2490, occasion: [590, 990], mo: 6, forme: "generique", remarque: "Demande le kilométrage de la boîte et la garantie avant de valider.", justification: "Estimation : dépose et repose de la boîte de vitesses, environ 6 h." },
];

const GENERIQUE: Profil = {
  cle: "generique",
  mots: [],
  neuf: 249,
  occasion: [69, 149],
  mo: 1,
  forme: "generique",
  remarque: "Compare la référence constructeur de la pièce avec celle de la voiture avant de commander.",
  justification: "Estimation au barème habituel pour ce type de pièce, environ 1 h.",
};

// Sites inventés pour la démo (aucun vrai vendeur).
const SITES_OCCASION = [
  "casse-des-tilleuls.fr",
  "reemploi-autopieces.fr",
  "occazpieces-idf.fr",
  "vhu-valdemarne.fr",
  "recup-piecauto.fr",
  "secondevie-pieces.fr",
  "demonte-occaz.fr",
  "pieces-reemploi-94.fr",
  "labonnecasse-auto.fr",
  "ecopiece-garantie.fr",
  "autorecycl-idf.fr",
  "casse-marlotin.fr",
];
const SITES_NEUF = ["pieces-neuves-direct.fr", "neuf-auto-pieces.fr", "equipauto-neuf.fr"];
const SITES_INFO = ["forum-mecanique-auto.fr", "guide-entretien-voiture.fr", "fiches-techniques-auto.fr"];

function profilDe(piece: string): Profil {
  const p = normaliser(piece);
  return PROFILS.find((x) => x.mots.some((m) => p.includes(normaliser(m)))) ?? GENERIQUE;
}

function majuscule(s: string) {
  const t = s.trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function casse(s: string | null | undefined): string {
  return (s ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .map((m) => (/\d/.test(m) ? m.toUpperCase() : m.charAt(0).toUpperCase() + m.slice(1).toLowerCase()))
    .join(" ");
}

// ------------------------------------------------------------------ photos (illustrations studio)

function photo(forme: Profil["forme"], couleur: string, variante: number): string {
  const rot = ((variante * 37) % 13) - 6;
  const fond = ["#f3f4f6", "#eef2f6", "#f5f3ef", "#eff1f4"][variante % 4];
  const corps =
    forme === "retro"
      ? `<path d="M38 72 C38 54 56 46 78 46 L148 50 C166 52 174 64 172 84 L168 122 C166 140 154 150 134 150 L70 148 C50 147 38 134 38 116 Z" fill="${couleur}"/>
         <path d="M38 72 C38 54 56 46 78 46 L148 50 C166 52 174 64 172 84 L170 96 C120 86 80 84 38 92 Z" fill="#fff" opacity="0.22"/>
         <path d="M52 76 C52 64 64 58 80 58 L144 61 C156 62 160 70 159 84 L156 118 C155 130 147 136 133 136 L76 135 C60 134 52 126 52 114 Z" fill="url(#vitre)"/>
         <path d="M60 70 L120 64 L84 128 L62 126 Z" fill="#fff" opacity="0.18"/>
         <path d="M166 92 L194 86 L196 124 L168 130 Z" fill="#2a2e35"/>`
      : forme === "optique"
        ? `<path d="M30 80 C40 56 80 44 130 46 C160 48 178 62 176 88 L172 128 C170 144 156 152 136 150 L60 144 C40 142 26 126 28 108 Z" fill="#2a2e35"/>
           <path d="M40 84 C48 64 84 56 128 58 C152 60 164 70 163 90 L160 124 C158 136 148 140 132 139 L64 134 C50 133 40 122 41 108 Z" fill="url(#vitre2)" opacity="0.95"/>
           <circle cx="${forme === "optique" ? 82 : 82}" cy="98" r="22" fill="#cfd6df" stroke="#9aa3ae" stroke-width="3"/>
           <circle cx="82" cy="98" r="9" fill="#f8fafc"/>
           <circle cx="132" cy="100" r="15" fill="#cfd6df" stroke="#9aa3ae" stroke-width="3"/>
           <path d="M50 70 L150 64" stroke="#fff" stroke-width="4" opacity="0.5" stroke-linecap="round"/>`
        : forme === "tournant"
          ? `<rect x="46" y="60" width="104" height="84" rx="30" fill="#9aa3ae"/>
             <rect x="46" y="60" width="104" height="30" rx="15" fill="#fff" opacity="0.25"/>
             ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${58 + i * 15}" y="64" width="6" height="76" rx="3" fill="#6b7480"/>`).join("")}
             <circle cx="160" cy="102" r="26" fill="#3a3f47"/>
             <circle cx="160" cy="102" r="17" fill="#7b838e"/>
             <circle cx="160" cy="102" r="6" fill="#2a2e35"/>
             <rect x="30" y="92" width="18" height="20" rx="4" fill="#3a3f47"/>`
          : forme === "carrosserie"
            ? `<path d="M18 92 C24 70 60 62 100 62 C140 62 176 70 182 92 L178 126 C176 138 166 144 150 144 L50 144 C34 144 24 138 22 126 Z" fill="${couleur}"/>
               <path d="M18 92 C24 70 60 62 100 62 C140 62 176 70 182 92 L180 102 C130 92 70 92 20 102 Z" fill="#fff" opacity="0.25"/>
               <rect x="66" y="112" width="68" height="18" rx="6" fill="#1f2329"/>
               <circle cx="44" cy="118" r="8" fill="#1f2329"/><circle cx="156" cy="118" r="8" fill="#1f2329"/>`
            : `<rect x="44" y="58" width="112" height="88" rx="14" fill="#8a929c"/>
               <rect x="44" y="58" width="112" height="28" rx="12" fill="#fff" opacity="0.25"/>
               <circle cx="100" cy="104" r="26" fill="#5e6670"/><circle cx="100" cy="104" r="11" fill="#c9d0d8"/>
               ${[0, 45, 90, 135].map((a) => `<rect x="96" y="74" width="8" height="60" rx="3" fill="#5e6670" transform="rotate(${a} 100 104)"/>`).join("")}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <defs>
      <radialGradient id="f" cx="0.5" cy="0.4" r="0.75"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="${fond}"/></radialGradient>
      <linearGradient id="vitre" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9fb4cc"/><stop offset="0.5" stop-color="#3d4a5c"/><stop offset="1" stop-color="#1c232d"/></linearGradient>
      <linearGradient id="vitre2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef3f9"/><stop offset="1" stop-color="#9fb0c4"/></linearGradient>
    </defs>
    <rect width="200" height="200" fill="url(#f)"/>
    <ellipse cx="100" cy="166" rx="72" ry="9" fill="#000" opacity="0.12"/>
    <g transform="rotate(${rot} 100 100)">${corps}</g>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// ------------------------------------------------------------------ simulation

export async function simulerPieces(corps: { vehicule: VehiculeInfo; piece: string; vehicule_id?: string | null }, emettre: Emettre, signal?: AbortSignal) {
  const { vehicule, piece } = corps;
  const rnd = graine(`${normaliser(piece)}|${vehicule.immatriculation ?? vehicule.modele ?? ""}`);
  const profil = profilDe(piece);
  const marque = casse(vehicule.marque) || "Renault";
  const modele = casse(vehicule.modele) || "Clio";
  const annee = Number((vehicule.date_premiere_immatriculation ?? "").slice(-4)) || 2019;
  const nomPiece = majuscule(piece);
  const vehiculeConnu = corps.vehicule_id ? useDonnees.getState().vehicules.find((v) => v.id === corps.vehicule_id) : null;
  const couleur = vehiculeConnu?.couleur_hex ?? "#8E9499";
  // « Clio V » plutôt que le code type imprimé sur la carte grise.
  const motsVersion = (vehiculeConnu?.version ?? "").split(" ");
  const gen = /^[IVX]+$/.test(motsVersion[1] ?? "") ? `${casse(motsVersion[0])} ${motsVersion[1]}` : modele;
  const reference = `${Math.floor(100000000 + rnd() * 899999999)}${choisir(rnd, ["R", "R", "A", "B"])}`;

  const requetes = [
    `${piece.toLowerCase()} ${marque.toLowerCase()} ${modele.toLowerCase()} occasion`,
    `${piece.toLowerCase()} ${gen.toLowerCase()} ${annee} casse auto`,
    `${piece.toLowerCase()} ${marque.toLowerCase()} ${modele.toLowerCase()} neuf prix`,
  ];

  const sitesMelanges = [...SITES_OCCASION].sort(() => rnd() - 0.5);
  const source = (site: string, i: number): SourceVue => ({
    url: `https://www.${site}/${normaliser(piece).replace(/[^a-z0-9]+/g, "-")}-${normaliser(modele).replace(/[^a-z0-9]+/g, "-")}-${100 + i}`,
    site,
    titre: choisir(rnd, [
      `${nomPiece} ${marque} ${gen} — pièce d'occasion garantie`,
      `${nomPiece} pour ${marque} ${gen} ${annee - 1}-${annee + 3}`,
      `${marque} ${gen} : ${piece.toLowerCase()} d'origine, testé`,
      `${nomPiece} ${gen} — en stock`,
      `Pièces ${marque} ${modele} d'occasion — ${piece.toLowerCase()}`,
    ]),
  });

  const lots: SourceVue[][] = [
    sitesMelanges.slice(0, 6).map(source),
    [...sitesMelanges.slice(6, 10).map((s, i) => source(s, i + 6)), source(choisir(rnd, SITES_INFO), 20)],
    [...SITES_NEUF.map((s, i) => source(s, 30 + i)), source(sitesMelanges[10] ?? SITES_OCCASION[0], 40)],
  ];

  emettre("etape", { etape: "recherche" });
  await pause(700, signal);
  for (let i = 0; i < lots.length; i++) {
    emettre("requete", { texte: requetes[i] });
    await pause(900, signal);
    for (const s of lots[i]) emettre("site", s);
    await pause(1300 + lots[i].length * 120, signal);
    const ouvrir = lots[i].slice(0, i === 2 ? 1 : 2);
    for (const s of ouvrir) {
      emettre("ouverture", { url: s.url, site: s.site });
      await pause(450, signal);
    }
  }
  for (const morceau of ["Je compare les annonces ", "et je vérifie la compatibilité ", `avec la ${modele}…`]) {
    emettre("note", { texte: morceau });
    await pause(380, signal);
  }
  emettre("etape", { etape: "redaction" });
  await pause(1500, signal);
  emettre("etape", { etape: "verification" });
  await pause(1100, signal);

  // ---- offres
  const vuA = new Date().toISOString();
  const nb = 4 + Math.floor(rnd() * 3);
  const etats = ["Occasion — très bon état", "Occasion — bon état", "Reconditionné", "Occasion — rayures légères", "Occasion — à peindre"];
  const garanties = ["3 mois", "6 mois", "1 an", "3 mois", null];
  const delais = ["24-48 h", "48-72 h", "3-5 jours", "48 h", null];
  const ports = [0, 6.9, 9.9, 12.5, 7.5, null];
  const raisonsVerif = [
    "Version non précisée sur l'annonce : vérifier le nombre de broches du connecteur.",
    "Années de compatibilité larges : comparer la référence constructeur.",
    "Pièce à peindre : prévoir la teinte de la voiture.",
    "Option non précisée (rabattable électrique ou non) : à vérifier avec le vendeur.",
  ];
  const offres: Offre[] = [];
  for (let i = 0; i < nb; i++) {
    const s = lots[Math.floor(i / 3) % 2][i % 3] ?? lots[0][0];
    const [min, max] = profil.occasion;
    const prix = arrondi2(Math.round((min + rnd() * (max - min)) * 10) / 10 - 0.1);
    const port = choisir(rnd, ports);
    const etat = choisir(rnd, etats);
    const sure = rnd() < 0.35;
    offres.push({
      id: id("o"),
      site: s.site,
      url: s.url,
      titre: s.titre,
      prix,
      port,
      total: arrondi2(prix + (port ?? 0)),
      etat,
      garantie: choisir(rnd, garanties),
      delai: choisir(rnd, delais),
      photo: photo(profil.forme, etat.includes("peindre") ? "#3b3f45" : couleur, i),
      compatibilite: sure ? "sure" : "a_verifier",
      raison_compatibilite: sure ? `Même référence constructeur (${reference}) que la voiture.` : choisir(rnd, raisonsVerif),
      reference: sure ? reference : null,
      vendeur: null,
      vu_a: vuA,
      prix_verifie: sure || rnd() < 0.5,
    });
  }
  offres.sort((a, b) => a.total - b.total);
  // La moins chère (et souvent la suivante) correspond exactement à la voiture : c'est elle qu'on retient.
  offres.forEach((o, i) => {
    if (i === 0 || (i === 1 && rnd() < 0.7)) {
      o.compatibilite = "sure";
      o.raison_compatibilite = `Même référence constructeur (${reference}) que la voiture.`;
      o.reference = reference;
      o.prix_verifie = true;
      if (o.etat.includes("peindre")) o.etat = "Occasion — très bon état";
      o.photo = photo(profil.forme, couleur, i);
    }
  });

  const siteNeuf = choisir(rnd, SITES_NEUF);
  const prixNeuf = arrondi2(profil.neuf * (0.94 + rnd() * 0.12));
  const portNeuf = choisir(rnd, [0, 0, 5.9]);
  const neuf: OffreNeuf = {
    site: siteNeuf,
    url: lots[2].find((x) => x.site === siteNeuf)?.url ?? `https://www.${siteNeuf}/`,
    titre: `${nomPiece} neuf ${marque} ${modele}`,
    prix: prixNeuf,
    port: portNeuf,
    total: arrondi2(prixNeuf + portNeuf),
    reference,
    vu_a: vuA,
    prix_verifie: true,
  };

  const resultat: ResultatRecherche = {
    offres,
    neuf,
    mo_heures: profil.mo,
    mo_justification: profil.justification,
    remarque: profil.remarque,
    requetes,
    sources: lots.flat(),
    rejetees: Math.floor(rnd() * 3),
    termine_le: vuA,
  };
  emettre("resultat", { id: id("s"), resultat });
}
