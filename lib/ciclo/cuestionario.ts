/**
 * CUESTIONARIO SEMANAL (jueves 6:00 p. m.).
 *
 * Con autorización de WhatsApp: un mensaje al grupo con el enlace al check-in de la app.
 * Sin autorización: el aviso sin PHI de siempre ("tienes una actualización") al check-in.
 * El check-in vive en la app (`checkins`) para que las alarmas las dispare la base. El
 * formulario dentro de WhatsApp (Flow) queda para cuando Meta esté conectado.
 */
export function textoCuestionario(siteUrl: string): string {
  const base = siteUrl.replace(/\/$/, "");
  return (
    "Es jueves de check-in. Cuéntanos cómo te fue esta semana con las comidas y los entrenamientos (2 minutos): " +
    `${base}/m/checkin . Con tus respuestas ajustamos el plan que te llega el sábado. Si algo es urgente, llama al 123.`
  );
}

/** Clave para no mandar dos cuestionarios la misma semana al mismo paciente. */
export function claveCuestionario(patientId: string, weekOf: string): string {
  return `cuestionario:${patientId}:${weekOf}`;
}
