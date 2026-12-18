import Link from "next/link";
import { Logo } from "@/components/Estrella";
import { Salir } from "@/components/Salir";
import { requireRole } from "@/lib/session";
import { gateBanner } from "@/lib/clinical_approval";

export const dynamic = "force-dynamic";

/**
 * APP DEL MÉDICO: blanca, densa, sobria y técnica. El rojo solo para la acción primaria;
 * las alertas urgentes llevan icono + texto (components/Alerta.tsx).
 */
export default async function MedicoLayout({ children }: { children: React.ReactNode }) {
  const s = await requireRole(["physician", "staff", "admin"]);
  const banner = gateBanner();
  return (
    <div style={{ minHeight: "100vh", fontSize: 14 }}>
      <header style={{ borderBottom: "1px solid var(--tas-black)", padding: "10px 20px" }}>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div className="row" style={{ gap: 24 }}>
            <Link href="/md" style={{ textDecoration: "none" }}><Logo size={15} /></Link>
            <nav className="row mono" style={{ gap: 16 }} aria-label="Secciones">
              <Link href="/md">Hoy</Link>
              <Link href="/md/agenda">Agenda</Link>
              {s.role === "physician" && <Link href="/md/pacientes">Pacientes</Link>}
              {s.role === "physician" && <Link href="/md/seguimiento">Seguimiento</Link>}
              {s.role === "physician" && <Link href="/md/semana">Semana</Link>}
              {s.role === "physician" && <Link href="/md/alertas">Alertas</Link>}
            </nav>
          </div>
          <div className="row" style={{ gap: 12 }}>
            <span className="mono">{s.fullName ?? s.email} · {s.role}{s.rethus ? ` · ReTHUS ${s.rethus}` : ""}</span>
            <Salir />
          </div>
        </div>
      </header>
      {banner && (
        <div className="mono" style={{ background: "var(--tas-grey-100)", padding: "6px 20px", textTransform: "none", letterSpacing: 0, fontSize: 12 }}>
          {banner}
        </div>
      )}
      <main style={{ padding: "20px" }}>{children}</main>
    </div>
  );
}
