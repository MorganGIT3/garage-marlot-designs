// Documents de démo créés pour l'application : carte grise et PV de contrôle technique.
// Informations inventées, mention « SPÉCIMEN » bien visible : on peut filmer sans montrer les papiers d'un vrai client.
// Ils sont lus par l'IA comme une vraie photo (rendus en JPEG).

import type { Client, Vehicule } from "@shared/types.ts";
import { SPECIMEN_CARTE_GRISE as CG } from "@shared/demo.ts";

const POLICE = "Arial, Helvetica, sans-serif";
const MONO = "'Courier New', Courier, monospace";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function guilloche(l: number, h: number, couleurs: string[]): string {
  let s = "";
  for (let k = 0; k < 46; k++) {
    const base = (h / 46) * k + 10;
    const amp = 6 + (k % 5) * 2;
    const per = 70 + (k % 7) * 9;
    let d = `M0 ${base.toFixed(1)}`;
    for (let x = 0; x <= l; x += 16) d += ` L${x} ${(base + Math.sin(x / per + k * 0.7) * amp).toFixed(1)}`;
    s += `<path d="${d}" fill="none" stroke="${couleurs[k % couleurs.length]}" stroke-width="1" opacity="0.55"/>`;
  }
  return s;
}

function filigrane(cx: number, cy: number, angle: number, taille: number): string {
  return `<g transform="translate(${cx} ${cy}) rotate(${angle})">
    <text x="0" y="0" text-anchor="middle" font-family="${POLICE}" font-weight="900" font-size="${taille}" letter-spacing="${taille * 0.08}" fill="rgba(211,47,47,0.10)" stroke="rgba(211,47,47,0.55)" stroke-width="4">SPÉCIMEN</text>
  </g>`;
}

function dateFr(iso: string): string {
  const [a, m, j] = iso.split("-");
  return `${j}/${m}/${a}`;
}

// ------------------------------------------------------------------ carte grise

