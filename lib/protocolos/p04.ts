/**
 * TAS-P04 · GLP-1: candidatura, inicio, seguimiento y suspensión.
 * docs/protocolos/TAS-P04_criterios_glp1.md
 *
 * 🔴 Requiere validación externa: verificar contra el registro INVIMA y la ficha técnica.
 * La app organiza la candidatura y BLOQUEA la fórmula; nunca elige molécula ni dosis.
 */
export const P04_VERSION = "0.1";

export const INDICACION = [
  { id: "imc30", texto: "IMC ≥30" },
  { id: "imc27_comorb", texto: "IMC ≥27 con al menos una comorbilidad relacionada con el peso" },
] as const;

/** Bloquean la fórmula hasta que el médico las DESCARTE explícitamente (P04 §2). */
export const CONTRAINDICACIONES = [
  { id: "cmt_men2", texto: "Antecedente personal o familiar de carcinoma medular de tiroides o MEN2" },
  { id: "embarazo", texto: "Embarazo, lactancia o intención de embarazo" },
  { id: "pancreatitis", texto: "Pancreatitis previa" },
  { id: "hipersensibilidad", texto: "Hipersensibilidad conocida" },
] as const;

/** Exigen una nota del médico si están presentes (P04 §2). */
export const PRECAUCIONES = [
  { id: "biliar", texto: "Patología biliar" },
  { id: "renal_hepatica", texto: "Enfermedad renal o hepática" },
  { id: "retinopatia", texto: "Diabetes con retinopatía" },
  { id: "insulina_su", texto: "Uso de insulina o sulfonilureas (riesgo de hipoglucemia)" },
  { id: "tca", texto: "SCOFF positivo o TCA" },
  { id: "gastroparesia", texto: "Gastroparesia" },
  { id: "tiroides", texto: "Enfermedad tiroidea en tratamiento" },
] as const;

/** Línea base de la Fase 0 (P04 §3.2). */
export const LINEA_BASE = [
  { id: "peso", texto: "Peso" },
  { id: "cintura", texto: "Cintura" },
  { id: "composicion", texto: "Composición (InBody)" },
  { id: "fuerza", texto: "Marcas de fuerza en 2–3 ejercicios" },
  { id: "panel_b", texto: "Laboratorios del Panel B (TAS-P03)" },
] as const;

export type EstadoContra = "descartada" | "presente" | "sin_evaluar";
export type ChecklistGlp1 = {
  indicacion: string[];
  contraindicaciones: Record<string, EstadoContra>;
  precauciones: Record<string, { presente: boolean; nota: string }>;
  lineaBase: Record<string, boolean>;
  motivoSinLineaBase: string;
};

export function checklistVacio(): ChecklistGlp1 {
  return {
    indicacion: [],
    contraindicaciones: Object.fromEntries(CONTRAINDICACIONES.map((c) => [c.id, "sin_evaluar"])) as Record<string, EstadoContra>,
    precauciones: Object.fromEntries(PRECAUCIONES.map((p) => [p.id, { presente: false, nota: "" }])),
    lineaBase: Object.fromEntries(LINEA_BASE.map((l) => [l.id, false])),
    motivoSinLineaBase: "",
  };
}

/**
 * ¿Se puede FIRMAR una fórmula de GLP-1? Devuelve la lista de bloqueos (vacía = sí).
 * Lo desconocido bloquea: una contraindicación "sin_evaluar" bloquea igual que una presente.
 * Esto no dice que la fórmula sea correcta: solo que el checklist del protocolo se cumplió.
 */
export function bloqueosFormulaGlp1(c: ChecklistGlp1): string[] {
  const b: string[] = [];
  if (c.indicacion.length === 0) b.push("Sin criterio de indicación marcado (P04 §2).");
  for (const x of CONTRAINDICACIONES) {
    const e = c.contraindicaciones[x.id] ?? "sin_evaluar";
    if (e === "presente") b.push(`Contraindicación presente: ${x.texto}.`);
    if (e === "sin_evaluar") b.push(`Contraindicación sin descartar: ${x.texto}.`);
  }
  for (const p of PRECAUCIONES) {
    const v = c.precauciones[p.id];
    if (v?.presente && v.nota.trim().length < 10) b.push(`Precaución presente sin nota del médico: ${p.texto}.`);
  }
  const lineaCompleta = LINEA_BASE.every((l) => c.lineaBase[l.id] === true);
  if (!lineaCompleta && c.motivoSinLineaBase.trim().length < 10) {
    b.push("Línea base incompleta y sin motivo registrado (P04 §3.2).");
  }
  return b;
}
