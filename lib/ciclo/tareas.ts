/**
 * Tareas del ciclo semanal sobre Supabase con service role (corren solas, sin usuario).
 * Cada una es idempotente: correrla dos veces la misma semana no duplica nada.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { claveCuestionario, textoCuestionario } from "./cuestionario";
import { type Resumidor } from "./resumen";
import { lunesDe } from "./semana";

const DIAS_ACTIVO = 42;

/** Pacientes con un plan firmado en las últimas 6 semanas: los que están en el ciclo. */
export async function pacientesEnCiclo(sb: SupabaseClient, ahora: Date): Promise<string[]> {
  const desde = new Date(ahora.getTime() - DIAS_ACTIVO * 86400000).toISOString();
  const { data } = await sb.from("care_plans").select("patient_id").eq("status", "firmado").gte("signed_at", desde);
  const ids: string[] = (data ?? []).map((r: { patient_id: string }) => r.patient_id);
  return [...new Set(ids)];
}

export async function encolarCuestionarios(sb: SupabaseClient, ahora: Date, siteUrl: string) {
  const weekOf = lunesDe(ahora);
  const r = { pacientes: 0, whatsapp: 0, aviso: 0, yaEnviado: 0, errores: 0 };
  for (const pid of await pacientesEnCiclo(sb, ahora)) {
    r.pacientes++;
    const { data: wa } = await sb.rpc("has_whatsapp_consent", { p_patient: pid });
    if (wa === true) {
      const { error } = await sb.from("whatsapp_outbox").insert({
        patient_id: pid, kind: "cuestionario", body: textoCuestionario(siteUrl), dedupe_key: claveCuestionario(pid, weekOf),
      });
      if (!error) r.whatsapp++;
      else if (error.code === "23505") r.yaEnviado++;
      else r.errores++;
    } else {
      // Sin autorización: el aviso sin PHI de siempre, al check-in de la app.
      const { error } = await sb.rpc("enqueue_update_notice", { p_patient: pid, p_link_path: "/m/checkin" });
      if (error) r.errores++;
      else r.aviso++;
    }
  }
  return r;
}

export async function generarResumenes(sb: SupabaseClient, ahora: Date, resumidor: Resumidor) {
  const weekOf = lunesDe(ahora);
  const desde = new Date(ahora.getTime() - 7 * 86400000).toISOString();
  const r = { pacientes: 0, resumenes: 0, revisarHoy: 0, errores: 0 };
  for (const pid of await pacientesEnCiclo(sb, ahora)) {
    r.pacientes++;
    const [{ data: mensajes }, { data: checkins }] = await Promise.all([
      sb.from("whatsapp_inbound").select("author_role, body, received_at").eq("patient_id", pid).gte("received_at", desde).order("received_at"),
      sb.from("checkins").select("adherence_training, adherence_nutrition, energy, sleep, hunger, mood, alarm_codes, notes, created_at")
        .eq("patient_id", pid).gte("created_at", desde).order("created_at", { ascending: false }).limit(1),
    ]);
    const resumen = await resumidor.resumir({ weekOf, mensajes: mensajes ?? [], checkin: (checkins ?? [])[0] ?? null });
    const { error } = await sb.from("weekly_digests").upsert(
      { patient_id: pid, week_of: weekOf, generator: resumen.generador, summary: resumen, review_today: resumen.revisarHoy },
      { onConflict: "patient_id,week_of,generator" },
    );
    if (error) r.errores++;
    else {
      r.resumenes++;
      if (resumen.revisarHoy) r.revisarHoy++;
    }
  }
  return r;
}
