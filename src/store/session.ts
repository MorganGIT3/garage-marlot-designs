import { create } from "zustand";
import { appel, avecServeur, definirPin, ErreurApi, statutServeur } from "@/lib/api";

// Mode serveur : PIN vérifié par l'Edge Function (secret GARAGE_PIN).
// Mode démo : c'est toi qui choisis ton code à la première ouverture ; il est gardé (chiffré) dans ce navigateur
// et redemandé à chaque nouvelle ouverture de l'app.
const CLE_PIN = "garage-marlot-pin";
const CLE_CODE = "garage-marlot-code-acces";
const CLE_OUVERT = "garage-marlot-ouvert";
const CLE_DONNEES = "garage-marlot-donnees-v1";

export interface StatutServeur {
  pin: boolean;
  anthropic: boolean;
  sms: "twilio" | "brevo" | null;
  entrant: boolean;
}

interface CodeLocal {
  sel: string;
  empreinte: string;
  longueur: number;
}

interface EtatSession {
  pret: boolean;
  deverrouille: boolean;
  verrou: "creer" | "entrer";
  statut: StatutServeur | null;
  initialiser(): Promise<void>;
  /** Vérifie le code sans ouvrir (l'écran joue son animation, puis appelle deverrouiller). */
  verifierPin(pin: string): Promise<true | string>;
  creerCode(pin: string): Promise<void>;
  deverrouiller(): void;
  oublierCode(): void;
  verrouiller(): void;
  rafraichirStatut(): Promise<void>;
}

function lire(cle: string, stockage: Storage = localStorage): string | null {
  try {
    return stockage.getItem(cle);
  } catch {
    return null;
  }
}

function ecrire(cle: string, valeur: string | null, stockage: Storage = localStorage) {
  try {
    if (valeur === null) stockage.removeItem(cle);
    else stockage.setItem(cle, valeur);
  } catch {
    // stockage indisponible : la session reste en mémoire
  }
}

async function empreinte(sel: string, code: string): Promise<string> {
  const texte = `${sel}:${code}`;
  if (globalThis.crypto?.subtle) {
    const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texte));
    return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  let h = 5381;
  for (const c of texte) h = (h * 33) ^ c.charCodeAt(0);
  return (h >>> 0).toString(16);
}

function codeLocal(): CodeLocal | null {
  const brut = lire(CLE_CODE);
  if (!brut) return null;
  try {
    return JSON.parse(brut) as CodeLocal;
  } catch {
    return null;
  }
}

export function longueurCode(): number | null {
  return avecServeur ? null : (codeLocal()?.longueur ?? 4);
}

export const useSession = create<EtatSession>()((set, get) => ({
  pret: false,
  deverrouille: false,
  verrou: "entrer",
  statut: null,

  async initialiser() {
    if (!avecServeur) {
      const code = codeLocal();
      set({
        pret: true,
        statut: await statutServeur(),
        verrou: code ? "entrer" : "creer",
        deverrouille: Boolean(code) && lire(CLE_OUVERT, sessionStorage) === "1",
      });
      return;
    }
    set({ statut: await statutServeur() });
    const pin = lire(CLE_PIN) ?? "";
    if (pin) {
      definirPin(pin);
      try {
        await appel("/pin");
        set({ pret: true, deverrouille: true });
        return;
      } catch (e) {
        if (e instanceof ErreurApi && e.status === 401) ecrire(CLE_PIN, null);
        else {
          set({ pret: true, deverrouille: true });
          return;
        }
      }
    }
    set({ pret: true, deverrouille: false });
  },

  async verifierPin(pin) {
    if (!avecServeur) {
      const code = codeLocal();
      if (code && (await empreinte(code.sel, pin)) === code.empreinte) return true;
      await new Promise((r) => setTimeout(r, 350));
      return "Code incorrect.";
    }
    definirPin(pin);
    try {
      await appel("/pin");
      ecrire(CLE_PIN, pin);
      if (!get().statut) void get().rafraichirStatut();
      return true;
    } catch (e) {
      return e instanceof ErreurApi ? e.message : "Vérification impossible.";
    }
  },

  async creerCode(pin) {
    const sel = Math.random().toString(36).slice(2, 12);
    ecrire(CLE_CODE, JSON.stringify({ sel, empreinte: await empreinte(sel, pin), longueur: pin.length } satisfies CodeLocal));
  },

  deverrouiller() {
    if (!avecServeur) ecrire(CLE_OUVERT, "1", sessionStorage);
    set({ deverrouille: true, verrou: "entrer" });
  },

  oublierCode() {
    ecrire(CLE_CODE, null);
    ecrire(CLE_DONNEES, null);
    ecrire(CLE_OUVERT, null, sessionStorage);
    window.location.reload();
  },

  verrouiller() {
    if (avecServeur) {
      ecrire(CLE_PIN, null);
      definirPin("");
    } else ecrire(CLE_OUVERT, null, sessionStorage);
    set({ deverrouille: false });
  },

  async rafraichirStatut() {
    set({ statut: await statutServeur() });
  },
}));
