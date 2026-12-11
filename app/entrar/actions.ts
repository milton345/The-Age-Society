"use server";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/env";

function campo(fd: FormData, k: string): string {
  return String(fd.get(k) ?? "").trim();
}

export async function entrar(fd: FormData) {
  const sb = await supabaseServer();
  if (!sb) redirect("/entrar?error=" + encodeURIComponent("Supabase no está configurado"));
  const { error } = await sb.auth.signInWithPassword({ email: campo(fd, "email"), password: String(fd.get("password") ?? "") });
  if (error) redirect("/entrar?error=" + encodeURIComponent("correo o contraseña incorrectos"));
  redirect("/");
}

export async function registrar(fd: FormData) {
  const sb = await supabaseServer();
  if (!sb) redirect("/entrar?modo=registro&error=" + encodeURIComponent("Supabase no está configurado"));
  const password = String(fd.get("password") ?? "");
  if (password.length < 10) redirect("/entrar?modo=registro&error=" + encodeURIComponent("la contraseña debe tener al menos 10 caracteres"));
  // El rol NO viene del formulario: el trigger de la base crea el perfil como `patient`.
  const { error } = await sb.auth.signUp({
    email: campo(fd, "email"),
    password,
    options: { data: { full_name: campo(fd, "full_name") }, emailRedirectTo: `${siteUrl()}/auth/callback` },
  });
  if (error) redirect("/entrar?modo=registro&error=" + encodeURIComponent(error.message));
  redirect("/entrar?ok=" + encodeURIComponent("Cuenta creada. Si te pedimos confirmar el correo, revisa tu bandeja."));
}
