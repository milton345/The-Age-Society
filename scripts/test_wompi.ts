/**
 * WEBHOOK DE PAGOS — las defensas además de la firma.
 *
 * La firma prueba que el evento lo emitió Wompi. Estos tests fijan lo que la firma NO
 * cubre: que un secreto ausente rechace todo (fail-closed), que un evento viejo no pise
 * el estado (anti-replay), que el monto sea EXACTAMENTE el cobrado, y que un `declined`
 * rezagado jamás resucite sobre un `approved` (máquina de estados).
 */

import { createHash } from "crypto";
import {
  verifyEventChecksum, isEventFresh, isValidTransition, amountMatches,
  WOMPI_EVENT_MAX_AGE_SECONDS, integritySignature,
} from "../lib/motor/wompi";

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.error(`  ✗ ${name} ${extra}`); }
}

console.log("\n1. 🔴 Sin secreto configurado, NADA verifica (fail-closed)");
{
  const prev = process.env.WOMPI_EVENTS_SECRET;
  delete process.env.WOMPI_EVENTS_SECRET;
  const forged = {
    data: { transaction: { id: "tx-1", status: "APPROVED" } },
    timestamp: 1_700_000_000,
    // El checksum que ANTES pasaba: calculado con el literal "undefined" como secreto.
    signature: {
      properties: ["transaction.id", "transaction.status"],
      checksum: createHash("sha256").update("tx-1APPROVED1700000000undefined").digest("hex"),
    },
  };
  check("el evento forjado con secreto 'undefined' se RECHAZA", verifyEventChecksum(forged) === false);
  process.env.WOMPI_EVENTS_SECRET = "secreto-de-prueba";
  const legit = {
    ...forged,
    signature: {
      properties: ["transaction.id", "transaction.status"],
      checksum: createHash("sha256").update("tx-1APPROVED1700000000secreto-de-prueba").digest("hex"),
    },
  };
  check("con el secreto puesto, el checksum correcto pasa", verifyEventChecksum(legit) === true);
  check("y en MAYÚSCULAS (como documenta Wompi) también", verifyEventChecksum({
    ...legit, signature: { ...legit.signature, checksum: legit.signature.checksum.toUpperCase() },
  }) === true);
  if (prev === undefined) delete process.env.WOMPI_EVENTS_SECRET; else process.env.WOMPI_EVENTS_SECRET = prev;
}

console.log("\n2. 🔴 Anti-replay: la firma no prueba frescura");
{
  const nowMs = 1_700_000_000_000; // fijo: los tests no dependen del reloj
  const nowSec = nowMs / 1000;
  check("evento de hace 1 min es fresco", isEventFresh(nowSec - 60, nowMs) === true);
  check(`evento justo en la ventana (${WOMPI_EVENT_MAX_AGE_SECONDS}s) es fresco`, isEventFresh(nowSec - WOMPI_EVENT_MAX_AGE_SECONDS, nowMs) === true);
  check("evento de hace 10 min NO es fresco", isEventFresh(nowSec - 600, nowMs) === false);
  check("evento del FUTURO lejano tampoco (reloj manipulado)", isEventFresh(nowSec + 600, nowMs) === false);
  check("timestamp basura no es fresco", isEventFresh(Number.NaN, nowMs) === false);
  check("timestamp 0/negativo no es fresco", isEventFresh(0, nowMs) === false && isEventFresh(-5, nowMs) === false);
}

console.log("\n3. 🔴 Máquina de estados: lo terminal no se resucita");
{
  check("pending → approved", isValidTransition("pending", "approved") === true);
  check("pending → declined", isValidTransition("pending", "declined") === true);
  check("approved → voided (anulación real)", isValidTransition("approved", "voided") === true);
  check("approved → declined JAMÁS (replay rezagado)", isValidTransition("approved", "declined") === false);
  check("approved → pending JAMÁS", isValidTransition("approved", "pending") === false);
  check("declined → approved JAMÁS (un reintento crea otra referencia)", isValidTransition("declined", "approved") === false);
  check("voided → approved JAMÁS", isValidTransition("voided", "approved") === false);
  check("mismo estado = idempotente", isValidTransition("approved", "approved") === true);
}

console.log("\n4. 🔴 El monto es el que cobramos, o no es nada");
{
  const payment = { amount_in_cents: 14990000, currency: "COP" };
  check("monto y moneda exactos pasan", amountMatches({ amount_in_cents: 14990000, currency: "COP" }, payment) === true);
  check("monto distinto NO pasa", amountMatches({ amount_in_cents: 100, currency: "COP" }, payment) === false);
  check("moneda distinta NO pasa", amountMatches({ amount_in_cents: 14990000, currency: "USD" }, payment) === false);
  check("monto ausente NO pasa", amountMatches({ currency: "COP" }, payment) === false);
  check("monto como string numérico equivalente pasa (JSON laxo)", amountMatches({ amount_in_cents: "14990000", currency: "COP" }, payment) === true);
}

console.log("\n5. La firma de integridad del checkout sigue intacta");
{
  const prev = process.env.WOMPI_INTEGRITY_SECRET;
  process.env.WOMPI_INTEGRITY_SECRET = "sec";
  const expected = createHash("sha256").update("REF-1" + "1000" + "COP" + "sec").digest("hex");
  check("SHA256(ref+monto+moneda+secreto)", integritySignature("REF-1", 1000, "COP") === expected);
  if (prev === undefined) delete process.env.WOMPI_INTEGRITY_SECRET; else process.env.WOMPI_INTEGRITY_SECRET = prev;
}

console.log(`\n${passed} pasaron, ${failed} fallaron\n`);
process.exit(failed > 0 ? 1 : 0);
