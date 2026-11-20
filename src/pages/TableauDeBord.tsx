// Tableau de bord : la fonction n°1 en haut, puis l'atelier du jour, le CA de la semaine, les devis et les rappels.

import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRight, BellRing, Clock3, FileClock, SquareKanban, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { ETAPE_LIBELLE } from "@shared/types.ts";
import { ConteneurPage, HeroTableau } from "@/designs/actif";
import { Tuile } from "@/components/ui/divers";
import { Cascade, Compteur, Element } from "@/components/anim/anim";
import { Plaque } from "@/components/vehicule/Plaque";
import { Silhouette } from "@/components/vehicule/Silhouette";
import { dateCourte, dateLongue, euro, euroRond, heureParlee, ilYa, isoJourParis } from "@/lib/format";
import { useCouleursTheme } from "@/lib/theme";
import { calculerEcheances, rappelAFaire } from "@/lib/rappels";
import { totalDevisTtc } from "@/lib/totaux";
import { cn } from "@/lib/utils";
import { useDonnees } from "@/store/donnees";
import { COULEURS } from "./atelier/commun";

function jourDecale(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function Kpi({
  icone,
  titre,
  valeur,
  format,
  bas,
  vers,
  ton,
}: {
  icone: React.ReactNode;
  titre: string;
  valeur: number;
  format?: (n: number) => string;
  bas: React.ReactNode;
  vers: string;
  ton: "bleu" | "vert" | "ambre" | "violet";
}) {
  return (
    <Element>
      <Link to={vers} className="kpi carte group flex h-full flex-col p-4 transition-colors hover:border-ligne-2">
        <div className="flex items-center justify-between">
          <Tuile ton={ton} className="size-9 rounded-[10px] [&_svg]:size-[18px]">
            {icone}
          </Tuile>
          <ArrowRight className="size-4 text-pale transition-transform group-hover:translate-x-0.5" />
        </div>
        <div className="kpi-titre mt-3 text-[12.5px] font-medium text-doux">{titre}</div>
        <div className="kpi-valeur mt-0.5 text-[26px] font-extrabold leading-tight tracking-tight sm:text-[30px]">
          <Compteur valeur={valeur} format={format ?? ((n) => String(Math.round(n)))} duree={1.1} />
        </div>
        <div className="mt-1 text-xs text-doux">{bas}</div>
      </Link>
    </Element>
  );
}

function InfoBulle({ active, payload }: { active?: boolean; payload?: { payload: { libelle: string; ht: number; nb: number } }[] }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-xl border border-ligne-2 bg-carte-2 px-3 py-2 text-xs shadow-xl">
      <div className="font-semibold first-letter:uppercase text-texte">{p.libelle}</div>
      <div className="mt-0.5 text-doux">
        <span className="font-semibold text-texte tabular">{euro(p.ht)}</span> HT · {p.nb} facture{p.nb > 1 ? "s" : ""}
      </div>
    </div>
  );
}

