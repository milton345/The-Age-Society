/** Fechas en hora de Colombia (America/Bogota), siempre. */
const TZ = "America/Bogota";
export function fechaHora(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", { timeZone: TZ, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}
export function fecha(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}
export function hora(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}
/** Límites [inicio, fin) del día de hoy en Bogotá (UTC-5, sin horario de verano). */
export function hoyBogota(now = new Date()): { desde: string; hasta: string } {
  const local = new Date(now.getTime() - 5 * 3600 * 1000);
  const y = local.getUTCFullYear(), m = local.getUTCMonth(), d = local.getUTCDate();
  const desde = new Date(Date.UTC(y, m, d, 5, 0, 0));
  const hasta = new Date(desde.getTime() + 24 * 3600 * 1000);
  return { desde: desde.toISOString(), hasta: hasta.toISOString() };
}
