import Link from "next/link";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { fechaHora } from "@/lib/fechas";

export const dynamic = "force-dynamic";

function Paso({ n, titulo, hecho, href, cta }: { n: number; titulo: string; hecho: boolean; href: string; cta: string }) {
  return (
    <li className="row" style={{ justifyContent: "space-between", borderTop: "1px solid var(--tas-lab-grey)", padding: "14px 0" }}>
      <span className="row" style={{ gap: 14 }}>
        <span className="mono" aria-hidden="true">{String(n).padStart(2, "0")}</span>
        <span>{titulo}</span>
      </span>
      {hecho ? <span className="chip">Hecho ✓</span> : <Link className="btn" href={href}>{cta}</Link>}
    </li>
  );
}

export default async function MiembroInicio({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const s = await requireRole(["patient"]);
  const sp = await searchParams;
  const sb = await supabaseServer();
  const vacio = { count: 0, data: null };
  const [consents, intakes, citas, docs] = sb
    ? await Promise.all([
        // Vigentes y obligatorias: una autorización vieja o solo la de WhatsApp no cuentan.
        sb.rpc("has_current_consents", { p_patient: s.userId }),
        sb.from("intakes").select("id", { count: "exact", head: true }).eq("patient_id", s.userId),
        sb.from("appointments").select("id, starts_at, status, modality").eq("patient_id", s.userId).in("status", ["pendiente_pago", "confirmada"]).gte("starts_at", new Date().toISOString()).order("starts_at").limit(1),
        sb.from("documents").select("id", { count: "exact", head: true }).eq("patient_id", s.userId),
      ])
    : [{ data: false }, vacio, { data: [] }, vacio];
  const proxima = (citas.data ?? [])[0];
  return (
    <section>
      <div style={{ background: "var(--tas-black)", color: "var(--tas-white)", margin: "-32px -20px 32px", padding: "40px 20px" }}>
        <p className="mono" style={{ color: "var(--tas-lab-grey)" }}>Miembro</p>
        <h1 style={{ fontSize: "clamp(36px, 7vw, 64px)", fontWeight: 300, lineHeight: 1.05 }}>Hola{s.fullName ? `, ${s.fullName.split(" ")[0]}` : ""}.</h1>
        {proxima ? (
          <>
            <p className="mono" style={{ color: "var(--tas-lab-grey)", marginTop: 24 }}>Próxima cita · {proxima.modality}</p>
            <p style={{ fontSize: 32, margin: 0 }}>{fechaHora(proxima.starts_at)}</p>
            {proxima.status === "pendiente_pago" && <p style={{ color: "var(--tas-lab-grey)" }}>Pendiente de pago</p>}
          </>
        ) : (
          <p style={{ color: "var(--tas-lab-grey)" }}>Tu camino empieza con la consulta de longevidad.</p>
        )}
      </div>
      {sp.ok === "preconsulta" && <p role="status">Preconsulta enviada. Tu médico la leerá antes de verte.</p>}
      <p className="mono muted">Para tu primera consulta</p>
      <ol style={{ listStyle: "none", padding: 0, margin: 0 }}>
        <Paso n={1} titulo="Autorizaciones (datos y telemedicina)" hecho={consents.data === true} href="/m/consentimientos" cta="Leer y aceptar" />
        <Paso n={2} titulo="Preconsulta" hecho={(intakes.count ?? 0) > 0} href="/m/preconsulta" cta="Empezar" />
        <Paso n={3} titulo="Reservar y pagar la consulta" hecho={!!proxima && proxima.status === "confirmada"} href="/m/citas/nueva" cta="Reservar" />
        <Paso n={4} titulo="Subir exámenes previos (opcional)" hecho={(docs.count ?? 0) > 0} href="/m/documentos" cta="Subir PDF" />
      </ol>
      <p className="muted" style={{ fontSize: 12, marginTop: 32 }}>La app no atiende urgencias. Ante una urgencia, llama al 123.</p>
    </section>
  );
}