export default function PageTableauDeBord() {
  const navigate = useNavigate();
  const c = useCouleursTheme();
  const d = useDonnees();
  const { interventions, atelier, vehicules, clients, devis, rappels, reglages, recherches } = d;

  const stats = useMemo(() => {
    const auj = isoJourParis();
    const jours = Array.from({ length: 7 }, (_, i) => jourDecale(auj, i - 6));
    const parJour = jours.map((j) => {
      const du = interventions.filter((it) => it.date === j);
      return {
        jour: j,
        court: new Intl.DateTimeFormat("fr-FR", { weekday: "short", timeZone: "UTC" }).format(new Date(`${j}T12:00:00Z`)).replace(".", ""),
        libelle: dateLongue(`${j}T12:00:00Z`),
        ht: Math.round(du.reduce((s, it) => s + it.total_ht, 0)),
        nb: du.length,
        aujourdhui: j === auj,
      };
    });
    const semaine = parJour.reduce((s, x) => s + x.ht, 0);
    const avant = interventions.filter((it) => it.date >= jourDecale(auj, -13) && it.date <= jourDecale(auj, -7)).reduce((s, it) => s + it.total_ht, 0);
    const enAttente = devis.filter((x) => x.statut === "en_attente");
    const echeances = calculerEcheances({ vehicules, clients, rappels, atelier, reglages }).filter(rappelAFaire);
    const mois = new Date().toISOString().slice(0, 7);
    const duMois = recherches.filter((r) => r.cree_le.startsWith(mois));
    const economies = duMois.reduce((s, r) => {
      const o = r.resultat.offres[0];
      return s + (o && r.resultat.neuf ? Math.max(0, r.resultat.neuf.total - o.total) : 0);
    }, 0);
    return {
      parJour,
      semaine,
      evolution: avant > 0 ? Math.round(((semaine - avant) / avant) * 100) : null,
      enAttente,
      montantAttente: enAttente.reduce((s, x) => s + totalDevisTtc(x, reglages.tva_pct), 0),
      echeances,
      recherchesMois: duMois.length,
      economies,
    };
  }, [interventions, devis, vehicules, clients, rappels, atelier, reglages, recherches]);

  const cartes = useMemo(() => {
    const ordre = ["prete", "reparation", "attente_piece", "diagnostic", "arrivee", "rendue"];
    return [...atelier].sort((a, b) => ordre.indexOf(a.etape) - ordre.indexOf(b.etape));
  }, [atelier]);
  const enCours = atelier.filter((c) => c.etape !== "rendue").length;
  const pretes = atelier.filter((c) => c.etape === "prete").length;

  return (
    <ConteneurPage>
      <HeroTableau recherchesMois={stats.recherchesMois} economies={stats.economies} surTrouver={() => navigate("/pieces")} />

      {/* Chiffres clés */}
      <Cascade className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4" delai={0.1}>
        <Kpi icone={<SquareKanban />} titre="À l'atelier aujourd'hui" valeur={enCours} bas={pretes ? `${pretes} prête${pretes > 1 ? "s" : ""} à rendre` : "en cours"} vers="/atelier" ton="bleu" />
        <Kpi
          icone={<Wallet />}
          titre="CA de la semaine (HT)"
          valeur={stats.semaine}
          format={euroRond}
          bas={
            stats.evolution === null ? (
              "7 derniers jours"
            ) : (
              <span className={cn("inline-flex items-center gap-1 font-semibold", stats.evolution >= 0 ? "text-vert-texte" : "text-rouge-texte")}>
                {stats.evolution >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
                {stats.evolution >= 0 ? "+" : ""}
                {stats.evolution} % vs semaine d'avant
              </span>
            )
          }
          vers="/factures"
          ton="vert"
        />
        <Kpi icone={<FileClock />} titre="Devis en attente" valeur={stats.enAttente.length} bas={`${euroRond(stats.montantAttente)} TTC à signer`} vers="/clients" ton="violet" />
        <Kpi icone={<BellRing />} titre="Rappels à faire" valeur={stats.echeances.length} bas="révisions et contrôles techniques" vers="/rappels" ton="ambre" />
      </Cascade>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Graphique */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="carte p-4 sm:p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-bold">Chiffre d'affaires HT par jour</h3>
            <span className="text-xs text-doux">7 derniers jours</span>
          </div>
          <div className="mt-4 h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.parJour} margin={{ top: 22, right: 4, bottom: 0, left: -12 }} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke={c.ligne} />
                <XAxis dataKey="court" tickLine={false} axisLine={false} tick={{ fill: c.doux, fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: c.pale, fontSize: 11 }} width={44} tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 100) / 10} k` : String(v))} />
                <Tooltip cursor={{ fill: c.survol }} content={<InfoBulle />} />
                <Bar dataKey="ht" fill={c.accent} radius={[4, 4, 0, 0]} maxBarSize={34} animationDuration={900}>
                  <LabelList
                    dataKey="ht"
                    position="top"
                    content={(p) => {
                      const { x, y, width, index, value } = p as { x: number; y: number; width: number; index: number; value: number };
                      if (index !== stats.parJour.length - 1 || !value) return null;
                      return (
                        <text x={x + width / 2} y={y - 7} textAnchor="middle" fill={c.texte} fontSize={12} fontWeight={700}>
                          {euroRond(value)}
                        </text>
                      );
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Atelier du jour */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="carte overflow-hidden">
          <div className="flex items-center justify-between border-b border-ligne px-4 py-3.5">
            <h3 className="font-bold">À l'atelier aujourd'hui</h3>
            <Link to="/atelier" className="text-[13px] font-semibold text-bleu-clair">
              Ouvrir l'atelier
            </Link>
          </div>
          <div className="max-h-[260px] divide-y divide-ligne/60 overflow-y-auto scrollbar-fine">
            {cartes.map((c) => {
              const v = vehicules.find((x) => x.id === c.vehicule_id);
              if (!v) return null;
              return (
                <Link key={c.id} to="/atelier" className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-carte-2">
                  <Silhouette carrosserie={v.carrosserie} couleur={v.couleur_hex} className="w-[62px] shrink-0" ombre={false} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-semibold">
                      {v.marque} {v.modele}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2">
                      <Plaque numero={v.immatriculation} departement={v.departement} taille="xs" />
                      {c.heure_promise && c.etape !== "rendue" ? (
                        <span className="flex shrink-0 items-center gap-1 whitespace-nowrap text-[11.5px] text-doux">
                          <Clock3 className="size-3" />
                          {heureParlee(c.heure_promise)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-1 text-[11.5px] font-bold"
                    style={{ background: `${COULEURS[c.etape].hex}22`, color: COULEURS[c.etape].hex }}
                  >
                    {ETAPE_LIBELLE[c.etape]}
                  </span>
                </Link>
              );
            })}
          </div>
        </motion.div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="carte overflow-hidden">
          <div className="flex items-center justify-between border-b border-ligne px-4 py-3.5">
            <h3 className="font-bold">Devis en attente</h3>
            <span className="text-xs text-doux">{stats.enAttente.length}</span>
          </div>
          <div className="divide-y divide-ligne/60">
            {stats.enAttente.slice(0, 5).map((x) => {
              const c = clients.find((y) => y.id === x.client_id);
              const v = vehicules.find((y) => y.id === x.vehicule_id);
              return (
                <Link key={x.id} to={c ? `/clients/${c.id}` : "/clients"} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-carte-2">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-semibold first-letter:uppercase">{x.titre}</div>
                    <div className="truncate text-xs text-doux">
                      {x.numero} · {c ? `${c.prenom} ${c.nom}` : "Client de passage"}
                      {v ? ` · ${v.modele}` : ""} · {ilYa(x.cree_le)}
                    </div>
                  </div>
                  <span className="text-sm font-bold tabular">{euro(totalDevisTtc(x, reglages.tva_pct))}</span>
                </Link>
              );
            })}
            {stats.enAttente.length === 0 ? <p className="px-4 py-6 text-center text-sm text-doux">Aucun devis en attente.</p> : null}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="carte overflow-hidden">
          <div className="flex items-center justify-between border-b border-ligne px-4 py-3.5">
            <h3 className="font-bold">Rappels à faire</h3>
            <Link to="/rappels" className="text-[13px] font-semibold text-bleu-clair">
              Préparer les SMS
            </Link>
          </div>
          <div className="divide-y divide-ligne/60">
            {stats.echeances.slice(0, 5).map((e) => (
              <Link key={e.cle} to="/rappels" className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-carte-2">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-semibold">
                    {e.client.prenom} {e.client.nom} · {e.vehicule.modele}
                  </div>
                  <div className="truncate text-xs text-doux">
                    {e.motif === "ct" ? "Contrôle technique" : "Révision"} · échéance {dateCourte(e.echeance)}
                  </div>
                </div>
                <span className={cn("text-xs font-bold", e.joursRestants < 0 ? "text-rouge-texte" : e.joursRestants <= 15 ? "text-ambre" : "text-doux")}>
                  {e.joursRestants < 0 ? `${-e.joursRestants} j de retard` : `J−${e.joursRestants}`}
                </span>
              </Link>
            ))}
          </div>
        </motion.div>
      </div>
    </ConteneurPage>
  );
}
