/**
 * EDAD BIOLÓGICA (Premium) — PhenoAge, Levine et al. 2018 (Yale, validado en NHANES III).
 *
 * Determinista y basado en una fórmula PUBLICADA. NO es interpretación clínica ni un
 * acto médico: son labs que el médico ordena y revisa. El número se muestra al usuario
 * solo dentro del Plan Premium y siempre acompañado de la lectura del médico
 * (ver 02_TECH/pipeline_ia_compuerta_medica.md). La IA nunca interpreta laboratorios.
 *
 * Es nuestro candidato a "número-ancla" del Premium (respuesta de Milton: dar una
 * "edad biológica" a partir de las métricas — Pareto: máximo valor con un panel accesible).
 *
 * Panel requerido (9 biomarcadores de una química sanguínea + hemograma estándar):
 *   albúmina, fosfatasa alcalina (ALP), creatinina, PCR (CRP), glucosa en ayunas,
 *   leucocitos (WBC), % linfocitos, VCM (MCV), ADE (RDW).
 * Todos salen de exámenes de rutina de bajo costo en Colombia → alto margen, alto valor.
 */

/**
 * Unidades de ENTRADA: albumin g/L, creatinine µmol/L, glucose mmol/L, crp mg/L.
 *
 * 🔴 OJO CON LA PCR: el laboratorio la reporta en mg/L (así se recibe aquí), pero la
 * fórmula publicada de Levine/Liu 2018 usa **mg/dL** — es el error de implementación más
 * documentado de PhenoAge. Usar mg/L directo infla xb en 0,0954×ln(10) ≈ 0,22, es decir
 * ≈ +2,4 años constantes para TODO el mundo (con banda de clasificación de ±2 años: casi
 * cualquiera caía en "older"). La conversión ÷10 vive dentro de computePhenoAge; la
 * entrada sigue en mg/L porque es lo que entrega el laboratorio colombiano.
 * Referencia: paquete BioAge (Kwon & Belsky), que toma CRP en mg/dL.
 */
export type PhenoAgeLabs = {
  age: number;
  albumin_gL: number;
  alp_UL: number;
  creatinine_umolL: number;
  crp_mgL: number;
  glucose_mmolL: number;
  wbc_1000: number;
  lymphocyte_pct: number;
  mcv_fL: number;
  rdw_pct: number;
};

export type BiologicalAgeResult = {
  phenoAge: number;
  chronoAge: number;
  /** phenoAge - chronoAge; negativo = "más joven" biológicamente */
  ageDelta: number;
  band: "younger" | "on_track" | "older";
  disclaimer: string;
};

export function computePhenoAge(l: PhenoAgeLabs): number {
  // mg/L (laboratorio) → mg/dL (fórmula publicada). Ver el docblock de PhenoAgeLabs.
  const crp_mgdL = l.crp_mgL / 10;
  const lnCRP = Math.log(Math.max(crp_mgdL, 0.001));
  const xb =
    -19.907 -
    0.0336 * l.albumin_gL +
    0.0095 * l.creatinine_umolL +
    0.1953 * l.glucose_mmolL +
    0.0954 * lnCRP -
    0.012 * l.lymphocyte_pct +
    0.0268 * l.mcv_fL +
    0.3306 * l.rdw_pct +
    0.00188 * l.alp_UL +
    0.0554 * l.wbc_1000 +
    0.0804 * l.age;

  const gamma = 0.0076927;
  const tMonths = 120;
  const mortalityScore = 1 - Math.exp((-Math.exp(xb) * (Math.exp(gamma * tMonths) - 1)) / gamma);
  const phenoAge = 141.50225 + Math.log(-0.00553 * Math.log(1 - mortalityScore)) / 0.090165;
  return Math.round(phenoAge * 10) / 10;
}

export function biologicalAge(l: PhenoAgeLabs): BiologicalAgeResult {
  const phenoAge = computePhenoAge(l);
  const ageDelta = Math.round((phenoAge - l.age) * 10) / 10;
  const band = ageDelta <= -2 ? "younger" : ageDelta >= 2 ? "older" : "on_track";
  return {
    phenoAge,
    chronoAge: l.age,
    ageDelta,
    band,
    disclaimer:
      "Estimación basada en una fórmula publicada (PhenoAge, Levine 2018) sobre tus laboratorios. " +
      "No es un diagnóstico. Tu médico del programa la interpreta junto con tu historia clínica.",
  };
}

/** Conversión de unidades comunes en Colombia (mg/dL, g/dL) a unidades de ENTRADA. */
export const toPhenoUnits = {
  albumin_from_gdL: (g_dL: number) => g_dL * 10,
  creatinine_from_mgdL: (mg_dL: number) => mg_dL * 88.42,
  glucose_from_mgdL: (mg_dL: number) => mg_dL / 18.0,
  /** Si un laboratorio reporta PCR en mg/dL, convertir a la entrada estándar (mg/L). */
  crp_from_mgdL: (mg_dL: number) => mg_dL * 10,
};

/**
 * Validación de plausibilidad de los 9 biomarcadores. Devuelve la lista de problemas
 * (vacía = usable). Un lab fuera de rango casi siempre es error de unidades o de
 * digitación — y un PhenoAge calculado sobre eso es un número con cara de ciencia.
 * Rangos amplios a propósito: filtran lo IMPOSIBLE, no lo anormal (lo anormal es
 * precisamente lo que el médico quiere ver).
 */
export function validatePhenoLabs(l: PhenoAgeLabs): string[] {
  const issues: string[] = [];
  const check = (v: number, min: number, max: number, name: string, unit: string) => {
    if (!Number.isFinite(v) || v < min || v > max) {
      issues.push(`${name} fuera de rango plausible (${String(v)} ${unit}; esperado ${min}–${max}).`);
    }
  };
  check(l.age, 18, 100, "Edad", "años");
  check(l.albumin_gL, 20, 60, "Albúmina", "g/L");
  check(l.alp_UL, 10, 800, "Fosfatasa alcalina", "U/L");
  check(l.creatinine_umolL, 20, 900, "Creatinina", "µmol/L");
  check(l.crp_mgL, 0, 300, "PCR", "mg/L");
  check(l.glucose_mmolL, 2, 30, "Glucosa", "mmol/L");
  check(l.wbc_1000, 1, 50, "Leucocitos", "×10³/µL");
  check(l.lymphocyte_pct, 1, 80, "Linfocitos", "%");
  check(l.mcv_fL, 60, 130, "VCM", "fL");
  check(l.rdw_pct, 10, 30, "ADE (RDW)", "%");
  return issues;
}
