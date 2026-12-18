/**
 * Repositorio del despacho sobre Supabase con service role (sin usuario: es el canal).
 * Solo lee lo que el envío necesita: el pendiente, el destino y el PDF.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Pendiente, Repositorio } from "./despacho";
import { normalizarNumero, type Destino } from "./tipos";

export function repositorioSupabase(sb: SupabaseClient): Repositorio {
  return {
    async pendientes(limite, ahora) {
      const { data } = await sb
        .from("whatsapp_outbox")
        .select("id, patient_id, kind, plan_document_id, body")
        .eq("status", "pendiente")
        .lte("send_after", ahora.toISOString())
        .order("created_at")
        .limit(limite);
      return (data ?? []) as Pendiente[];
    },
    async destino(patientId): Promise<Destino | null> {
      const { data: g } = await sb.from("whatsapp_groups").select("wa_group_id, status").eq("patient_id", patientId).maybeSingle();
      if (g?.status === "activo" && g.wa_group_id) return { tipo: "grupo", grupoId: g.wa_group_id };
      // Sin grupo activo (p. ej., Meta aún no habilita grupos): chat 1:1 con el paciente.
      if (g && g.status !== "activo" && g.status !== "por_crear") return null; // retiro pendiente o cerrado
      const { data: p } = await sb.from("profiles").select("phone").eq("id", patientId).maybeSingle();
      const n = normalizarNumero(p?.phone);
      return n ? { tipo: "numero", numero: n } : null;
    },
    async pdf(planDocumentId) {
      const { data: d } = await sb.from("plan_documents").select("storage_path, kind, care_plan_id").eq("id", planDocumentId).maybeSingle();
      if (!d) return null;
      const { data: cp } = await sb.from("care_plans").select("weekly_plan").eq("id", d.care_plan_id).maybeSingle();
      const semana = Number((cp?.weekly_plan as { week?: unknown } | null)?.week) || 1;
      const { data: u } = await sb.storage.from("planes").createSignedUrl(d.storage_path, 900);
      if (!u?.signedUrl) return null;
      const nombreArchivo = `${d.kind === "nutricion" ? "Nutricion" : "Entrenamiento"}_semana_${semana}.pdf`;
      return { url: u.signedUrl, semana, nombreArchivo };
    },
    async marcarEnviado(id, idMensaje) {
      const { error } = await sb.from("whatsapp_outbox").update({ status: "enviado", wa_message_id: idMensaje }).eq("id", id).eq("status", "pendiente");
      return error ? { ok: false, error: error.message } : { ok: true };
    },
    async marcarError(id, error) {
      await sb.from("whatsapp_outbox").update({ status: "error", error: error.slice(0, 500) }).eq("id", id).eq("status", "pendiente");
    },
  };
}
