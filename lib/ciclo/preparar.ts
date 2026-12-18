/**
 * Prepara los borradores de la semana siguiente con la SESIÓN DEL MÉDICO (RLS: solo sus
 * pacientes) y firma por lote. Lo usa /md/semana. Cada lectura de historia queda en
 * access_logs.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { unirRespuestas, resumenPreconsulta, type RespuestasPorModulo } from "../preconsulta";
import { borradorSemanal } from "./borrador";
import { generarDocumentosDelPlan } from "../plan_documentos";

export type Preparado = { patientId: string; estado: "creado" | "ya_existe" | "bloqueado" | "sin_preconsulta" | "error"; detalle?: string };

export async function prepararBorradores(sb: SupabaseClient, medicoId: string, semanaObjetivo: string, entregaEn: string): Promise<Preparado[]> {
  const desde = new Date(Date.now() - 42 * 86400000).toISOString();
  const { data: firmados } = await sb.from("care_plans").select("id, patient_id, weekly_plan, glp1_phase, guides, checkin_every_days, next_control, signed_at")
    .eq("physician_id", medicoId).eq("status", "firmado").gte("signed_at", desde).order("signed_at", { ascending: false });
  const ultimo = new Map<string, NonNullable<typeof firmados>[number]>();
  for (const p of firmados ?? []) if (!ultimo.has(p.patient_id)) ultimo.set(p.patient_id, p);

  const out: Preparado[] = [];
  for (const [pid, previo] of ultimo) {
    const { count } = await sb.from("care_plans").select("id", { count: "exact", head: true }).eq("patient_id", pid).eq("cycle_week_of", semanaObjetivo);
    if ((count ?? 0) > 0) { out.push({ patientId: pid, estado: "ya_existe" }); continue; }
    await sb.rpc("log_access", { p_patient: pid, p_resource: "plan_semanal", p_action: "read" });
    const { data: intake } = await sb.from("intakes").select("answers").eq("patient_id", pid).order("submitted_at", { ascending: false }).limit(1).maybeSingle();
    if (!intake) { out.push({ patientId: pid, estado: "sin_preconsulta" }); continue; }
    const r = intake.answers as RespuestasPorModulo;
    const resumen = resumenPreconsulta(r);
    const { data: checkins } = await sb.from("checkins").select("week_of, weight_kg, adherence_training, adherence_nutrition, energy, notes, created_at")
      .eq("patient_id", pid).order("week_of", { ascending: false }).limit(8);
    const semanaAnterior = Number((previo.weekly_plan as { week?: unknown } | null)?.week) || null;
    const b = borradorSemanal({ respuestas: unirRespuestas(r), banderas: [...resumen.bloqueantes, ...resumen.atencion], semanaAnterior, checkins: checkins ?? [] });
    if ("razones" in b) { out.push({ patientId: pid, estado: "bloqueado", detalle: b.razones.join(" · ") }); continue; }
    const { error } = await sb.from("care_plans").insert({
      patient_id: pid, physician_id: medicoId, status: "borrador",
      content: b.contenido, weekly_plan: b.weeklyPlan, motor_draft: { ...b.motorDraft, revisar: b.revisar },
      glp1_phase: previo.glp1_phase, guides: previo.guides, checkin_every_days: previo.checkin_every_days, next_control: previo.next_control,
      cycle_week_of: semanaObjetivo, deliver_at: entregaEn,
    });
    out.push(error ? { patientId: pid, estado: "error", detalle: error.message } : { patientId: pid, estado: "creado" });
  }
  return out;
}

export type Firmado = { carePlanId: string; ok: boolean; detalle?: string };

/** Firma cada borrador (la base pone firma, ReTHUS y hora) y genera sus dos PDF. */
export async function firmarLote(sb: SupabaseClient, medicoId: string, ids: string[]): Promise<Firmado[]> {
  const out: Firmado[] = [];
  for (const id of ids) {
    const { data, error } = await sb.from("care_plans").update({ status: "firmado" }).eq("id", id).eq("physician_id", medicoId).eq("status", "borrador")
      .select("id, weekly_plan").maybeSingle();
    if (error || !data) { out.push({ carePlanId: id, ok: false, detalle: error?.message ?? "No es un borrador tuyo." }); continue; }
    if (!data.weekly_plan) { out.push({ carePlanId: id, ok: true }); continue; }
    const r = await generarDocumentosDelPlan(sb, id, medicoId);
    out.push("motivo" in r ? { carePlanId: id, ok: false, detalle: `Firmado, pero los PDF no: ${r.motivo}` } : { carePlanId: id, ok: true });
  }
  return out;
}
