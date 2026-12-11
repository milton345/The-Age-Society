/**
 * Lectura de variables de entorno. Nada de `process.env.X!`: si falta una variable, la
 * función devuelve null y la UI dice qué falta, en vez de fallar con un error opaco.
 */
export type SupabasePublicEnv = { url: string; anonKey: string };

export function supabasePublicEnv(): SupabasePublicEnv | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function serviceRoleKey(): string | null {
  const k = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  return k || null;
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** Dominio de producción (comprado en Porkbun). La URL efectiva sale de NEXT_PUBLIC_SITE_URL. */
export const DOMINIO_PRODUCCION = "theagesociety.com";

/** ¿Se permite indexar? Solo si se pide explícitamente (producción con concepto legal). */
export function sitioIndexable(): boolean {
  return (process.env.NEXT_PUBLIC_SITE_INDEXABLE || "").trim() === "true";
}
