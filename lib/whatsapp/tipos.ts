/**
 * CANAL DE WHATSAPP — interfaz neutra (etapa 6, entrega 2).
 *
 * Igual que el video: solo existe el proveedor `prueba`, que no transmite nada. El
 * adaptador de Meta (Cloud API) está escrito pero no se activa sin llaves, y conectar el
 * número espera el sí del Dr. Lara. Los grupos por API exigen cuenta oficial verificada
 * por Meta; mientras no exista, el envío cae a chat 1:1 con el número del paciente.
 */
export type Destino = { tipo: "grupo"; grupoId: string } | { tipo: "numero"; numero: string };

export type Resultado = { ok: true; idMensaje: string } | { ok: false; error: string };

export interface CanalWhatsApp {
  readonly nombre: string;
  /** PDF por enlace firmado y corto: el proveedor lo descarga una vez. */
  enviarDocumento(d: Destino, doc: { url: string; nombreArchivo: string; leyenda: string }): Promise<Resultado>;
  enviarTexto(d: Destino, texto: string): Promise<Resultado>;
}

/** Número colombiano o internacional a dígitos con indicativo (57XXXXXXXXXX). null si no sirve. */
export function normalizarNumero(n: string | null | undefined): string | null {
  const d = (n ?? "").replace(/[^\d]/g, "");
  if (/^3\d{9}$/.test(d)) return `57${d}`; // celular colombiano sin indicativo
  return /^\d{10,15}$/.test(d) ? d : null;
}
