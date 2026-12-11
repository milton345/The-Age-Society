import Link from "next/link";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { filaSeguimiento, type CheckinLite } from "@/lib/seguimiento";
import { fecha } from "@/lib/fechas";

export const dynamic = "force-dynamic";

/**
 * TABLERO DE COHORTE (P02 §3): tendencia, adherencia, fuerza, check-ins vencidos.
 * Señales para revisar en el próximo control; el motor no ajusta nada solo.
 */
export default async function Seguimiento() {
  const s = await requireRole(["physician"]);
  const sb = await supabaseServer();
  if (!sb) return <p>Sin configuración.</p>;
  const { data: equipo } = await sb.from("care_team").select("patient_id").eq("physician_id", s.userId);
  const ids = (equipo ?? []).map((e) => e.patient_id);
  if (ids.length === 0) return <section><h1 style={{ fontSize: 22 }}>Seguimiento</h1><p className="muted">Sin pacientes.</p></section>;
  // La vista de cohorte lee datos clínicos de varios pacientes: se registra cada acceso.
  await Promise.all(ids.map((pid) => sb.rpc("log_access", { p_patient: pid, p_resource: "seguimiento", p_action: "read" })));
  const desde = new Date(Date.now() - 16 * 7 * 86400000).toISOString().slice(0, 10);
  const [{ data: perfiles }, { data: checkins }, { data: planes }, { data: alertas }] = await Promise.all([
    sb.from("profiles").select("id, full_name").in("id", ids),
    sb.from("checkins").select("patient_id, week_of, weight_kg, strength, adherence_training, adherence_nutrition").in("patient_id", ids).gte("week_of", desde),
    sb.from("care_plans").select("patient_id, checkin_every_days, glp1_phase, signed_at").in("patient_id", ids).eq("status", "firmado").order("signed_at", { ascending: false }),
    sb.from("red_flag_events").select("patient_id").in("patient_id", ids).is("acked_at", null),
  ]);
  const plan = new Map<string, { checkin_every_days: number; glp1_phase: string | null }>();
  for (const p of planes ?? []) if (!plan.has(p.patient_id)) plan.set(p.patient_id, p);
  const abiertas = new Map<string, number>();
  for (const a of alertas ?? []) abiertas.set(a.patient_id, (abiertas.get(a.patient_id) ?? 0) + 1);
  const filas = (perfiles ?? []).map((p) => {
    const cks = (checkins ?? []).filter((c) => c.patient_id === p.id) as unknown as CheckinLite[];
    const pl = plan.get(p.id);
    return { p, pl, f: filaSeguimiento(cks, pl?.checkin_every_days ?? null), alertas: abiertas.get(p.id) ?? 0 };
  }).sort((a, b) => b.alertas - a.alertas || b.f.senales.length - a.f.senales.length);
  return (
    <section className="stack">
      <h1 style={{ fontSize: 22 }}>Seguimiento de cohorte</h1>
      <p className="muted" style={{ fontSize: 12 }}>Tendencia EMA del motor (la semana ruidosa no ajusta). A quien no cumplió no se le recorta. Cortes de "ritmo rápido" y "caída de fuerza" pendientes de firma (Q9).</p>
      <table className="dense">
        <thead><tr><th>Paciente</th><th>Alertas</th><th>Tendencia (kg)</th><th>Ritmo %/sem</th><th>Adherencia</th><th>Último check-in</th><th>GLP-1</th><th>Señales para revisar</th></tr></thead>
        <tbody>
          {filas.map(({ p, pl, f, alertas: n }) => (
            <tr key={p.id}>
              <td><Link href={`/md/pacientes/${p.id}`}>{p.full_name ?? "—"}</Link></td>
              <td>{n > 0 ? <Link href="/md/alertas"><span className="chip">▲ {n} sin acuse</span></Link> : "—"}</td>
              <td>{f.tendencia?.trend_kg ?? "—"}</td>
              <td>{f.tendencia?.rate_pct_per_week ?? "—"}</td>
              <td>{f.adherencia ?? "—"}/10</td>
              <td>{f.ultimoCheckin ? fecha(f.ultimoCheckin) : "—"}{f.checkinVencido ? " · vencido" : ""}</td>
              <td>{pl?.glp1_phase ?? "—"}</td>
              <td>{f.senales.length ? <ul style={{ margin: 0, paddingLeft: 16 }}>{f.senales.map((x) => <li key={x}>{x}</li>)}</ul> : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
