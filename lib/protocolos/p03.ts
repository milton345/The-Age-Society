/**
 * TAS-P03 · Paneles de laboratorio por motivo — docs/protocolos/TAS-P03_paneles_laboratorio_por_motivo.md
 *
 * El "objetivo de riesgo" es el texto de la guía del Dr. Lara, mostrado como REFERENCIA
 * al médico. La app no clasifica ni interpreta el valor: eso es la lectura médica.
 */
export const P03_VERSION = "0.1";

export type Analito = {
  codigo: string;
  nombre: string;
  /** Unidad en que se captura (la del laboratorio colombiano). */
  unidad: string;
  objetivoGuia?: string;
  /** Clave en PhenoAgeLabs y conversión desde la unidad de captura. */
  pheno?: { clave: "albumin_gL" | "alp_UL" | "creatinine_umolL" | "crp_mgL" | "glucose_mmolL" | "wbc_1000" | "lymphocyte_pct" | "mcv_fL" | "rdw_pct"; factor: number };
};

export const ANALITOS: Analito[] = [
  { codigo: "apob", nombre: "ApoB", unidad: "mg/dL", objetivoGuia: "<90 mg/dL sin otros factores" },
  { codigo: "lpa", nombre: "Lp(a)", unidad: "mg/dL", objetivoGuia: "<50 mg/dL o <125 nmol/L" },
  { codigo: "colesterol_total", nombre: "Colesterol total", unidad: "mg/dL" },
  { codigo: "ldl", nombre: "LDL", unidad: "mg/dL" },
  { codigo: "hdl", nombre: "HDL", unidad: "mg/dL" },
  { codigo: "trigliceridos", nombre: "Triglicéridos", unidad: "mg/dL" },
  { codigo: "hba1c", nombre: "HbA1c", unidad: "%", objetivoGuia: "<5,7 %" },
  // glucosa en mg/dL → mmol/L: ÷18 (toPhenoUnits.glucose_from_mgdL)
  { codigo: "glucosa", nombre: "Glucosa en ayunas", unidad: "mg/dL", pheno: { clave: "glucose_mmolL", factor: 1 / 18 } },
  { codigo: "insulina", nombre: "Insulina en ayunas", unidad: "µU/mL", objetivoGuia: "<8 µU/mL" },
  { codigo: "alt", nombre: "ALT", unidad: "U/L", objetivoGuia: "<30 ♂ / <25 ♀" },
  { codigo: "tsh", nombre: "TSH", unidad: "mUI/L", objetivoGuia: "0,5–4,0 mUI/L" },
  { codigo: "ferritina", nombre: "Ferritina", unidad: "ng/mL", objetivoGuia: "30–200 ng/mL con PCR normal" },
  // albúmina g/dL → g/L: ×10
  { codigo: "albumina", nombre: "Albúmina", unidad: "g/dL", pheno: { clave: "albumin_gL", factor: 10 } },
  { codigo: "fosfatasa_alcalina", nombre: "Fosfatasa alcalina", unidad: "U/L", pheno: { clave: "alp_UL", factor: 1 } },
  // creatinina mg/dL → µmol/L: ×88,42
  { codigo: "creatinina", nombre: "Creatinina", unidad: "mg/dL", pheno: { clave: "creatinine_umolL", factor: 88.42 } },
  { codigo: "tfge", nombre: "TFGe", unidad: "mL/min/1,73m²" },
  // PCR en mg/L (la conversión a mg/dL es interna del motor)
  { codigo: "pcr_us", nombre: "PCR ultrasensible", unidad: "mg/L", pheno: { clave: "crp_mgL", factor: 1 } },
  { codigo: "leucocitos", nombre: "Leucocitos", unidad: "×10³/µL", pheno: { clave: "wbc_1000", factor: 1 } },
  { codigo: "linfocitos_pct", nombre: "Linfocitos", unidad: "%", pheno: { clave: "lymphocyte_pct", factor: 1 } },
  { codigo: "vcm", nombre: "VCM", unidad: "fL", pheno: { clave: "mcv_fL", factor: 1 } },
  { codigo: "ade", nombre: "ADE (RDW)", unidad: "%", pheno: { clave: "rdw_pct", factor: 1 } },
  // Panel B
  { codigo: "t4l", nombre: "T4 libre", unidad: "ng/dL" },
  { codigo: "t3", nombre: "T3", unidad: "ng/dL" },
  { codigo: "vitamina_d", nombre: "Vitamina D (25-OH)", unidad: "ng/mL" },
  { codigo: "b12", nombre: "Vitamina B12", unidad: "pg/mL" },
  { codigo: "hierro", nombre: "Hierro sérico", unidad: "µg/dL" },
  { codigo: "ast", nombre: "AST", unidad: "U/L" },
  { codigo: "lipasa", nombre: "Lipasa basal (a criterio)", unidad: "U/L" },
  { codigo: "bhcg", nombre: "Prueba de embarazo (si aplica)", unidad: "cualitativo" },
];

export const ANALITO = new Map(ANALITOS.map((a) => [a.codigo, a]));

export type Panel = { id: "A" | "B" | "C" | "D"; nombre: string; analitos: string[]; definido: boolean; nota?: string };

export const PANEL_A: Panel = {
  id: "A",
  nombre: "Base de longevidad (todo miembro, valoración inicial)",
  definido: true,
  analitos: ["apob", "lpa", "colesterol_total", "ldl", "hdl", "trigliceridos", "hba1c", "glucosa", "insulina", "alt", "tsh", "ferritina",
    "albumina", "fosfatasa_alcalina", "creatinina", "tfge", "pcr_us", "leucocitos", "linfocitos_pct", "vcm", "ade"],
};
export const PANEL_B: Panel = {
  id: "B",
  nombre: "Peso y composición / candidatura a GLP-1 (añade al A)",
  definido: true,
  analitos: ["t4l", "t3", "vitamina_d", "b12", "hierro", "ast"],
  nota: "A criterio médico: lipasa basal; perfil de embarazo si aplica.",
};
export const PANEL_C: Panel = {
  id: "C",
  nombre: "Hormonal",
  definido: false,
  analitos: [],
  nota: "🔴 Por definir con el director médico (P03 pregunta 4). No se puede ordenar como panel.",
};
export const PANEL_D: Panel = {
  id: "D",
  nombre: "Control (lo alterado + lo que exige el plan)",
  definido: true,
  analitos: [],
  nota: "Selección individual del médico.",
};
export const PANELES = [PANEL_A, PANEL_B, PANEL_C, PANEL_D];

/** Los 9 biomarcadores de PhenoAge (más la edad). */
export const PHENO_CODIGOS = ANALITOS.filter((a) => a.pheno).map((a) => a.codigo);

export const CONDICIONES_TOMA = [
  "Ayuno de 9 a 12 horas, solo agua.",
  "Sin alcohol las 48 horas previas.",
  "Sin entrenamiento intenso el día anterior.",
  "Si cursa o viene de una infección, esperar 2–3 semanas (la ferritina y la PCR suben).",
];

/** Lista de analitos de una orden a partir de paneles + extras (sin duplicados). */
export function analitosDeOrden(paneles: string[], extras: string[] = []): string[] {
  const out = new Set<string>();
  for (const p of PANELES) {
    if (!paneles.includes(p.id)) continue;
    if (!p.definido) throw new Error(`Panel ${p.id} sin definir: no se puede ordenar`);
    p.analitos.forEach((a) => out.add(a));
  }
  extras.filter((e) => ANALITO.has(e)).forEach((e) => out.add(e));
  return [...out];
}
