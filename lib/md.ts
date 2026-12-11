import { notFound } from "next/navigation";
import { requireRole, type Sesion } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { unirRespuestas, resumenPreconsulta, type RespuestasPorModulo } from "@/lib/preconsulta";

/**
 * Abre la historia de un paciente para el MÉDICO y deja la traza en access_logs.
 * RLS ya impide leer a un paciente ajeno; esto además registra quién leyó qué.
 */
export async function abrirHistoria(patientId: string, recurso: string) {
  const s: Sesion = await requireRole(["physician"]);
  const sb = await supabaseServer();
  if (!sb) notFound();
  const { data: paciente } = await sb.from("profiles").select("id, full_name, birth_date, sex").eq("id", patientId).maybeSingle();
  if (!paciente) notFound();
  const { error } = await sb.rpc("log_access", { p_patient: patientId, p_resource: recurso, p_action: "read" });
  if (error) throw new Error("No se pudo registrar el acceso: no se muestra la historia.");
  return { s, sb, paciente };
}

export async function ultimaPreconsulta(sb: NonNullable<Awaited<ReturnType<typeof supabaseServer>>>, patientId: string) {
  const { data } = await sb.from("intakes").select("answers, submitted_at, flow_version").eq("patient_id", patientId).order("submitted_at", { ascending: false }).limit(1).maybeSingle();
  if (!data) return null;
  const r = data.answers as RespuestasPorModulo;
  return { submittedAt: data.submitted_at as string, respuestas: r, unidas: unirRespuestas(r), resumen: resumenPreconsulta(r) };
}
