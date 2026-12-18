/**
 * Genera y guarda los dos PDF de un plan FIRMADO (servidor).
 *
 * Corre con la sesión del médico que firmó: RLS deja subir al bucket `planes` y crear
 * la fila en `plan_documents` solo al médico tratante, y la base exige que el plan esté
 * firmado y tenga `weekly_plan`. Si el paciente autorizó WhatsApp, la base encola los dos
 * PDF al grupo (trigger `enqueue_plan_document`); si no, quedan solo en la app.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { esWeeklyPlan, pdfEjercicio, pdfNutricion, primerNombre, type PdfPlan } from "./planes_pdf";

export type ResultadoDocumentos = { ok: true; generados: number } | { ok: false; motivo: string };

export function rutaPdf(patientId: string, carePlanId: string, tipo: PdfPlan["tipo"]): string {
  return `${patientId}/${carePlanId}/${tipo}.pdf`;
}

export async function generarDocumentosDelPlan(sb: SupabaseClient, carePlanId: string, autorId: string): Promise<ResultadoDocumentos> {
  const { data: plan, error } = await sb
    .from("care_plans")
    .select("id, patient_id, physician_id, status, weekly_plan, signed_rethus, signed_at")
    .eq("id", carePlanId)
    .maybeSingle();
  if (error || !plan) return { ok: false, motivo: "No se encontró el plan." };
  if (plan.status !== "firmado" || !plan.signed_at) return { ok: false, motivo: "El plan no está firmado." };
  if (!esWeeklyPlan(plan.weekly_plan)) return { ok: false, motivo: "El plan no tiene versión estructurada: los PDF salen del borrador del motor aprobado al firmar." };

  const [{ data: paciente }, { data: medico }] = await Promise.all([
    sb.from("profiles").select("full_name").eq("id", plan.patient_id).maybeSingle(),
    sb.from("physicians").select("signature_name").eq("id", plan.physician_id).maybeSingle(),
  ]);
  const entrada = {
    plan: plan.weekly_plan,
    nombre: primerNombre(paciente?.full_name),
    firma: { medico: medico?.signature_name ?? "tu médico", rethus: plan.signed_rethus ?? "", firmadoEn: plan.signed_at },
  };

  let generados = 0;
  for (const pdf of [pdfNutricion(entrada), pdfEjercicio(entrada)]) {
    const ruta = rutaPdf(plan.patient_id, plan.id, pdf.tipo);
    const up = await sb.storage.from("planes").upload(ruta, pdf.bytes, { contentType: "application/pdf", upsert: false });
    if (up.error) return { ok: false, motivo: `No se pudo subir el PDF de ${pdf.tipo}: ${up.error.message}` };
    const ins = await sb.from("plan_documents").insert({
      patient_id: plan.patient_id,
      care_plan_id: plan.id,
      kind: pdf.tipo,
      storage_path: ruta,
      sha256: pdf.sha256,
      generator_version: pdf.version,
      created_by: autorId,
    });
    if (ins.error) return { ok: false, motivo: `No se pudo registrar el PDF de ${pdf.tipo}: ${ins.error.message}` };
    generados++;
  }
  return { ok: true, generados };
}
