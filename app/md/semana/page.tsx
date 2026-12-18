import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { ALARMA } from "@/lib/alarmas";
import { lunesDe, lunesSiguiente, proximoSabado8am } from "@/lib/ciclo/semana";
import { firmarLote, prepararBorradores } from "@/lib/ciclo/preparar";
import { fechaHora } from "@/lib/fechas";
import type { ResumenSemanal } from "@/lib/ciclo/resumen";
import { Alerta } from "@/components/Alerta";

export const dynamic = "force-dynamic";

async function preparar() {
  "use server";
  const s = await requireRole(["physician"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/md");
  const ahora = new Date();
  const r = await prepararBorradores(sb, s.userId, lunesSiguiente(ahora), proximoSabado8am(ahora));
  const creados = r.filter((x) => x.estado === "creado").length;
  const bloqueados = r.filter((x) => x.estado === "bloqueado").length;
  const errores = r.filter((x) => x.estado === "error" || x.estado === "sin_preconsulta").length;
  redirect(`/md/semana?preparados=${creados}&bloqueados=${bloqueados}&errores=${errores}`);
}

async function firmar(fd: FormData) {
  "use server";
  const s = await requireRole(["physician"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/md");
  if (fd.get("confirmo") !== "on") redirect("/md/semana?error=" + encodeURIComponent("Marca la casilla de firma para firmar."));
  const ids = fd.getAll("plan").map(String);
  if (ids.length === 0) redirect("/md/semana?error=" + encodeURIComponent("No seleccionaste planes."));
  const r = await firmarLote(sb, s.userId, ids);
  const malos = r.filter((x) => !x.ok);
  redirect(`/md/semana?firmados=${r.length - malos.length}${malos.length ? "&error=" + encodeURIComponent(malos.map((m) => m.detalle).join(" · ")) : ""}`);
}

/**
 * SEMANA DEL MÉDICO: el resumen de cada paciente (grupo de WhatsApp + check-in) antes de
 * firmar los planes del sábado. Primero, los que hay que leer hoy.
 */
type Sp = { semana?: string; preparados?: string; bloqueados?: string; errores?: string; firmados?: string; error?: string };

export default async function Semana({ searchParams }: { searchParams: Promise<Sp> }) {
  const sesion = await requireRole(["physician"]);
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

  // Borradores de la semana siguiente (los que salen el sábado) y notas del entrenador.
  const siguiente = lunesSiguiente(new Date());
  const { data: borradores } = await sb.from("care_plans").select("id, patient_id, weekly_plan, motor_draft, deliver_at, status")
    .eq("physician_id", sesion.userId).eq("cycle_week_of", siguiente).order("created_at");
  const idsB = (borradores ?? []).map((b) => b.patient_id as string);
  const faltan = idsB.filter((x) => !nombre.has(x));
  if (faltan.length) {
    const { data: mas } = await sb.from("profiles").select("id, full_name").in("id", faltan);
    for (const p of mas ?? []) nombre.set(p.id, p.full_name);
  }
  const { data: notas } = idsB.length ? await sb.from("trainer_notes").select("patient_id, note").eq("week_of", semana).in("patient_id", idsB) : { data: [] };
  const nota = new Map<string, string[]>();
  for (const n of notas ?? []) nota.set(n.patient_id, [...(nota.get(n.patient_id) ?? []), n.note]);
  const pendientes = (borradores ?? []).filter((b) => b.status === "borrador");

  return (
    <div className="stack" style={{ maxWidth: 960 }}>
      <h1 style={{ fontSize: 20 }}>Semana del {semana}</h1>
      <Alerta nivel="info" titulo="Resumen automático por reglas">
        <span style={{ fontSize: 13 }}>Lee lo que pasó en el grupo y en el check-in. No diagnostica ni ajusta el plan. Las posibles alarmas son frases del paciente para que las leas; las alarmas del check-in ya están en la cola de alertas.</span>
      </Alerta>
      {sp.preparados && <p role="status">Borradores creados: {sp.preparados}. A revisión médica (el motor no generó): {sp.bloqueados ?? 0}. Sin preconsulta o con error: {sp.errores ?? 0}.</p>}
      {sp.firmados && <p role="status">Planes firmados: {sp.firmados}. Sus PDF salen al grupo el sábado a las 8:00 a. m.</p>}
      {sp.error && <Alerta nivel="prioritario" titulo="Revisa">{sp.error}</Alerta>}

      <section className="card">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2 style={{ fontSize: 16, margin: 0 }}>Planes de la semana del {siguiente}</h2>
          <form action={preparar}><button className="btn" type="submit">Preparar borradores</button></form>
        </div>
        <p className="muted" style={{ fontSize: 12 }}>El motor ajusta cada plan con la tendencia de peso y el check-in. Revisa los que traen notas del motor antes de firmarlos.</p>
        {pendientes.length === 0 ? (
          <p className="muted" style={{ fontSize: 13 }}>No hay borradores pendientes de firma para esa semana.</p>
        ) : (
          <form action={firmar}>
            <table className="dense">
              <thead><tr><th></th><th>Paciente</th><th>Semana</th><th>Notas del motor</th><th>Entrenador</th><th>Sale</th></tr></thead>
              <tbody>
                {pendientes.map((b) => {
                  const revisar = ((b.motor_draft as { revisar?: string[] } | null)?.revisar ?? []);
                  return (
                    <tr key={b.id}>
                      <td><input type="checkbox" name="plan" value={b.id} defaultChecked={revisar.length === 0} aria-label="Firmar este plan" /></td>
                      <td><Link href={`/md/pacientes/${b.patient_id}/plan`}>{nombre.get(b.patient_id) ?? "Paciente"}</Link></td>
                      <td>{(b.weekly_plan as { week?: number } | null)?.week ?? "—"}</td>
                      <td style={{ fontSize: 12 }}>{revisar.length ? revisar.join(" · ") : "—"}</td>
                      <td style={{ fontSize: 12 }}>{(nota.get(b.patient_id) ?? []).join(" · ") || "—"}</td>
                      <td style={{ fontSize: 12 }}>{b.deliver_at ? fechaHora(b.deliver_at) : "al firmar"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <label className="check"><input type="checkbox" name="confirmo" /> Firmo los planes seleccionados como médico tratante. Los que traen notas del motor vienen sin marcar: ábrelos antes.</label>
            <button className="btn btn-primary" type="submit" style={{ marginTop: 8 }}>Firmar seleccionados</button>
          </form>
        )}
      </section>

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