export function carteGriseSpecimen(): string {
  const L = 1600;
  const H = 1060;
  const champ = (x: number, y: number, code: string, libelle: string, valeur: string, l = 640) => `
    <g transform="translate(${x} ${y})">
      <text x="0" y="0" font-family="${POLICE}" font-size="19" font-weight="700" fill="#1f3a5f">${esc(code)}</text>
      <text x="${code.length > 3 ? 62 : 48}" y="0" font-family="${POLICE}" font-size="15" fill="#4b5d73">${esc(libelle)}</text>
      <text x="0" y="34" font-family="${MONO}" font-size="27" font-weight="700" fill="#101418" textLength="${Math.min(l, valeur.length * 17.5)}" lengthAdjust="spacingAndGlyphs">${esc(valeur)}</text>
    </g>`;
  const d1 = dateFr(CG.date_premiere_immatriculation);
  const ch = Math.round(Number(CG.puissance_kw) * 1.36);
  void ch;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H}" viewBox="0 0 ${L} ${H}">
  <defs>
    <linearGradient id="fond" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#eef3e6"/>
      <stop offset="0.5" stop-color="#f6efe9"/>
      <stop offset="1" stop-color="#e9eef3"/>
    </linearGradient>
  </defs>
  <rect width="${L}" height="${H}" rx="26" fill="url(#fond)"/>
  ${guilloche(L, H, ["#c9dcc0", "#e7c9d2", "#c5d3e3"])}
  <rect x="18" y="18" width="${L - 36}" height="${H - 36}" rx="18" fill="none" stroke="#7d93ad" stroke-width="3"/>

  <rect x="18" y="18" width="${L - 36}" height="92" rx="18" fill="#2c4c74" opacity="0.92"/>
  <text x="60" y="78" font-family="${POLICE}" font-size="40" font-weight="800" fill="#ffffff" letter-spacing="3">CERTIFICAT D'IMMATRICULATION</text>
  <text x="${L - 60}" y="62" text-anchor="end" font-family="${POLICE}" font-size="17" fill="#d6e2f1">N° de formule</text>
  <text x="${L - 60}" y="90" text-anchor="end" font-family="${MONO}" font-size="24" font-weight="700" fill="#ffffff">2020CA17043</text>

  ${champ(60, 170, "A", "Numéro d'immatriculation", CG.immatriculation)}
  ${champ(60, 255, "B", "Date de première immatriculation", d1)}
  ${champ(60, 340, "C.1", "Titulaire : nom, prénom", CG.titulaire)}
  ${champ(60, 425, "C.3", "Adresse", CG.adresse)}
  ${champ(60, 510, "D.1", "Marque", CG.marque)}
  ${champ(60, 595, "D.2", "Type, variante, version", CG.type)}
  ${champ(60, 680, "D.2.1", "Code national d'identification du type", CG.cnit)}
  ${champ(60, 765, "D.3", "Dénomination commerciale", CG.denomination)}
  ${champ(60, 850, "E", "Numéro d'identification du véhicule", CG.vin)}

  ${champ(830, 170, "F.1", "Masse en charge max. (kg)", "1593", 220)}
  ${champ(1100, 170, "F.2", "Masse admissible (kg)", "1593", 200)}
  ${champ(1350, 170, "F.3", "Masse ensemble (kg)", "2393", 200)}
  ${champ(830, 255, "G", "Masse en service (kg)", "1180", 220)}
  ${champ(1100, 255, "G.1", "Poids à vide (kg)", "1095", 200)}
  ${champ(1350, 255, "I", "Date de l'immat.", d1, 220)}
  ${champ(830, 340, "J", "Catégorie (CE)", "M1", 120)}
  ${champ(1000, 340, "J.1", "Genre national", "VP", 120)}
  ${champ(1170, 340, "J.2", "Carrosserie (CE)", "AB", 120)}
  ${champ(1350, 340, "J.3", "Carrosserie", "BERLINE", 200)}
  ${champ(830, 425, "K", "Numéro de réception par type", "e2*2007/46*0644*05", 600)}
  ${champ(830, 510, "P.1", "Cylindrée (cm³)", CG.cylindree, 160)}
  ${champ(1050, 510, "P.2", "Puissance nette max. (kW)", CG.puissance_kw, 160)}
  ${champ(1330, 510, "P.3", "Énergie", CG.energie, 120)}
  ${champ(830, 595, "P.6", "Puissance administrative", CG.puissance_fiscale, 120)}
  ${champ(1050, 595, "Q", "Rapport puissance / masse", "0,06", 160)}
  ${champ(1330, 595, "S.1", "Places assises", "5", 120)}
  ${champ(830, 680, "U.1", "Niveau sonore (dB)", "79", 120)}
  ${champ(1050, 680, "U.2", "Régime moteur (min-1)", "3750", 160)}
  ${champ(1330, 680, "V.7", "CO2 (g/km)", "118", 120)}
  ${champ(830, 765, "V.9", "Classe environnementale", "EURO 6D-TEMP", 300)}
  ${champ(830, 850, "X.1", "Visite technique", "—", 120)}

  <line x1="60" y1="925" x2="${L - 60}" y2="925" stroke="#7d93ad" stroke-width="2" stroke-dasharray="10 8"/>
  <text x="60" y="975" font-family="${POLICE}" font-size="21" font-weight="700" fill="#b71c1c">SPÉCIMEN — DOCUMENT FICTIF SANS VALEUR</text>
  <text x="60" y="1008" font-family="${POLICE}" font-size="17" fill="#4b5d73">Créé pour la démonstration de l'application Garage Marlot. Toutes les informations sont inventées.</text>

  ${filigrane(L / 2, H / 2 + 40, -16, 210)}
