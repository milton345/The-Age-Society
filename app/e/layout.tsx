import Link from "next/link";
import { Logo } from "@/components/Estrella";
import { Salir } from "@/components/Salir";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * APP DEL ENTRENADOR: solo sus pacientes, el PDF de su plan firmado y los mensajes al
 * grupo. Sin historia, exámenes ni fórmulas (RLS no se los entrega).
 */
export default async function EntrenadorLayout({ children }: { children: React.ReactNode }) {
  const s = await requireRole(["trainer"]);
  return (
    <div style={{ minHeight: "100vh", fontSize: 14 }}>
      <header style={{ borderBottom: "1px solid var(--tas-black)", padding: "10px 20px" }}>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <Link href="/e" style={{ textDecoration: "none" }}><Logo size={15} /></Link>
          <div className="row" style={{ gap: 12 }}>
            <span className="mono muted">Entrenador · {s.fullName ?? s.email}</span>
            <Salir />
          </div>
        </div>
      </header>
      <main style={{ maxWidth: 960, margin: "0 auto", padding: "24px 20px 80px" }}>{children}</main>
    </div>
  );
}
