import { createServerClient } from "@supabase/ssr";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { serviceRoleKey, supabasePublicEnv } from "@/lib/env";

/** Cliente con la sesión del usuario (RLS aplica). Devuelve null si falta configuración. */
export async function supabaseServer() {
  const env = supabasePublicEnv();
  if (!env) return null;
  const cookieStore = await cookies();
  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of toSet) cookieStore.set(name, value, options);
        } catch {
          // Llamado desde un Server Component: el middleware refresca la sesión.
        }
      },
    },
  });
}

/**
 * Cliente con service role: SALTA RLS. Solo para el webhook de Wompi y tareas internas
 * sin usuario. Nunca se usa para leer historias clínicas en nombre de un usuario.
 */
export function supabaseServiceRole() {
  const env = supabasePublicEnv();
  const key = serviceRoleKey();
  if (!env || !key) return null;
  return createPlainClient(env.url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
