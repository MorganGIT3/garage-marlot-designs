// Devis et factures en PDF, au logo du Garage Marlot (généré dans le navigateur avec @react-pdf/renderer).

import { Circle, Defs, Document, LinearGradient, Page, Path, Rect, StyleSheet, Stop, Svg, Text, View } from "@react-pdf/renderer";
import type { Garage, Ligne } from "@shared/types.ts";

export interface DonneesDocument {
  type: "devis" | "facture";
  numero: string;
  date: string;
  validiteJours?: number;
  garage: Garage;
  client: { nom: string; adresse?: string | null; telephone?: string | null; email?: string | null } | null;
  vehicule: { libelle: string; immatriculation?: string | null; vin?: string | null; km?: number | null } | null;
  titre: string;
  versions: { nom: string; type: "neuf" | "occasion" | "standard"; lignes: Ligne[] }[];
  tvaPct: number;
  mentions: string;
  mentionOccasion: string | null;
  piedFacture?: string | null;
}

const BLEU = "#1d4ed8";
const BLEU_CLAIR = "#3b82f6";
const VERT = "#15803d";
const GRIS = "#6b7280";
const ENCRE = "#111827";
const LIGNE = "#e5e7eb";

/** Les polices standard des PDF ne connaissent pas les espaces fines d'Intl : on les remplace. */
function t(s: string | null | undefined): string {
  return (s ?? "")
    .replace(/[    ]/g, " ")
    .replace(/≈/g, "env. ")
    .replace(/→/g, "->")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "");
}

function eur(n: number): string {
  const [e, c] = Math.abs(n).toFixed(2).split(".");
  return `${n < 0 ? "-" : ""}${e.replace(/\B(?=(\d{3})+(?!\d))/g, " ")},${c} €`;
}

function qte(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ",").replace(/0$/, "");
}

function dateFr(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));
}

function totaux(lignes: Ligne[], tva: number) {
  const ht = Math.round(lignes.reduce((s, l) => s + (l.prix_unitaire_ht ?? 0) * l.quantite, 0) * 100) / 100;
  const tv = Math.round(ht * tva) / 100;
  return { ht, tva: tv, ttc: Math.round((ht + tv) * 100) / 100 };
}

