/**
 * PAGOS — Wompi, SOLO SANDBOX en este repo hasta que exista producción con concepto legal.
 * La firma de integridad y la verificación del webhook vienen del motor (lib/motor/wompi.ts,
 * fail-closed). Aquí: el guard de sandbox y la URL del checkout.
 */
import { createHash } from "crypto";
import { WOMPI_CHECKOUT_URL } from "./motor/wompi";

export type WompiConfig = { publicKey: string; integritySecret: string };

/** Llaves de sandbox de Wompi: pub_test_… / test_integrity_… */
export function esLlaveSandbox(publicKey: string): boolean {
  return /^pub_test_[A-Za-z0-9]+$/.test(publicKey);
}

/** Lee la config y RECHAZA cualquier llave que no sea de sandbox. */
export function wompiSandboxConfig(env: Record<string, string | undefined> = process.env): WompiConfig | { error: string } {
  const publicKey = (env.NEXT_PUBLIC_WOMPI_PUBLIC_KEY || "").trim();
  const integritySecret = (env.WOMPI_INTEGRITY_SECRET || "").trim();
  if (!publicKey || !integritySecret) return { error: "Wompi no está configurado (ver .env.example)." };
  if (!esLlaveSandbox(publicKey)) return { error: "Solo se aceptan llaves de SANDBOX (pub_test_…)." };
  if (/^prod_integrity_/.test(integritySecret)) return { error: "Secreto de integridad de producción rechazado." };
  return { publicKey, integritySecret };
}

export function firmaIntegridad(reference: string, amountInCents: number, currency: string, secret: string): string {
  return createHash("sha256").update(`${reference}${amountInCents}${currency}${secret}`).digest("hex");
}

/** URL del Web Checkout de Wompi. El monto y la referencia vienen de la base, no del cliente. */
export function urlCheckout(cfg: WompiConfig, p: { reference: string; amountInCents: number; currency: string; redirectUrl: string }): string {
  const q = new URLSearchParams({
    "public-key": cfg.publicKey,
    currency: p.currency,
    "amount-in-cents": String(p.amountInCents),
    reference: p.reference,
    "signature:integrity": firmaIntegridad(p.reference, p.amountInCents, p.currency, cfg.integritySecret),
    "redirect-url": p.redirectUrl,
  });
  return `${WOMPI_CHECKOUT_URL}?${q.toString()}`;
}

export function formatoCOP(cents: number): string {
  return new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(cents / 100);
}
