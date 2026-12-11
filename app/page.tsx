import Link from "next/link";
import { redirect } from "next/navigation";
import { Estrella } from "@/components/Estrella";
import { getSesion } from "@/lib/session";
import { homeFor } from "@/lib/roles";
import { supabasePublicEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function Inicio() {
  const sesion = await getSesion();
  if (sesion) redirect(homeFor(sesion.role));
  const configurada = supabasePublicEnv() !== null;
  return (
    <main style={{ minHeight: "100vh", background: "var(--tas-black)", color: "var(--tas-white)", padding: "48px 24px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <span className="mono">The Age Society · Medellín</span>
        <span className="mono">The New Code</span>
      </div>
      <div style={{ maxWidth: 720 }}>
        <Estrella size={72} color="var(--tas-red)" />
        <h1 style={{ fontSize: "clamp(40px, 8vw, 88px)", fontWeight: 400, lineHeight: 1, marginTop: 24 }}>The Age Society</h1>
        <p style={{ fontSize: 18, maxWidth: 520, color: "var(--tas-lab-grey)" }}>
          Medicina de longevidad con médico, datos y seguimiento entre visitas.
        </p>
        <div className="row" style={{ marginTop: 32 }}>
          <Link className="btn btn-primary" href="/entrar">Entrar</Link>
          <Link className="btn" style={{ borderColor: "var(--tas-white)" }} href="/entrar?modo=registro">Crear cuenta</Link>
        </div>
        {!configurada && (
          <p className="mono" style={{ marginTop: 24, color: "var(--tas-lab-grey)" }}>
            Entorno sin Supabase configurado · ver .env.example
          </p>
        )}
      </div>
      <p className="mono" style={{ color: "var(--tas-grey-600)" }}>Entorno de desarrollo · datos sintéticos</p>
    </main>
  );
}
