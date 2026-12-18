/**
 * Fechas del ciclo semanal, en hora de Bogotá (UTC−5 todo el año, sin horario de verano).
 *
 *  - Jueves 6:00 p. m.: cuestionario.
 *  - Viernes: resumen del grupo y del check-in, borrador del motor, revisión y firma por lote.
 *  - Sábado 8:00 a. m.: los PDF de la semana siguiente salen al grupo.
 */
const OFFSET_MS = 5 * 3600_000;

/** Lunes (AAAA-MM-DD, Bogotá) de la semana de `fecha`: la clave `week_of` del ciclo. */
export function lunesDe(fecha: Date): string {
  const local = new Date(fecha.getTime() - OFFSET_MS);
  const dia = (local.getUTCDay() + 6) % 7; // 0 = lunes
  local.setUTCDate(local.getUTCDate() - dia);
  return local.toISOString().slice(0, 10);
}

/** El próximo sábado a las 8:00 a. m. de Bogotá estrictamente después de `desde` (ISO UTC). */
export function proximoSabado8am(desde: Date): string {
  const local = new Date(desde.getTime() - OFFSET_MS);
  const dias = (6 - local.getUTCDay() + 7) % 7;
  const objetivo = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + dias, 8, 0, 0));
  if (objetivo.getTime() <= local.getTime()) objetivo.setUTCDate(objetivo.getUTCDate() + 7);
  return new Date(objetivo.getTime() + OFFSET_MS).toISOString();
}

/** Lunes siguiente al de `fecha`: la semana que cubre el plan que sale el sábado. */
export function lunesSiguiente(fecha: Date): string {
  const l = new Date(`${lunesDe(fecha)}T12:00:00Z`);
  l.setUTCDate(l.getUTCDate() + 7);
  return l.toISOString().slice(0, 10);
}
