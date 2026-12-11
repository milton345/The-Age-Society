/**
 * Plantillas estructuradas de los protocolos TAS (docs/protocolos/TAS-P0x.md).
 *
 * Son la versión EJECUTABLE del documento: la app del médico las recorre bloque a bloque.
 * No añaden ni quitan contenido clínico respecto al .md. Si cambias una pregunta, un
 * umbral o un paso: SUBE `version` aquí Y en lib/clinical_approval.ts, y pon
 * `approved: false` (scripts/test_gate.ts exige que coincidan).
 */
import type { ProtocolId } from "../clinical_approval";

export type TipoCampo = "texto" | "texto_largo" | "numero" | "si_no" | "seleccion";

export type Campo = {
  id: string;
  etiqueta: string;
  tipo: TipoCampo;
  requerido?: boolean;
  opciones?: string[];
  unidad?: string;
  ayuda?: string;
};

export type Bloque = {
  id: string;          // p. ej. "4.7"
  titulo: string;
  contenidoMinimo: string;
  /** Qué muestra el panel del motor junto a este bloque (texto del protocolo). */
  ayudaMotor?: string;
  campos: Campo[];
  /** Solo en presencial (P01 §2). */
  soloPresencial?: boolean;
};

export type PlantillaConsulta = {
  id: ProtocolId;
  version: string;
  titulo: string;
  fuente: string;
  bloques: Bloque[];
  /** Reglas que la app hace cumplir (texto del protocolo, para mostrar). */
  reglas: string[];
};
