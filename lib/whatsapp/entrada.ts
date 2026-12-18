/**
 * ENTRADA DE WHATSAPP (webhook de Meta): verificación y lectura de mensajes.
 *
 * Falla cerrado: sin secreto de la app o con firma inválida no se guarda nada. Solo se
 * guardan mensajes de pacientes con autorización vigente (eso lo decide la ruta con la
 * base); lo que lee esta función no se interpreta: es texto para el resumen del médico
 * (entrega 3), nunca una instrucción.
 */
import { createHmac, timingSafeEqual } from "crypto";

/** Verificación inicial del webhook (GET con hub.mode, hub.verify_token, hub.challenge). */
export function respuestaVerificacion(params: URLSearchParams, tokenEsperado: string | null | undefined): string | null {
  const esperado = (tokenEsperado ?? "").trim();
  if (!esperado) return null;
  if (params.get("hub.mode") !== "subscribe") return null;
  const dado = params.get("hub.verify_token") ?? "";
  if (dado.length !== esperado.length || !timingSafeEqual(Buffer.from(dado), Buffer.from(esperado))) return null;
  const reto = params.get("hub.challenge") ?? "";
  return /^[\w-]{1,128}$/.test(reto) ? reto : null;
}

/** Firma X-Hub-Signature-256 = "sha256=" + HMAC-SHA256(cuerpo crudo, secreto de la app). */
export function firmaValida(cuerpoCrudo: string, cabecera: string | null, secreto: string | null | undefined): boolean {
  const s = (secreto ?? "").trim();
  if (!s || !cabecera || !cabecera.startsWith("sha256=")) return false;
  const esperada = createHmac("sha256", s).update(cuerpoCrudo, "utf8").digest("hex");
  const dada = cabecera.slice(7);
  if (dada.length !== esperada.length) return false;
  return timingSafeEqual(Buffer.from(dada, "hex"), Buffer.from(esperada, "hex"));
}

export type MensajeEntrante = {
  waMessageId: string;
  de: string;
  grupoId: string | null;
  tipo: string;
  texto: string | null;
  recibidoEn: string;
};

/** Saca los mensajes del payload de Meta. Ignora estados (entregado/leído) y lo que no entiende. */
export function leerMensajes(payload: unknown): MensajeEntrante[] {
  const out: MensajeEntrante[] = [];
  const p = payload as { object?: string; entry?: { changes?: { field?: string; value?: { messages?: Record<string, unknown>[] } }[] }[] };
  if (p?.object !== "whatsapp_business_account" || !Array.isArray(p.entry)) return out;
  for (const e of p.entry) {
    for (const c of e.changes ?? []) {
      if (c.field !== "messages") continue;
      for (const m of c.value?.messages ?? []) {
        const id = typeof m.id === "string" ? m.id : null;
        const de = typeof m.from === "string" ? m.from.replace(/\D/g, "") : null;
        if (!id || !de) continue;
        const ts = Number(m.timestamp);
        const tipo = typeof m.type === "string" ? m.type : "desconocido";
        const texto = tipo === "text" ? String((m.text as { body?: unknown } | undefined)?.body ?? "").slice(0, 4000) : null;
        const grupo = typeof m.group_id === "string" ? m.group_id : null;
        out.push({ waMessageId: id, de, grupoId: grupo, tipo, texto, recibidoEn: Number.isFinite(ts) ? new Date(ts * 1000).toISOString() : new Date(0).toISOString() });
      }
    }
  }
  return out;
}
