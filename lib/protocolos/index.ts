import type { ProtocolId } from "../clinical_approval";
import { P01 } from "./p01";
import { P02 } from "./p02";
import { P03_VERSION } from "./p03";
import { P04_VERSION } from "./p04";
import type { PlantillaConsulta } from "./tipos";

export const PLANTILLAS: Record<"TAS-P01" | "TAS-P02", PlantillaConsulta> = { "TAS-P01": P01, "TAS-P02": P02 };

/** Versión de cada plantilla ESTRUCTURADA (scripts/test_gate.ts la compara con el gate). */
export const VERSION_PLANTILLA: Record<ProtocolId, string> = {
  "TAS-P01": P01.version,
  "TAS-P02": P02.version,
  "TAS-P03": P03_VERSION,
  "TAS-P04": P04_VERSION,
};

/** Campos requeridos sin llenar de una nota (los bloques soloPresencial se saltan en telemedicina). */
export function camposFaltantes(p: PlantillaConsulta, contenido: Record<string, unknown>, modalidad: "telemedicina" | "presencial"): string[] {
  const out: string[] = [];
  for (const b of p.bloques) {
    if (b.soloPresencial && modalidad === "telemedicina") continue;
    for (const c of b.campos) {
      if (!c.requerido) continue;
      const v = contenido[c.id];
      if (v === undefined || v === null || String(v).trim() === "") out.push(`${b.id} ${c.etiqueta}`);
    }
  }
  if (p.id === "TAS-P01" && modalidad === "telemedicina" && String(contenido["limite_telemedicina"] ?? "").trim() === "") {
    out.push("4.7 Constancia del límite del examen por video");
  }
  return out;
}
