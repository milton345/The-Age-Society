import Link from "next/link";
import { Logo } from "@/components/Estrella";
import { Salir } from "@/components/Salir";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * APP DEL MIEMBRO (paciente): editorial, oscura en los momentos de marca, clara en los
 * datos, números grandes. Solo rol `patient`.
 */
export default async function MiembroLayout({ children }: { children: React.ReactNode }) {
  const s = await requireRole(["patient"]);
  return (
    <div style={{ minHeight: "100vh", background: "var(--tas-white)" }}>
      <header style={{ background: "var(--tas-black)", color: "var(--tas-white)", padding: "16px 20px" }}>
        <div className="row" style={{ justifyContent: "space-between", maxWidth: 880, margin: "0 auto" }}>
          <Link href="/m" style={{ textDecoration: "none" }}><Logo color="var(--tas-white)" size={17} /></Link>
          <div className="row" style={{ gap: 12 }}>
            <span className="mono" style={{ color: "var(--tas-lab-grey)" }}>{s.fullName ?? s.email}</span>
            <Salir />
          </div>
        </div>
        <nav className="row mono" style={{ maxWidth: 880, margin: "16px auto 0", gap: 20 }} aria-label="Secciones">
          <Link href="/m">Inicio</Link>
          <Link href="/m/citas">Citas</Link>
          <Link href="/m/plan">Plan</Link>
          <Link href="/m/checkin">Check-in</Link>
          <Link href="/m/resultados">Resultados</Link>
          <Link href="/m/documentos">Documentos</Link>
        </nav>
      </header>
      <main style={{ maxWidth: 880, margin: "0 auto", padding: "32px 20px 80px" }}>{children}</main>
    </div>
  );
}
