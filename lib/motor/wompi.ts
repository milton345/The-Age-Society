import { createHash, timingSafeEqual } from "crypto";

/**
 * Wompi Web Checkout (sandbox y producción con las mismas rutas).
 * IMPORTANTE: verificar nombres de parámetros y esquema de firma contra la
 * documentación vigente de Wompi antes de pasar a producción:
 * https://docs.wompi.co
 */

export const WOMPI_CHECKOUT_URL = "https://checkout.wompi.co/p/";

export function basicPriceCents(): number {
  return parseInt(process.env.NEXT_PUBLIC_BASIC_PRICE_CENTS || "14990000", 10);
}

/** Firma de integridad: SHA256(referencia + monto_en_centavos + moneda + secreto). */
export function integritySignature(reference: string, amountInCents: number, currency = "COP"): string {
  const secret = process.env.WOMPI_INTEGRITY_SECRET!;
  return createHash("sha256")
    .update(`${reference}${amountInCents}${currency}${secret}`)
    .digest("hex");
}

export function newPaymentReference(userId: string): string {
  return `ELV-${userId.slice(0, 8)}-${Date.now()}`;
}

/**
 * ─── DEFENSAS DEL WEBHOOK (además de la firma) ────────────────────────────────────
 * La firma prueba que el evento lo emitió Wompi. No prueba que sea RECIENTE (un evento
 * legítimo viejo se puede re-enviar), ni que el MONTO sea el que cobramos, ni que la
 * TRANSICIÓN de estado tenga sentido (un `declined` rezagado no puede pisar un
 * `approved`). Estas tres funciones son puras y están fijadas por tests.
 */

/** Ventana de frescura del evento (Wompi manda `timestamp` en segundos Unix). */
export const WOMPI_EVENT_MAX_AGE_SECONDS = 300;

export function isEventFresh(eventTimestampSec: number, nowMs: number): boolean {
  if (!Number.isFinite(eventTimestampSec) || eventTimestampSec <= 0) return false;
  return Math.abs(nowMs / 1000 - eventTimestampSec) <= WOMPI_EVENT_MAX_AGE_SECONDS;
}

export type PaymentStatus = "pending" | "approved" | "declined" | "voided" | "error";

/**
 * Máquina de estados del pago. `pending` puede ir a cualquier terminal; `approved` solo
 * admite `voided` (anulación real posterior). Todo lo demás es un evento fuera de orden
 * o un replay: se registra y NO toca la fila. Un reintento de pago crea una referencia
 * nueva — jamás resucita esta.
 */
export function isValidTransition(current: PaymentStatus, next: PaymentStatus): boolean {
  if (current === next) return true; // idempotencia: reprocesar el mismo estado no daña
  if (current === "pending") return true;
  if (current === "approved") return next === "voided";
  return false; // declined / voided / error son terminales
}

/** El monto y la moneda del evento deben ser EXACTAMENTE los de la fila que creamos. */
export function amountMatches(
  tx: { amount_in_cents?: unknown; currency?: unknown },
  payment: { amount_in_cents: number; currency: string },
): boolean {
  return (
    Number(tx.amount_in_cents) === payment.amount_in_cents &&
    String(tx.currency ?? "") === payment.currency
  );
}

/**
 * Verificación del checksum de eventos (webhook).
 * Wompi envía event.signature.properties (rutas de data a concatenar en orden)
 * y event.timestamp. checksum = SHA256(valores_concatenados + timestamp + events_secret).
 */
export function verifyEventChecksum(event: {
  data: Record<string, unknown>;
  timestamp: number;
  signature: { properties: string[]; checksum: string };
}): boolean {
  /**
   * 🔴 FAIL-CLOSED. Antes: `process.env.WOMPI_EVENTS_SECRET!` — la exclamación es una
   * aserción de TypeScript, no un chequeo. Sin la env configurada, el checksum esperado
   * se calculaba con el literal "undefined" y CUALQUIERA podía forjar un evento válido
   * (p. ej. marcar un pago como aprobado). Un webhook de pagos sin secreto no verifica
   * a medias: rechaza todo.
   */
  const secret = process.env.WOMPI_EVENTS_SECRET;
  if (!secret) return false;
  const concatenated = event.signature.properties
    .map((path) => {
      const value = path
        .split(".")
        .reduce<unknown>((acc, key) => (acc as Record<string, unknown> | undefined)?.[key], event.data);
      return value === undefined || value === null ? "" : String(value);
    })
    .join("");
  const expected = createHash("sha256")
    .update(`${concatenated}${event.timestamp}${secret}`)
    .digest("hex");
  // Normalizar a minúsculas (Wompi documenta el checksum en MAYÚSCULAS) y
  // comparar en tiempo constante para evitar timing attacks.
  const received = String(event.signature.checksum ?? "").toLowerCase();
  if (received.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(expected, "utf8"), Buffer.from(received, "utf8"));
}