</svg>`;
}

// ------------------------------------------------------------------ PV de contrôle technique

function ajouterMois(iso: string, mois: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + mois);
  return d.toISOString().slice(0, 10);
}

export function pvSpecimen(vehicule: Vehicule | null, client: Client | null, aujourdhui = new Date()): string {
  const L = 1240;
  const H = 1754;
  const controle = new Date(aujourdhui.getTime() - 86_400_000).toISOString().slice(0, 10);
  const limite = ajouterMois(controle, 2);
  const immat = vehicule?.immatriculation ?? "FD-552-RX";
  const marque = (vehicule?.marque ?? "Citroën").toUpperCase();
  const modele = (vehicule?.modele ?? "C4 Picasso").toUpperCase();
  const km = vehicule ? Math.round((vehicule.kilometrage + 900) / 10) * 10 : 165400;
  const vin = vehicule?.vin ?? "VF73DBHZTFJ512387";
  const proprio = client ? `${client.nom.toUpperCase()} ${client.prenom.toUpperCase()}` : "LEMAIRE ROMAIN";
  const mec = vehicule?.date_mise_circulation ? dateFr(vehicule.date_mise_circulation) : "14/10/2015";

  const defaut = (y: number, code: string, libelle: string, loc: string, gravite: "MIN" | "MAJ" | "CRI") => {
    const couleur = gravite === "MIN" ? "#8d6e00" : gravite === "MAJ" ? "#c62828" : "#7b1fa2";
    return `<g transform="translate(70 ${y})">
      <text x="0" y="0" font-family="${MONO}" font-size="21" font-weight="700" fill="#1a2330">${esc(code)}</text>
      <text x="170" y="0" font-family="${POLICE}" font-size="21" fill="#1a2330">${esc(libelle)}</text>
      <text x="930" y="0" font-family="${POLICE}" font-size="19" fill="#4b5563">${esc(loc)}</text>
      <rect x="1010" y="-21" width="90" height="28" rx="5" fill="${couleur}" opacity="0.12"/>
      <text x="1055" y="0" text-anchor="middle" font-family="${POLICE}" font-size="18" font-weight="800" fill="${couleur}">${gravite}</text>
    </g>`;
  };
  const ligneInfo = (x: number, y: number, libelle: string, valeur: string) =>
    `<text x="${x}" y="${y}" font-family="${POLICE}" font-size="17" fill="#5b6574">${esc(libelle)}</text>
     <text x="${x}" y="${y + 30}" font-family="${MONO}" font-size="24" font-weight="700" fill="#111827">${esc(valeur)}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H}" viewBox="0 0 ${L} ${H}">
  <rect width="${L}" height="${H}" fill="#fbfbf8"/>
  ${guilloche(L, 260, ["#dde7f2", "#e6eef7"])}
  <rect x="40" y="40" width="${L - 80}" height="${H - 80}" fill="none" stroke="#1f3a5f" stroke-width="2"/>

  <text x="70" y="110" font-family="${POLICE}" font-size="38" font-weight="800" fill="#1f3a5f" letter-spacing="1">PROCÈS-VERBAL DE CONTRÔLE TECHNIQUE</text>
  <text x="70" y="148" font-family="${POLICE}" font-size="20" fill="#374151">Véhicule léger — contrôle périodique</text>
  <text x="${L - 70}" y="110" text-anchor="end" font-family="${MONO}" font-size="20" font-weight="700" fill="#1f3a5f">N° PV 2026-000412</text>

  <rect x="70" y="180" width="${L - 140}" height="108" rx="8" fill="#eef3f9" stroke="#c9d6e6"/>
  <text x="95" y="218" font-family="${POLICE}" font-size="20" font-weight="700" fill="#1f2937">Centre de contrôle des Peupliers (fictif)</text>
  <text x="95" y="248" font-family="${POLICE}" font-size="18" fill="#4b5563">3 avenue des Peupliers — 94200 Ivry-sur-Seine — Agrément S000Z000 (fictif)</text>
  <text x="95" y="274" font-family="${POLICE}" font-size="18" fill="#4b5563">Contrôleur : Agent n° 0000 (fictif)</text>

  ${ligneInfo(70, 340, "Date du contrôle", dateFr(controle))}
  ${ligneInfo(380, 340, "Immatriculation", immat)}
  ${ligneInfo(690, 340, "Date de 1re mise en circulation", mec)}
  ${ligneInfo(70, 430, "Marque / Modèle", `${marque} ${modele}`)}
  ${ligneInfo(690, 430, "Kilométrage relevé", `${km.toLocaleString("fr-FR").replace(/ /g, " ")} km`)}
  ${ligneInfo(70, 520, "N° d'identification (VIN)", vin)}
  ${ligneInfo(690, 520, "Propriétaire", proprio)}

  <rect x="70" y="600" width="${L - 140}" height="118" rx="8" fill="#fdecea" stroke="#e57373" stroke-width="2"/>
  <text x="95" y="645" font-family="${POLICE}" font-size="28" font-weight="900" fill="#b71c1c">RÉSULTAT : DÉFAVORABLE POUR DÉFAILLANCES MAJEURES</text>
  <text x="95" y="690" font-family="${POLICE}" font-size="22" font-weight="700" fill="#1f2937">Contre-visite à effectuer avant le ${dateFr(limite)}</text>

  <text x="70" y="785" font-family="${POLICE}" font-size="24" font-weight="800" fill="#1f3a5f">DÉFAILLANCES CONSTATÉES</text>
  <line x1="70" y1="800" x2="${L - 70}" y2="800" stroke="#1f3a5f" stroke-width="2"/>
  <text x="70" y="840" font-family="${POLICE}" font-size="18" font-weight="700" fill="#6b7280">Défaillances majeures</text>
  ${defaut(885, "1.2.1.b.2", "Disque de frein : usure excessive", "AVG AVD", "MAJ")}
  ${defaut(935, "3.3.1.a.2", "Rétroviseur extérieur : endommagé, mal fixé", "G", "MAJ")}
  ${defaut(985, "4.1.2.a.1", "Feu de croisement : orientation hors tolérance", "AVD", "MAJ")}
  ${defaut(1035, "5.2.3.e.2", "Pneumatique : profondeur de sculpture insuffisante", "ARD", "MAJ")}
  <text x="70" y="1110" font-family="${POLICE}" font-size="18" font-weight="700" fill="#6b7280">Défaillances mineures</text>
  ${defaut(1155, "4.7.1.a.1", "Éclairage plaque arrière : défaut de fonctionnement", "AR", "MIN")}
  ${defaut(1205, "6.1.1.b.1", "Longeron : corrosion légère", "ARG", "MIN")}
  ${defaut(1255, "1.1.14.a.1", "Liquide de frein : niveau proche du minimum", "", "MIN")}

  <line x1="70" y1="1320" x2="${L - 70}" y2="1320" stroke="#c9d6e6" stroke-width="2"/>
  <text x="70" y="1365" font-family="${POLICE}" font-size="18" fill="#4b5563">Les défaillances majeures doivent être réparées puis vérifiées lors d'une contre-visite dans un délai de deux mois.</text>
  <text x="70" y="1395" font-family="${POLICE}" font-size="18" fill="#4b5563">Les défaillances mineures doivent être réparées, sans obligation de contre-visite.</text>
  <text x="${L - 70}" y="1480" text-anchor="end" font-family="${POLICE}" font-size="18" fill="#4b5563">Cachet et signature du contrôleur</text>
  <path d="M900 1545 C930 1500 960 1590 990 1530 S1060 1560 1090 1520" fill="none" stroke="#1f3a5f" stroke-width="3"/>

  <text x="70" y="1640" font-family="${POLICE}" font-size="21" font-weight="800" fill="#b71c1c">SPÉCIMEN — DOCUMENT FICTIF SANS VALEUR</text>
  <text x="70" y="1672" font-family="${POLICE}" font-size="17" fill="#4b5563">Créé pour la démonstration de l'application Garage Marlot. Centre, codes et informations inventés.</text>

  ${filigrane(L / 2, 1000, -28, 190)}
</svg>`;
}

export function telechargerSvgEnImage(svg: string, nom: string) {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0);
    URL.revokeObjectURL(url);
    c.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = nom;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, "image/png");
  };
  img.src = url;
}
