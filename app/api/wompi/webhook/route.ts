import { NextResponse, type NextRequest } from "next/server";
import { amountMatches, isEventFresh, isValidTransition, verifyEventChecksum, type PaymentStatus } from "@/lib/motor/wompi";
import { supabaseServiceRole } from "@/lib/supabase/server";

/**
 * Webhook de Wompi (sandbox). Fail-closed: sin secreto, firma inválida, evento viejo,
 * monto distinto o transición ilegal → no se toca nada. Si el pago queda aprobado, la
 * cita pasa a `confirmada` y se encola un aviso SIN PHI.
 */
const MAPA: Record<string, PaymentStatus> = { APPROVED: "approved", DECLINED: "declined", VOIDED: "voided", ERROR: "error", PENDING: "pending" };

export async function POST(req: NextRequest) {
  let evento: { event?: string; data?: { transaction?: Record<string, unknown> }; timestamp?: number; signature?: { properties: string[]; checksum: string } };
  try {
    evento = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (evento.event !== "transaction.updated" || !evento.data?.transaction || !evento.signature || typeof evento.timestamp !== "number") {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (!verifyEventChecksum({ data: evento.data as Record<string, unknown>, timestamp: evento.timestamp, signature: evento.signature })) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  if (!isEventFresh(evento.timestamp, Date.now())) return NextResponse.json({ ok: false }, { status: 400 });

  const tx = evento.data.transaction;
  const sb = supabaseServiceRole();
  if (!sb) return NextResponse.json({ ok: false }, { status: 503 });
  const { data: pago } = await sb.from("payments").select("id, appointment_id, patient_id, amount_cents, currency, status").eq("reference", String(tx.reference ?? "")).maybeSingle();
  if (!pago) return NextResponse.json({ ok: false }, { status: 404 });
  if (!amountMatches(tx, { amount_in_cents: pago.amount_cents, currency: pago.currency })) return NextResponse.json({ ok: false }, { status: 400 });
  const nuevo = MAPA[String(tx.status ?? "")];
  if (!nuevo || !isValidTransition(pago.status as PaymentStatus, nuevo)) return NextResponse.json({ ok: true, ignorado: true });

  await sb.from("payments").update({ status: nuevo, wompi_transaction_id: String(tx.id ?? ""), updated_at: new Date().toISOString() }).eq("id", pago.id);
  if (nuevo === "approved") {
    await sb.from("appointments").update({ status: "confirmada" }).eq("id", pago.appointment_id).eq("status", "pendiente_pago");
    await sb.rpc("enqueue_update_notice", { p_patient: pago.patient_id, p_link_path: "/m/citas" });
  }
  return NextResponse.json({ ok: true });
}
