import Link from "next/link";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { hora, hoyBogota } from "@/lib/fechas";
import { Alerta } from "@/components/Alerta";

export const dynamic = "force-dynamic";

/** Agenda del día (P01): prioritarias primero. */
export default async function Hoy() {
  const s = await requireRole(["physician", "staff", "admin"]);
  const sb = await supabaseServer();
  if (!sb) return <p>Sin configuración.</p>;
  const { desde, hasta } = hoyBogota();
  let q = sb.from("appointments").select("id, patient_id, kind, modality, starts_at, status, priority, priority_reason").gte("starts_at", desde).lt("starts_at", hasta).neq("status", "cancelada").order("starts_at");
  if (s.role === "physician") q = q.eq("physician_id", s.userId);
  const { data: citas } = await q;
  const ids = [...new Set((citas ?? []).map((c) => c.patient_id))];
  const { data: pacientes } = ids.length ? await sb.from("profiles").select("id, full_name").in("id", ids) : { data: [] };
  const nombre = new Map((pacientes ?? []).map((p) => [p.id, p.full_name]));
  const prioritarias = (citas ?? []).filter((c) => c.priority);
  const { count: alertas } = s.role === "physician" ? await sb.from("red_flag_events").select("id", { count: "exact", head: true }).is("acked_at", null) : { count: 0 };
  return (
    <section className="stack">
      <h1 style={{ fontSize: 22 }}>Hoy</h1>
      {(alertas ?? 0) > 0 && (
        <Alerta nivel="urgente" titulo={`${alertas} alerta(s) sin acuse`}><Link href="/md/alertas">Abrir la cola de alertas</Link></Alerta>
      )}
      {prioritarias.length > 0 && (
        <Alerta nivel="prioritario" titulo={`${prioritarias.length} cita(s) prioritaria(s) hoy`}>
          <span style={{ fontSize: 13 }}>Preconsulta con bandera bloqueante. La bandera no cancela la cita: la prioriza (P01 §3.4).</span>
        </Alerta>
      )}
      <table className="dense">
        <thead><tr><th>Hora</th><th>Paciente</th><th>Tipo</th><th>Modalidad</th><th>Estado</th><th></th></tr></thead>
        <tbody>
          {[...prioritarias, ...(citas ?? []).filter((c) => !c.priority)].map((c) => (
            <tr key={c.id}>
              <td>{hora(c.starts_at)}</td>
              <td>{c.priority && <span className="chip" title={c.priority_reason ?? ""}>▲ Prioritaria</span>} {nombre.get(c.patient_id) ?? "—"}</td>
              <td>{c.kind}</td><td>{c.modality}</td><td>{c.status}</td>
              <td>{s.role === "physician" && <><Link href={`/md/pacientes/${c.patient_id}?cita=${c.id}`}>Ficha →</Link>{c.modality === "telemedicina" && c.status === "confirmada" && <> · <Link href={`/md/citas/${c.id}/sala`}>Sala</Link></>}</>}</td>
            </tr>
          ))}
          {(citas ?? []).length === 0 && <tr><td colSpan={6} className="muted">Sin citas hoy.</td></tr>}
        </tbody>
      </table>
    </section>
  );
}