const s = StyleSheet.create({
  page: { paddingTop: 34, paddingBottom: 58, paddingHorizontal: 36, fontFamily: "Helvetica", fontSize: 9, color: ENCRE },
  entete: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  marque: { flexDirection: "row", alignItems: "center" },
  nomGarage: { fontSize: 17, fontFamily: "Helvetica-Bold", color: ENCRE },
  slogan: { fontSize: 9, color: BLEU_CLAIR, marginTop: 2 },
  coord: { fontSize: 8, color: GRIS, marginTop: 6, lineHeight: 1.45 },
  typeDoc: { fontSize: 24, fontFamily: "Helvetica-Bold", color: BLEU, textAlign: "right", letterSpacing: 1 },
  meta: { fontSize: 9, color: GRIS, textAlign: "right", marginTop: 3 },
  blocs: { flexDirection: "row", marginTop: 20 },
  bloc: { flex: 1, borderWidth: 1, borderColor: LIGNE, borderRadius: 6, padding: 10 },
  blocTitre: { fontSize: 7.5, fontFamily: "Helvetica-Bold", color: GRIS, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4 },
  blocTexte: { fontSize: 9.5, lineHeight: 1.45 },
  gras: { fontFamily: "Helvetica-Bold" },
  titre: { fontSize: 13, fontFamily: "Helvetica-Bold", marginTop: 18, marginBottom: 10 },
  colonnes: { flexDirection: "row" },
  version: { flex: 1, borderWidth: 1, borderColor: LIGNE, borderRadius: 6, overflow: "hidden" },
  versionTete: { paddingHorizontal: 10, paddingVertical: 7, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  versionNom: { fontSize: 10.5, fontFamily: "Helvetica-Bold", color: "#ffffff" },
  ligne: { flexDirection: "row", paddingHorizontal: 10, paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: "#f1f2f4" },
  enteteTable: { flexDirection: "row", paddingHorizontal: 10, paddingVertical: 5, backgroundColor: "#f8fafc", borderBottomWidth: 1, borderBottomColor: LIGNE },
  th: { fontSize: 7.5, fontFamily: "Helvetica-Bold", color: GRIS, textTransform: "uppercase" },
  designation: { flex: 1, paddingRight: 6 },
  source: { fontSize: 7, color: GRIS, marginTop: 1.5 },
  num: { textAlign: "right" },
  totauxBloc: { paddingHorizontal: 10, paddingVertical: 7 },
  totalLigne: { flexDirection: "row", justifyContent: "space-between", marginTop: 2 },
  totalTtc: { flexDirection: "row", justifyContent: "space-between", marginTop: 5, paddingTop: 5, borderTopWidth: 1, borderTopColor: LIGNE },
  economie: { marginTop: 10, padding: 9, borderRadius: 6, backgroundColor: "#ecfdf3", borderWidth: 1, borderColor: "#bbf7d0", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  mention: { marginTop: 12, padding: 9, borderRadius: 6, backgroundColor: "#f8fafc", borderWidth: 1, borderColor: LIGNE, fontSize: 7.5, color: "#374151", lineHeight: 1.45 },
  signature: { marginTop: 14, flexDirection: "row" },
  case: { width: 9, height: 9, borderWidth: 1, borderColor: ENCRE, marginRight: 4 },
  pied: { position: "absolute", bottom: 22, left: 36, right: 36, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: GRIS, borderTopWidth: 1, borderTopColor: LIGNE, paddingTop: 6 },
});

function LogoPdf() {
  return (
    <Svg width={38} height={38} viewBox="0 0 56 56">
      <Defs>
        <LinearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#5b9bff" />
          <Stop offset="1" stopColor="#1d4ed8" />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="56" height="56" rx="14" ry="14" fill="url(#g)" />
      <Path d="M13 41V16.5c0-1.3 1.6-1.9 2.4-.9L28 30.6l12.6-15c.8-1 2.4-.4 2.4.9V41" fill="none" stroke="#ffffff" strokeWidth={5.2} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx="28" cy="43" r="3" fill="#bfdbfe" />
    </Svg>
  );
}

function TableVersion({ v, tva, deux, unique }: { v: DonneesDocument["versions"][number]; tva: number; deux: boolean; unique: boolean }) {
  const tot = totaux(v.lignes, tva);
  const fond = v.type === "occasion" ? VERT : v.type === "neuf" ? "#374151" : BLEU;
  return (
    <View style={[s.version, deux ? { marginHorizontal: 4 } : {}]} wrap={false}>
      {!unique ? (
        <View style={[s.versionTete, { backgroundColor: fond }]}>
          <Text style={s.versionNom}>{t(v.nom)}</Text>
          <Text style={[s.versionNom, { fontSize: 11 }]}>{eur(tot.ttc)} TTC</Text>
        </View>
      ) : null}
      <View style={s.enteteTable}>
        <Text style={[s.th, s.designation]}>Désignation</Text>
        <Text style={[s.th, { width: 30 }, s.num]}>Qté</Text>
        {!deux ? <Text style={[s.th, { width: 70 }, s.num]}>PU HT</Text> : null}
        <Text style={[s.th, { width: 64 }, s.num]}>Total HT</Text>
      </View>
      {v.lignes.map((l) => (
        <View key={l.id} style={s.ligne}>
          <View style={s.designation}>
            <Text>{t(l.libelle)}</Text>
            {l.reference ? <Text style={s.source}>Réf. {t(l.reference)}</Text> : null}
            {l.type === "piece" && l.source && l.source !== "tarif du garage" && l.source !== "tarif garage" ? <Text style={s.source}>{t(`Prix constaté : ${l.source}`)}</Text> : null}
            {l.note ? <Text style={s.source}>{t(l.note)}</Text> : null}
          </View>
          <Text style={[{ width: 30 }, s.num]}>{l.type === "mo" ? `${qte(l.quantite)} h` : qte(l.quantite)}</Text>
          {!deux ? <Text style={[{ width: 70 }, s.num]}>{l.prix_unitaire_ht === null ? "à chiffrer" : eur(l.prix_unitaire_ht)}</Text> : null}
          <Text style={[{ width: 64 }, s.num]}>{l.prix_unitaire_ht === null ? "—" : eur(l.prix_unitaire_ht * l.quantite)}</Text>
        </View>
      ))}
      <View style={s.totauxBloc}>
        <View style={s.totalLigne}>
          <Text style={{ color: GRIS }}>Total HT</Text>
          <Text>{eur(tot.ht)}</Text>
        </View>
        <View style={s.totalLigne}>
          <Text style={{ color: GRIS }}>TVA {String(tva).replace(".", ",")} %</Text>
          <Text>{eur(tot.tva)}</Text>
        </View>
        <View style={s.totalTtc}>
          <Text style={s.gras}>Total TTC</Text>
          <Text style={[s.gras, { fontSize: 11 }]}>{eur(tot.ttc)}</Text>
        </View>
      </View>
    </View>
  );
}

export function DocumentGarage({ d }: { d: DonneesDocument }) {
  const deux = d.versions.length > 1;
  const neuf = d.versions.find((v) => v.type === "neuf");
  const occasion = d.versions.find((v) => v.type === "occasion");
  const economie = neuf && occasion ? totaux(neuf.lignes, d.tvaPct).ttc - totaux(occasion.lignes, d.tvaPct).ttc : 0;
  const g = d.garage;

  return (
    <Document title={`${d.type === "devis" ? "Devis" : "Facture"} ${d.numero} — ${g.nom}`} author={g.nom} language="fr-FR">
      <Page size="A4" style={s.page}>
        <View style={s.entete}>
          <View>
            <View style={s.marque}>
              <LogoPdf />
              <View style={{ marginLeft: 9 }}>
                <Text style={s.nomGarage}>{t(g.nom)}</Text>
                <Text style={s.slogan}>{t(g.slogan)}</Text>
              </View>
            </View>
            <Text style={s.coord}>
              {t(`${g.adresse} — ${g.code_postal} ${g.ville}`)}
              {"\n"}
              {t(`Tél. ${g.telephone} — ${g.email}`)}
              {"\n"}
              {t(`SIRET ${g.siret} — TVA ${g.tva_intra}`)}
            </Text>
          </View>
          <View>
            <Text style={s.typeDoc}>{d.type === "devis" ? "DEVIS" : "FACTURE"}</Text>
            <Text style={s.meta}>N° {t(d.numero)}</Text>
            <Text style={s.meta}>Le {dateFr(d.date)}</Text>
            {d.type === "devis" && d.validiteJours ? <Text style={s.meta}>Valable {d.validiteJours} jours</Text> : null}
          </View>
        </View>

        <View style={s.blocs}>
          <View style={[s.bloc, { marginRight: 8 }]}>
            <Text style={s.blocTitre}>Client</Text>
            {d.client ? (
              <Text style={s.blocTexte}>
                <Text style={s.gras}>{t(d.client.nom)}</Text>
                {d.client.adresse ? `\n${t(d.client.adresse)}` : ""}
                {d.client.telephone ? `\n${t(d.client.telephone)}` : ""}
              </Text>
            ) : (
              <Text style={[s.blocTexte, { color: GRIS }]}>Client de passage</Text>
            )}
          </View>
          <View style={s.bloc}>
            <Text style={s.blocTitre}>Véhicule</Text>
            {d.vehicule ? (
              <Text style={s.blocTexte}>
                <Text style={s.gras}>{t(d.vehicule.libelle)}</Text>
                {d.vehicule.immatriculation ? `\nImmatriculation : ${t(d.vehicule.immatriculation)}` : ""}
                {d.vehicule.vin ? `\nVIN : ${t(d.vehicule.vin)}` : ""}
                {d.vehicule.km ? `\nKilométrage : ${d.vehicule.km.toLocaleString("fr-FR").replace(/[  ]/g, " ")} km` : ""}
              </Text>
            ) : (
              <Text style={[s.blocTexte, { color: GRIS }]}>—</Text>
            )}
          </View>
        </View>

        <Text style={s.titre}>{t(d.titre)}</Text>
        {deux ? <Text style={{ color: GRIS, marginTop: -6, marginBottom: 8 }}>Deux versions au choix du client : pièce neuve ou pièce issue de l'économie circulaire.</Text> : null}

        <View style={deux ? [s.colonnes, { marginHorizontal: -4 }] : {}}>
          {d.versions.map((v, i) => (
            <TableVersion key={i} v={v} tva={d.tvaPct} deux={deux} unique={!deux && v.type === "standard"} />
          ))}
        </View>

        {deux && economie > 0 ? (
          <View style={s.economie} wrap={false}>
            <Text style={[s.gras, { color: VERT, fontSize: 10 }]}>Économie avec la pièce d'occasion</Text>
            <Text style={[s.gras, { color: VERT, fontSize: 13 }]}>{eur(economie)} TTC</Text>
          </View>
        ) : null}

        {d.mentionOccasion ? (
          <View style={s.mention} wrap={false}>
            <Text>
              <Text style={s.gras}>Pièces issues de l'économie circulaire — </Text>
              {t(d.mentionOccasion)}
            </Text>
          </View>
        ) : null}

        {d.mentions ? <Text style={[s.mention, { backgroundColor: "#ffffff" }]}>{t(d.mentions)}</Text> : null}
        {d.piedFacture ? <Text style={[s.mention, { backgroundColor: "#ffffff" }]}>{t(d.piedFacture)}</Text> : null}

        {d.type === "devis" ? (
          <View style={s.signature} wrap={false}>
            <View style={[s.bloc, { marginRight: 8 }]}>
              <Text style={s.blocTitre}>Version choisie</Text>
              {deux ? (
                d.versions.map((v, i) => (
                  <View key={i} style={{ flexDirection: "row", alignItems: "center", marginTop: 4 }}>
                    <View style={s.case} />
                    <Text>{t(v.nom)}</Text>
                  </View>
                ))
              ) : (
                <Text style={{ marginTop: 4 }}>Devis unique</Text>
              )}
            </View>
            <View style={[s.bloc, { minHeight: 64 }]}>
              <Text style={s.blocTitre}>Bon pour accord — date et signature</Text>
            </View>
          </View>
        ) : null}

        <View style={s.pied} fixed>
          <Text>{t(`${g.nom} — ${g.slogan}`)}</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
