import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { isRole, type Role } from "@/lib/roles";

export type Sesion = {
  userId: string;
  email: string | null;
  role: Role;
  fullName: string | null;
  rethus: string | null;
};

/** Sesión + perfil. null si no hay sesión o no hay configuración. */
export async function getSesion(): Promise<Sesion | null> {
  const sb = await supabaseServer();
  if (!sb) return null;
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return null;
  const { data: perfil } = await sb.from("profiles").select("role, full_name").eq("id", auth.user.id).maybeSingle();
  const role: Role = isRole(perfil?.role) ? perfil.role : "patient";
  let rethus: string | null = null;
  if (role === "physician") {
    const { data: med } = await sb.from("physicians").select("rethus").eq("id", auth.user.id).maybeSingle();
    rethus = med?.rethus ?? null;
  }
  return { userId: auth.user.id, email: auth.user.email ?? null, role, fullName: perfil?.full_name ?? null, rethus };
}

/** Exige sesión con uno de los roles; si no, redirige. */
export async function requireRole(roles: Role[]): Promise<Sesion> {
  const s = await getSesion();
  if (!s) redirect("/entrar");
  if (!roles.includes(s.role)) redirect("/");
  return s;
}
