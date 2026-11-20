// Briques partagées par tous les designs : transitions de pages, badges de navigation,
// saisie du code d'accès, page courante. Chaque design n'en fait que l'habillage.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useOutlet } from "react-router-dom";
import { AnimatePresence, motion, useIsPresent, type TargetAndTransition } from "framer-motion";
import { NAVIGATION, type EntreeNav } from "@/components/coquille/navigation";
import { calculerEcheances, rappelAFaire } from "@/lib/rappels";
import { avecServeur } from "@/lib/api";
import { longueurCode, useSession } from "@/store/session";
import { useDonnees } from "@/store/donnees";

export { NAVIGATION, type EntreeNav };

export function useBadges(): Record<string, number> {
  const atelier = useDonnees((s) => s.atelier);
  const messages = useDonnees((s) => s.messages);
  const vehicules = useDonnees((s) => s.vehicules);
  const clients = useDonnees((s) => s.clients);
  const rappels = useDonnees((s) => s.rappels);
  const reglages = useDonnees((s) => s.reglages);
  return useMemo(() => {
    const aValider = messages.filter((m) => m.statut === "a_valider" || m.statut === "transfere").length;
    return {
      "/atelier": atelier.filter((c) => c.etape !== "rendue").length + aValider,
      "/rappels": calculerEcheances({ vehicules, clients, rappels, atelier, reglages }).filter(rappelAFaire).length,
    };
  }, [atelier, messages, vehicules, clients, rappels, reglages]);
}

/** Entrée de navigation de la page affichée (+ son numéro, 1 à 9). */
export function usePageCourante(): { entree: EntreeNav; numero: number } {
  const { pathname } = useLocation();
  const i = Math.max(
    0,
    NAVIGATION.findIndex((e) => pathname.startsWith(e.chemin)),
  );
  return { entree: NAVIGATION[i], numero: i + 1 };
}

/** Page affichée : à jour tant qu'elle est présente, figée pendant son animation de sortie. */
function SortieFigee() {
  const sortie = useOutlet();
  const presente = useIsPresent();
  const derniere = useRef(sortie);
  if (presente) derniere.current = sortie;
  return derniere.current;
}

export interface TransitionPage {
  initial: TargetAndTransition;
  animate: TargetAndTransition;
  exit: TargetAndTransition;
}

export function SortiePages({ transition, className }: { transition: TransitionPage; className?: string }) {
  const { pathname } = useLocation();
  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo({ top: 0 })}>
      <motion.div key={pathname.split("/")[1]} initial={transition.initial} animate={transition.animate} exit={transition.exit} className={className}>
        <SortieFigee />
      </motion.div>
    </AnimatePresence>
  );
}

export function dateDuJour(options: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }): string {
  const t = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", ...options }).format(new Date());
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Numéro de la semaine (ISO 8601) : sert de numéro d'édition, de manche… */
export function numeroSemaine(d = new Date()): number {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const jour = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - jour);
  const debut = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - debut.getTime()) / 86400000 + 1) / 7);
}

/** Dernier chiffre tapé, visible un court instant avant d'être masqué. */
export function useChiffreVisible(code: string, duree = 450): number | null {
  const [visible, setVisible] = useState<number | null>(null);
  const avant = useRef(code.length);
  useEffect(() => {
    const n = code.length;
    const ajout = n > avant.current;
    avant.current = n;
    if (!ajout) {
      setVisible(null);
      return;
    }
    setVisible(n - 1);
    const t = setTimeout(() => setVisible(null), duree);
    return () => clearTimeout(t);
  }, [code, duree]);
  return visible;
}

// ------------------------------------------------------------------ code d'accès

export type EtapeCode = "creer" | "confirmer" | "entrer";

const TEXTES: Record<EtapeCode, { titre: string; aide: string }> = {
  creer: { titre: "Choisis ton code", aide: "4 chiffres. Il sera demandé à chaque ouverture de l'app." },
  confirmer: { titre: "Confirme ton code", aide: "Tape-le une deuxième fois." },
  entrer: { titre: "Code d'accès", aide: "Entre ton code pour ouvrir le garage." },
};

/**
 * Logique de l'écran de code (création au premier lancement, puis saisie).
 * `secousse` s'incrémente à chaque erreur, `succes` passe à vrai juste avant l'ouverture : de quoi animer.
 */
export function useSaisieCode() {
  const verrou = useSession((s) => s.verrou);
  const verifierPin = useSession((s) => s.verifierPin);
  const creerCode = useSession((s) => s.creerCode);
  const deverrouiller = useSession((s) => s.deverrouiller);
  const oublierCode = useSession((s) => s.oublierCode);
  const statut = useSession((s) => s.statut);
  const fixe = verrou === "creer" ? 4 : longueurCode();
  const [code, setCode] = useState("");
  const [premier, setPremier] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [verif, setVerif] = useState(false);
  const [secousse, setSecousse] = useState(0);
  const [succes, setSucces] = useState(false);
  const etape: EtapeCode = verrou === "creer" ? (premier === null ? "creer" : "confirmer") : "entrer";

  const valider = useCallback(
    async (valeur: string) => {
      if (verif || valeur.length < 4) return;
      if (etape === "creer") {
        setPremier(valeur);
        setCode("");
        setErreur(null);
        return;
      }
      if (etape === "confirmer") {
        if (valeur !== premier) {
          setErreur("Les deux codes ne sont pas pareils. Recommence.");
          setPremier(null);
          setCode("");
          setSecousse((n) => n + 1);
          return;
        }
        setVerif(true);
        await creerCode(valeur);
        setSucces(true);
        await new Promise((r) => setTimeout(r, 750));
        deverrouiller();
        return;
      }
      setVerif(true);
      const r = await verifierPin(valeur);
      if (r === true) {
        setSucces(true);
        await new Promise((r2) => setTimeout(r2, 700));
        deverrouiller();
      } else {
        setVerif(false);
        setErreur(r);
        setCode("");
        setSecousse((n) => n + 1);
      }
    },
    [verif, etape, premier, creerCode, deverrouiller, verifierPin],
  );

  const appuyer = useCallback(
    (touche: string) => {
      if (verif) return;
      if (touche === "effacer") {
        setCode((c) => c.slice(0, -1));
        return;
      }
      if (touche === "ok") {
        void valider(code);
        return;
      }
      if (!/^\d$/.test(touche)) return;
      setErreur(null);
      setCode((c) => {
        const n = (c + touche).slice(0, fixe ?? 8);
        if (fixe && n.length === fixe) setTimeout(() => void valider(n), 160);
        return n;
      });
    },
    [code, fixe, valider, verif],
  );

  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) appuyer(e.key);
      else if (e.key === "Backspace") appuyer("effacer");
      else if (e.key === "Enter") appuyer("ok");
    };
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [appuyer]);

  return {
    etape,
    code,
    longueur: fixe ?? Math.max(4, code.length),
    auto: Boolean(fixe),
    erreur: erreur ?? (avecServeur && statut && !statut.pin ? "Ajoute ta clé GARAGE_PIN dans les secrets Supabase." : null),
    verif,
    secousse,
    succes,
    appuyer,
    oublier: avecServeur ? null : () => {
      if (window.confirm("Effacer le code et repartir des données de démo sur cet appareil ?")) oublierCode();
    },
    ...TEXTES[etape],
  };
}

export const TOUCHES = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "ok", "0", "effacer"] as const;
