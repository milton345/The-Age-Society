import Link from "next/link";
import { Logo } from "@/components/Estrella";
import { supabasePublicEnv } from "@/lib/env";
import { entrar, registrar } from "./actions";

export const dynamic = "force-dynamic";

export default async function Entrar({ searchParams }: { searchParams: Promise<{ modo?: string; error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const registro = sp.modo === "registro";
  const configurada = supabasePublicEnv() !== null;
  return (
    <main style={{ maxWidth: 420, margin: "0 auto", padding: "48px 24px" }}>
      <Link href="/" style={{ textDecoration: "none" }}><Logo /></Link>
      <h1 style={{ marginTop: 40, fontSize: 32 }}>{registro ? "Crear cuenta" : "Entrar"}</h1>
      {!configurada && <p className="muted">Falta configurar Supabase (ver .env.example).</p>}
      {sp.error && <p role="alert"><strong>No se pudo:</strong> {sp.error}</p>}
      {sp.ok && <p role="status">{sp.ok}</p>}
      <form action={registro ? registrar : entrar}>
        {registro && (
          <>
            <label htmlFor="full_name">Nombre completo</label>
            <input id="full_name" name="full_name" required autoComplete="name" />
          </>
        )}
        <label htmlFor="email">Correo</label>
        <input id="email" name="email" type="email" required autoComplete="email" />
        <label htmlFor="password">Contraseña</label>
        <input id="password" name="password" type="password" required minLength={10} autoComplete={registro ? "new-password" : "current-password"} />
        <div style={{ marginTop: 24 }}>
          <button className="btn btn-primary" type="submit" disabled={!configurada}>{registro ? "Crear cuenta" : "Entrar"}</button>
        </div>
      </form>
      <p style={{ marginTop: 24, fontSize: 14 }}>
        {registro ? <Link href="/entrar">Ya tengo cuenta</Link> : <Link href="/entrar?modo=registro">Crear cuenta de miembro</Link>}
      </p>
      <p className="muted" style={{ fontSize: 12, marginTop: 32 }}>
        Las cuentas nuevas son de miembro (paciente). Los médicos y el equipo los habilita un administrador.
      </p>
    </main>
  );
}
