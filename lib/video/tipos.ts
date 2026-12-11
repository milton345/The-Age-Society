/**
 * VIDEOCONSULTA — interfaz neutra (CLAUDE.md, etapa 5: "se decide antes de construir").
 *
 * 🔴 El proveedor real (Daily, Whereby u otro) NO está decidido. Requisitos para elegirlo:
 * DPA/BAA firmado, datos en la región, sin grabación por defecto, y lo que exija la
 * habilitación de telemedicina en REPS (*requiere validación externa*). Hasta entonces solo
 * existe el proveedor `prueba`, que no transmite video.
 */
export type RolSala = "paciente" | "medico";

export type Sala = {
  proveedor: string;
  salaId: string;
  /** El proveedor real devolvería una URL firmada/expirable o un token. */
  url: string;
  expiraEn: string;
};

export interface ProveedorVideo {
  readonly nombre: string;
  /** Idempotente por cita: la misma cita → la misma sala. */
  crearSala(cita: { id: string; termina: string }): Promise<Sala>;
  /** Credencial de entrada para un participante. Nunca incluye PHI en la URL. */
  urlEntrada(sala: Sala, rol: RolSala, participanteId: string): Promise<string>;
}

export type CitaParaSala = {
  id: string;
  patient_id: string;
  physician_id: string;
  modality: string;
  status: string;
  starts_at: string;
  ends_at: string;
};

export const MINUTOS_ANTES = 15;
export const MINUTOS_DESPUES = 30;

/** ¿Puede este usuario entrar ahora a la sala de esta cita? Devuelve el motivo si no. */
export function puedeEntrar(cita: CitaParaSala, usuarioId: string, ahora = new Date()): { ok: true; rol: RolSala } | { ok: false; motivo: string } {
  if (cita.modality !== "telemedicina") return { ok: false, motivo: "La cita no es por telemedicina." };
  if (cita.status !== "confirmada") return { ok: false, motivo: "La cita no está confirmada (¿pago pendiente?)." };
  const rol: RolSala | null = usuarioId === cita.patient_id ? "paciente" : usuarioId === cita.physician_id ? "medico" : null;
  if (!rol) return { ok: false, motivo: "No eres participante de esta cita." };
  const abre = new Date(cita.starts_at).getTime() - MINUTOS_ANTES * 60000;
  const cierra = new Date(cita.ends_at).getTime() + MINUTOS_DESPUES * 60000;
  if (ahora.getTime() < abre) return { ok: false, motivo: `La sala abre ${MINUTOS_ANTES} minutos antes de la cita.` };
  if (ahora.getTime() > cierra) return { ok: false, motivo: "La sala ya cerró." };
  return { ok: true, rol };
}
