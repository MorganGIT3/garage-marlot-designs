// Dictée avec la reconnaissance vocale du navigateur (fr-FR) : le texte s'écrit pendant qu'on parle.
// Gère les coupures (Safari iOS s'arrête après un silence, Chrome Android répète les résultats en continu).

import { useCallback, useEffect, useRef, useState } from "react";

interface ResultatReco {
  isFinal: boolean;
  0: { transcript: string };
}
interface EvenementReco {
  resultIndex: number;
  results: ArrayLike<ResultatReco>;
}
interface Reco {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: EvenementReco) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

function constructeur(): (new () => Reco) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Reco; webkitSpeechRecognition?: new () => Reco };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const ANDROID = typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);

function joindre(a: string, b: string): string {
  const x = a.trim();
  const y = b.trim();
  if (!x) return y;
  if (!y) return x;
  return `${x} ${y}`;
}

export function useDictee() {
  const supporte = constructeur() !== null;
  const [ecoute, setEcoute] = useState(false);
  const [final, setFinal] = useState("");
  const [provisoire, setProvisoire] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const recRef = useRef<Reco | null>(null);
  const actifRef = useRef(false);
  const finalRef = useRef("");

  const creer = useCallback(() => {
    const C = constructeur();
    if (!C) return null;
    const rec = new C();
    rec.lang = "fr-FR";
    rec.continuous = !ANDROID;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      let prov = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        const t = r[0]?.transcript ?? "";
        if (r.isFinal) {
          // Chrome Android peut renvoyer le texte déjà reçu : on évite les doublons.
          if (!finalRef.current.trim().endsWith(t.trim())) finalRef.current = joindre(finalRef.current, t);
        } else prov += t;
      }
      setFinal(finalRef.current);
      setProvisoire(prov);
    };
    rec.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setErreur("Autorise le micro pour ce site (réglages du navigateur), puis réessaie.");
      } else if (e.error === "network") {
        setErreur("La dictée a besoin d'une connexion internet.");
      } else {
        setErreur(`Dictée interrompue (${e.error}).`);
      }
      actifRef.current = false;
      setEcoute(false);
    };
    rec.onend = () => {
      setProvisoire("");
      if (actifRef.current) {
        // Redémarre après une pause : on peut dicter 20 secondes d'affilée.
        setTimeout(() => {
          if (!actifRef.current) return;
          try {
            rec.start();
          } catch {
            actifRef.current = false;
            setEcoute(false);
          }
        }, 120);
      } else setEcoute(false);
    };
    return rec;
  }, []);

  const demarrer = useCallback(
    (depart = "") => {
      if (!supporte) {
        setErreur("Ce navigateur ne gère pas la dictée. Utilise Chrome ou Safari, ou écris au clavier.");
        return;
      }
      setErreur(null);
      finalRef.current = depart;
      setFinal(depart);
      setProvisoire("");
      recRef.current?.abort();
      const rec = creer();
      if (!rec) return;
      recRef.current = rec;
      actifRef.current = true;
      try {
        rec.start();
        setEcoute(true);
      } catch {
        actifRef.current = false;
        setErreur("Impossible de démarrer le micro.");
      }
    },
    [creer, supporte],
  );

  const arreter = useCallback(() => {
    actifRef.current = false;
    try {
      recRef.current?.stop();
    } catch {
      // déjà arrêté
    }
    setEcoute(false);
  }, []);

  const definir = useCallback((t: string) => {
    finalRef.current = t;
    setFinal(t);
  }, []);

  useEffect(
    () => () => {
      actifRef.current = false;
      recRef.current?.abort();
    },
    [],
  );

  return { supporte, ecoute, final, provisoire, texte: joindre(final, provisoire), erreur, demarrer, arreter, definir };
}
