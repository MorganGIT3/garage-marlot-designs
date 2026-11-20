// Accès Postgres et Storage avec la clé service (fournie automatiquement aux Edge Functions).

import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.119.0";
import { REGLAGES_DEFAUT } from "./demo.ts";
import type { Reglages } from "./types.ts";
import { HttpError } from "./http.ts";

let instance: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (instance) return instance;
  const url = Deno.env.get("SUPABASE_URL");
  const cle = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !cle) throw new HttpError(500, "config", "Variables SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY absentes de l'Edge Function.");
  instance = createClient(url, cle, { auth: { persistSession: false, autoRefreshToken: false } });
  return instance;
}

export function verifier<T>(resultat: { data: T; error: { message: string } | null }, contexte: string): T {
  if (resultat.error) throw new HttpError(500, "base", `${contexte} : ${resultat.error.message}`);
  return resultat.data;
}

export async function lireReglages(): Promise<Reglages> {
  const res = await db().from("reglages").select("valeur").eq("id", "garage").maybeSingle();
  const valeur = verifier(res, "Lecture des réglages") as { valeur: Partial<Reglages> } | null;
  return { ...REGLAGES_DEFAUT, ...(valeur?.valeur ?? {}) } as Reglages;
}

export function urlPublique(chemin: string): string {
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  return `${url}/storage/v1/object/public/photos/${chemin}`;
}
