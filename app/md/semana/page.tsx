import Link from "next/link";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { ALARMA } from "@/lib/alarmas";
import { lunesDe } from "@/lib/ciclo/semana";
import type { ResumenSemanal } from "@/lib/ciclo/resumen";
import { Alerta } from "@/components/Alerta";

export const dynamic = "force-dynamic";

/**
 * SEMANA DEL MÉDICO: el resumen de cada paciente (grupo de WhatsApp + check-in) antes de
 * firmar los planes del sábado. Primero, los que hay que leer hoy.
 */
export default async function Semana({ searchParams }: { searchParams: Promise<{ semana?: string }> }) {
  await requireRole(["physician"]);
  const sp = await searchParams;
  const sb = await supabaseServer();
  if (!sb) return <p>Sin configuración.</p>;
  const semana = /^\d{4}-\d{2}-\d{2}$/.test(sp.semana ?? "") ? (sp.semana as string) : lunesDe(new Date());
  // RLS: solo los resúmenes de MIS pacientes.
  const { data: filas } = await sb.from("weekly_digests").select("patient_id, summary, review_today, created_at").eq("week_of", semana)
    .order("review_today", { ascending: false }).order("created_at");
  const ids = (filas ?? []).map((f) => f.patient_id as string);
  const { data: perfiles } = ids.length ? await sb.from("profiles").select("id, full_name").in("id", ids) : { data: [] };
  const nombre = new Map((perfiles ?? []).map((p) => [p.id, p.full_name]));
  await Promise.all(ids.map((pid) => sb.rpc("log_access", { p_patient: pid, p_resource: "weekly_digests", p_action: "read" })));

  return (
    <div className="stack" style={{ maxWidth: 960 }}>
      <h1 style={{ fontSize: 20 }}>Semana del {semana}</h1>
      <Alerta nivel="info" titulo="Resumen automático por reglas">
        <span style={{ fontSize: 13 }}>Lee lo que pasó en el grupo y en el check-in. No diagnostica ni ajusta el plan. Las posibles alarmas son frases del paciente para que las leas; las alarmas del check-in ya están en la cola de alertas.</span>
      </Alerta>
      {(filas ?? []).length === 0 && <p className="muted">Aún no hay resúmenes de esta semana. Se generan el viernes en la mañana.</p>}
      {(filas ?? []).map((f) => {
        const r = f.summary as ResumenSemanal;
        return (
          <article key={f.patient_id} className="card">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <h2 style={{ fontSize: 16, margin: 0 }}><Link href={`/md/pacientes/${f.patient_id}`}>{nombre.get(f.patient_id) ?? "Paciente"}</Link></h2>
              {f.review_today ? <span className="chip" style={{ color: "var(--tas-red)" }}>Leer hoy</span> : r.sinActividad ? <span className="chip">Sin actividad</span> : null}
            </div>
            <p className="mono muted" style={{ fontSize: 12 }}>
              {r.conCheckin ? "Check-in hecho" : "Sin check-in"} · adherencia entreno {r.adherencia.entrenamiento ?? "—"}/10 · nutrición {r.adherencia.nutricion ?? "—"}/10 ·
              ánimo {r.escalas.animo ?? "—"} · sueño {r.escalas.sueno ?? "—"} · {r.mensajesPaciente} mensajes del paciente, {r.mensajesEquipo} del equipo
            </p>
            {r.alarmasDelCheckin.length > 0 && <p style={{ fontSize: 13 }}><strong>Alarmas del check-in:</strong> {r.alarmasDelCheckin.map((c) => ALARMA.get(c)?.texto ?? c).join(" · ")}</p>}
            {r.posiblesAlarmas.length > 0 && (
              <ul style={{ fontSize: 13 }}>
                {r.posiblesAlarmas.map((a) => <li key={a.codigo}><strong>{ALARMA.get(a.codigo)?.texto ?? a.codigo}:</strong> «{a.frase}»</li>)}
              </ul>
            )}
            {r.temas.length > 0 && (
              <ul style={{ fontSize: 13 }}>
                {r.temas.map((t) => <li key={t.tema}>{t.tema} ({t.menciones}): {t.ejemplos.map((e) => `«${e}»`).join(" ")}</li>)}
              </ul>
            )}
          </article>
        );
      })}
    </div>
  );
}
