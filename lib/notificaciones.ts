/**
 * AVISOS EXTERNOS (WhatsApp, correo) — CERO PHI.
 *
 * El único texto permitido es este, y la base lo impone con un CHECK en
 * `notifications_outbox.body`. Nada de nombres de exámenes, resultados, diagnósticos,
 * fármacos ni fechas de cita: solo "tienes una actualización" y un enlace a la app.
 */
export const TEXTO_AVISO = "Tienes una actualización en The Age Society." as const;

/** Rutas permitidas en el enlace: solo secciones de la app del miembro, sin ids. */
export const RUTAS_AVISO = ["/m", "/m/citas", "/m/plan", "/m/resultados", "/m/checkin", "/m/documentos"] as const;
export type RutaAviso = (typeof RUTAS_AVISO)[number];

export function mensajeAviso(baseUrl: string, ruta: RutaAviso): string {
  return `${TEXTO_AVISO} ${baseUrl.replace(/\/$/, "")}${ruta}`;
}

/** Validador que usan los tests y cualquier canal futuro antes de enviar. */
export function avisoSinPHI(texto: string, baseUrl: string): boolean {
  return RUTAS_AVISO.some((r) => texto === mensajeAviso(baseUrl, r));
}
