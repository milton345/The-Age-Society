/**
 * SEGUIMIENTO POR WHATSAPP — la regla que reemplaza a "cero PHI en WhatsApp" (18-dic-2026).
 *
 * Decisión del Dr. Lara: el plan de nutrición y el de ejercicio, y su seguimiento, van
 * al grupo de WhatsApp del paciente (con su entrenador y su médico), porque así se
 * cumple más. Con estos límites, que la base impone y este archivo espeja:
 *
 *  1. Solo con la autorización `whatsapp_seguimiento` firmada y vigente. Es aparte de
 *     las obligatorias, se puede revocar, y al revocarla se cancela lo pendiente y el
 *     número sale del grupo.
 *  2. Solo estos tipos de envío. Exámenes, resultados, fórmulas, órdenes, notas de
 *     consulta e historia clínica NUNCA salen por WhatsApp: viven en la app.
 *  3. Un PDF de plan solo sale de un plan FIRMADO por el médico.
 *  4. Cada envío queda en `access_logs`.
 *  5. Los avisos sin PHI de `notifications_outbox` siguen igual para quien no autoriza.
 *
 * 🔴 REQUIERE VALIDACIÓN EXTERNA (abogado sanitario): Ley 1581/2012 (dato sensible por un
 * canal de terceros con autorización expresa), Res. 1644/2026 art. 24.5 (WhatsApp no es
 * plataforma de telemedicina: aquí no se presta el acto médico, solo se entrega el plan
 * firmado y se acompaña), y el tratamiento de datos por Meta como encargado.
 */

/** Tipos de envío permitidos. Espejo del CHECK de `whatsapp_outbox.kind`. */
export const TIPOS_ENVIO = ["plan_nutricion_pdf", "plan_ejercicio_pdf", "mensaje_entrenador", "cuestionario"] as const;
export type TipoEnvio = (typeof TIPOS_ENVIO)[number];

/** Lo que jamás sale por WhatsApp, aunque haya autorización. */
export const NUNCA_POR_WHATSAPP = [
  "resultados de laboratorio",
  "órdenes de laboratorio",
  "fórmulas médicas",
  "notas de consulta e historia clínica",
  "lectura de resultados y edad biológica",
] as const;

/**
 * Temas que un mensaje escrito a mano (entrenador o cuestionario) no puede tocar: van
 * por la app con el médico. Es la misma expresión del CHECK de la base; la prueba
 * test_whatsapp exige que la migración la contenga TAL CUAL.
 */
export const PATRON_TEMA_CLINICO =
  "(semaglut|tirzepat|liraglut|ozempic|wegovy|mounjaro|testoster|estradiol|progester|dosis|[0-9] ?mg\\M|miligram|laborator|ex[aá]men|resultado de|f[oó]rmula m[eé]dica|diagn[oó]stic|prescri)";

/** Versión JS del patrón (POSIX \M = fin de palabra → \b). */
export const RE_TEMA_CLINICO = new RegExp(PATRON_TEMA_CLINICO.replace("\\M", "\\b"), "i");

export const MAX_LARGO_MENSAJE = 1000;

export type Envio = {
  tipo: string;
  autorizacionVigente: boolean;
  /** Para los PDF: ¿el documento sale de un plan firmado del mismo paciente? */
  planFirmado?: boolean;
  texto?: string | null;
};

export type Veredicto = { ok: true } | { ok: false; motivo: string };

/** La misma decisión que toma el trigger `whatsapp_outbox_guard`, para la UI y las pruebas. */
export function puedeEncolar(e: Envio): Veredicto {
  if (!(TIPOS_ENVIO as readonly string[]).includes(e.tipo)) {
    return { ok: false, motivo: "Ese contenido no sale por WhatsApp: vive en la app." };
  }
  if (!e.autorizacionVigente) {
    return { ok: false, motivo: "El paciente no tiene vigente la autorización de seguimiento por WhatsApp." };
  }
  const esPdf = e.tipo === "plan_nutricion_pdf" || e.tipo === "plan_ejercicio_pdf";
  if (esPdf) {
    if (!e.planFirmado) return { ok: false, motivo: "Solo se envía el PDF de un plan firmado por el médico." };
    return { ok: true };
  }
  const texto = (e.texto ?? "").trim();
  if (texto.length === 0) return { ok: false, motivo: "El mensaje está vacío." };
  if (texto.length > MAX_LARGO_MENSAJE) return { ok: false, motivo: `Máximo ${MAX_LARGO_MENSAJE} caracteres.` };
  if (RE_TEMA_CLINICO.test(texto)) {
    return { ok: false, motivo: "Ese tema (medicamentos, dosis, exámenes o diagnósticos) va por la app con el médico." };
  }
  return { ok: true };
}

/** Pie de foto de cada PDF en el grupo. Sin datos clínicos: el contenido va en el PDF. */
export function leyendaPdf(tipo: "plan_nutricion_pdf" | "plan_ejercicio_pdf", semana: number): string {
  const que = tipo === "plan_nutricion_pdf" ? "nutrición y lista de mercado" : "entrenamiento";
  return `Tu plan de ${que} de la semana ${semana}, firmado por tu médico. Dudas aquí en el grupo.`;
}
