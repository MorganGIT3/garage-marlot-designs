import { useEffect, useRef, useState } from "react";

export function useMediaQuery(requete: string): boolean {
  const [ok, setOk] = useState(() => (typeof window !== "undefined" ? window.matchMedia(requete).matches : false));
  useEffect(() => {
    const mql = window.matchMedia(requete);
    const surChange = () => setOk(mql.matches);
    surChange();
    mql.addEventListener("change", surChange);
    return () => mql.removeEventListener("change", surChange);
  }, [requete]);
  return ok;
}

export const useEstOrdinateur = () => useMediaQuery("(min-width: 1024px)");
export const useEstTablette = () => useMediaQuery("(min-width: 768px)");

/** Valeur qui suit l'horloge (rafraîchie toutes les `ms`). */
export function useMaintenant(ms = 30_000): Date {
  const [d, setD] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setD(new Date()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return d;
}

export function useIntervalle(fn: () => void, ms: number | null) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (ms === null) return;
    const t = setInterval(() => ref.current(), ms);
    return () => clearInterval(t);
  }, [ms]);
}
