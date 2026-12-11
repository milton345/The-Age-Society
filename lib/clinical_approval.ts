/**
 * GATE CLÍNICO DE THE AGE SOCIETY — PUNTO ÚNICO DE VERDAD (patrón de Elevia).
 *
 * Dos capas, y ninguna reemplaza a la otra:
 *
 *  1. FIRMA POR ARTEFACTO (este archivo). El director médico firma cada PROTOCOLO
 *     (TAS-P01…P04) y cada ARTEFACTO DEL MOTOR (umbrales, cálculos) en una versión
 *     concreta. Los artefactos del motor viven en `lib/motor/clinical_approval.ts`,
 *     copiado de Elevia y re-exportado aquí sin tocarlo.
 *
 *  2. FIRMA POR ACTO (base de datos). Cada nota, plan, orden, fórmula y lectura lleva
 *     `signed_by` (médico con ReTHUS) y `signed_at`, y es inmutable después. Ver
 *     `lib/firma.ts` y la migración `0002_clinica.sql`.
 *
 * REGLA QUE NO SE NEGOCIA: si cambias un umbral, una pregunta o un paso de un protocolo,
 * SUBE SU VERSIÓN y pon `approved: false`. Una firma cubre lo que el médico leyó, no lo
 * que se escriba después. Se extiende, jamás se debilita. `scripts/test_gate.ts` exige
 * que la versión declarada aquí coincida con la de la plantilla estructurada.
 */
export {
  CLINICAL_APPROVAL as MOTOR_APPROVAL,
  ARTIFACT_LABELS as MOTOR_ARTIFACT_LABELS,
  isApproved as isMotorArtifactApproved,
  pendingApprovals as pendingMotorApprovals,
  type ClinicalArtifact as MotorArtifact,
  type ApprovalRecord,
} from "./motor/clinical_approval";
import type { ApprovalRecord } from "./motor/clinical_approval";
import { pendingApprovals as pendingMotor, ARTIFACT_LABELS as MOTOR_LABELS } from "./motor/clinical_approval";

export type ProtocolId = "TAS-P01" | "TAS-P02" | "TAS-P03" | "TAS-P04";

export const PROTOCOL_APPROVAL: Record<ProtocolId, ApprovalRecord> = {
  "TAS-P01": { approved: false, approvedBy: null, approvedAt: null, version: "0.1", notes: "Borrador 11-dic-2026. Plantilla estructurada en lib/protocolos/p01.ts." },
  "TAS-P02": { approved: false, approvedBy: null, approvedAt: null, version: "0.1", notes: "Borrador 11-dic-2026. Plantilla estructurada en lib/protocolos/p02.ts." },
  "TAS-P03": { approved: false, approvedBy: null, approvedAt: null, version: "0.1", notes: "Borrador 11-dic-2026. Panel C sin definir." },
  "TAS-P04": { approved: false, approvedBy: null, approvedAt: null, version: "0.1", notes: "Borrador 11-dic-2026. Verificar contra ficha técnica INVIMA (requiere validación externa)." },
};

export const PROTOCOL_LABELS: Record<ProtocolId, string> = {
  "TAS-P01": "Consulta de valoración inicial",
  "TAS-P02": "Consulta de control y seguimiento entre consultas",
  "TAS-P03": "Paneles de laboratorio por motivo de consulta",
  "TAS-P04": "GLP-1: candidatura, inicio, seguimiento y suspensión",
};

export function isProtocolApproved(id: ProtocolId): boolean {
  return PROTOCOL_APPROVAL[id].approved === true;
}

export function pendingProtocols(): ProtocolId[] {
  return (Object.keys(PROTOCOL_APPROVAL) as ProtocolId[]).filter((k) => !isProtocolApproved(k));
}

/**
 * Texto para el banner de la app del médico. Mientras haya algo sin firma, la app lo dice
 * en cada pantalla clínica: el médico trabaja con borradores y lo sabe.
 */
export function gateBanner(): string | null {
  const p = pendingProtocols();
  const m = pendingMotor();
  if (p.length === 0 && m.length === 0) return null;
  const partes: string[] = [];
  if (p.length) partes.push(`${p.length} protocolo(s) sin firma del director médico (${p.join(", ")})`);
  if (m.length) partes.push(`${m.length} artefacto(s) del motor sin firma (${m.map((k) => MOTOR_LABELS[k]).slice(0, 3).join("; ")}${m.length > 3 ? "…" : ""})`);
  return `Borradores: ${partes.join(" · ")}. Los cálculos son apoyo; la decisión y la firma son del médico.`;
}
