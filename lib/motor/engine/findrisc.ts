/**
 * FINDRISC — Finnish Diabetes Risk Score (Lindström & Tuomilehto, Diabetes Care 2003).
 *
 * ⚠️ BORRADOR pendiente de firma médica: artefacto `findrisc_score` en
 * `lib/clinical_approval.ts`. Este motor es PURO y NO está cableado a ningún flujo de
 * usuario: existe, está probado, y no computa nada de cara a una persona hasta que el
 * médico firme el artefacto — el mismo patrón de `glp1_track` y `biological_age`.
 *
 * ════════════════════════════════════════════════════════════════════════════════
 * POR QUÉ ESTE SCORE, Y POR QUÉ AHORA
 *
 * 1. Es EL score de tamizaje de diabetes sin laboratorio: 8 preguntas, 0–26 puntos,
 *    100% autoreportables por WhatsApp/web (la cintura se mide con una cinta de $3.000).
 * 2. Está validado en COLOMBIA: el proyecto DEMOJUAN (Barengo et al., Barranquilla y
 *    Juan Mina) lo usó como puerta de tamizaje, y la validación local reporta:
 *      · corte ≥12 → activar confirmación glucémica (S 74% / E 60%)
 *      · corte ≥16 → sospecha de diabetes oculta (no diagnosticada)
 *    Fuentes: DEMOJUAN baseline (PMC5943102); validación Uninorte (manglar.uninorte.edu.co).
 * 3. La Ruta de Promoción y Mantenimiento de la Salud (Res. 3280/2018) contempla la
 *    valoración de riesgo cardiometabólico con este tipo de instrumentos — un hallazgo de
 *    la investigación sep-2026 indica que nombra el "Finnish Risk Score" literalmente;
 *    🔴 VERIFICAR contra el anexo técnico oficial antes de afirmarlo en material impreso.
 * 4. Prediabetes en Colombia no tiene cifra nacional confiable (ENSIN 2010 con método que
 *    subestima): aplicar un score validado a escala es diferenciador real, no commodity.
 *
 * ════════════════════════════════════════════════════════════════════════════════
 * 🔴 CORTES DE CINTURA: CADA SCORE USA LOS SUYOS — NUNCA SE MEZCLAN
 *
 * Coexisten tres juegos de cortes de cintura en este producto y NO son contradictorios,
 * porque optimizan cosas distintas:
 *   · PURE Colombia (♂89/♀86) — `lib/engine/waist.ts`: predice EVENTOS duros en
 *     colombianos. Es la bandera de riesgo abdominal propia del producto.
 *   · FINDRISC original (♂94–102 / ♀80–88) — ESTE archivo: son los cortes con los que el
 *     score fue derivado y VALIDADO. Cambiárselos rompería la validación.
 *   · LA-FINDRISC (♂94/♀90, GLESMO/ALAD) — variante latinoamericana que discriminó mejor
 *     (AUROC 71,5% vs 69,2%, corte ≥11; Vences et al., PLoS ONE 2024). NO se codifica
 *     todavía: el puntaje exacto del ítem cintura está en la S1 Table del paper y no se
 *     confirmó — no se implementa un score con un número adivinado.
 *
 * ════════════════════════════════════════════════════════════════════════════════
 * LO QUE ESTE SCORE NO ES
 *
 * NO es un diagnóstico. Es un instrumento de TAMIZAJE validado cuyo resultado es una
 * recomendación de confirmación (glucemia/HbA1c por la ruta médica de su EPS) y educación.
 * El sistema detecta → frena → deriva. La IA no diagnostica: eso está en los no
 * negociables y en el intended-use del producto (ver 10_B2B/tesis_pagadores_v2.md).
 */

import type { Answers } from "../questionnaires/types";
import type { Sex } from "./nutrition";

export type FamilyDiabetes = "none" | "second_degree" | "first_degree";

export type FindriscInput = {
  age: number;
  sex: Sex;
  /** kg/m² */
  bmi: number;
  waist_cm: number;
  /** ¿Al menos 30 min de actividad física al día (trabajo y/o tiempo libre)? */
  activity_30min: boolean;
  /** ¿Verduras o frutas todos los días? */
  fruit_veg_daily: boolean;
  /** ¿Toma medicamentos para la tensión arterial? */
  antihypertensive_meds: boolean;
  /** ¿Alguna vez le han encontrado glucosa alta (chequeo, enfermedad, embarazo)? */
  hyperglycemia_history: boolean;
  family_diabetes: FamilyDiabetes;
};

export type FindriscBand = "bajo" | "ligeramente_elevado" | "moderado" | "alto" | "muy_alto";

export type FindriscResult = {
  /** 0–26 */
  score: number;
  /** Desglose por ítem — auditable de un vistazo, como todo en este motor. */
  points: {
    age: number; bmi: number; waist: number; activity: number;
    fruit_veg: number; antihypertensives: number; hyperglycemia: number; family: number;
  };
  band: FindriscBand;
  /** Riesgo publicado de desarrollar DM2 a 10 años para la banda (Lindström 2003). */
  risk_10y: string;
  /** ≥12 (validación Barranquilla): recomendar confirmación glucémica por ruta médica. */
  needs_confirmation: boolean;
  /** ≥16 (validación local): sospecha de diabetes no diagnosticada → ruta médica prioritaria. */
  hidden_diabetes_alert: boolean;
  /** Texto para la persona (sin diagnóstico, sin susto, con siguiente paso concreto). */
  message: string;
};

/**
 * 🔴 Cortes de acción — VALIDACIÓN BARRANQUILLA, pendientes de ratificación médica.
 * Otros análisis colombianos hallaron óptimos en 13, 14 o 16 según el desenlace
 * (disglucemia vs diabetes oculta). Se implementa el doble umbral y el médico ratifica
 * o ajusta al firmar `findrisc_score`. El score crudo SIEMPRE se registra completo,
 * para poder recalibrar después sin perder historia.
 */
export const FINDRISC_CORTE_CONFIRMACION = 12;
export const FINDRISC_CORTE_DIABETES_OCULTA = 16;

/** Rango plausible de entrada (mismo criterio que waist.ts: lo imposible se rechaza). */
const AGE_MIN = 18, AGE_MAX = 100;
const BMI_MIN = 12, BMI_MAX = 70;
const WAIST_MIN = 50, WAIST_MAX = 200;

function pointsAge(age: number): number {
  if (age < 45) return 0;
  if (age <= 54) return 2;
  if (age <= 64) return 3;
  return 4;
}

function pointsBmi(bmi: number): number {
  if (bmi < 25) return 0;
  if (bmi <= 30) return 1;
  return 3;
}

/**
 * Cintura con los cortes ORIGINALES del instrumento (ver el bloque de arriba: cada score
 * usa sus cortes). Sexo no declarado → bandas femeninas: puntúan más alto a menor
 * circunferencia, y en un tamizaje lo desconocido nunca relaja el filtro.
 */
function pointsWaist(waist_cm: number, sex: Sex): number {
  if (sex === "m") {
    if (waist_cm < 94) return 0;
    if (waist_cm <= 102) return 3;
    return 4;
  }
  if (waist_cm < 80) return 0;
  if (waist_cm <= 88) return 3;
  return 4;
}

function pointsFamily(f: FamilyDiabetes): number {
  if (f === "first_degree") return 5;
  if (f === "second_degree") return 3;
  return 0;
}

function bandFor(score: number): FindriscBand {
  if (score < 7) return "bajo";
  if (score <= 11) return "ligeramente_elevado";
  if (score <= 14) return "moderado";
  if (score <= 20) return "alto";
  return "muy_alto";
}

/** Riesgo a 10 años por banda, tal como lo publica el instrumento (Lindström 2003). */
const RISK_10Y: Record<FindriscBand, string> = {
  bajo: "≈1 de cada 100 desarrolla diabetes en 10 años",
  ligeramente_elevado: "≈1 de cada 25",
  moderado: "≈1 de cada 6",
  alto: "≈1 de cada 3",
  muy_alto: "≈1 de cada 2",
};

export function computeFindrisc(input: FindriscInput): FindriscResult | null {
  // Datos imposibles → no hay score. Un número calculado sobre basura se cree igual.
  if (!Number.isFinite(input.age) || input.age < AGE_MIN || input.age > AGE_MAX) return null;
  if (!Number.isFinite(input.bmi) || input.bmi < BMI_MIN || input.bmi > BMI_MAX) return null;
  if (!Number.isFinite(input.waist_cm) || input.waist_cm < WAIST_MIN || input.waist_cm > WAIST_MAX) return null;

  const points = {
    age: pointsAge(input.age),
    bmi: pointsBmi(input.bmi),
    waist: pointsWaist(input.waist_cm, input.sex),
    activity: input.activity_30min ? 0 : 2,
    fruit_veg: input.fruit_veg_daily ? 0 : 1,
    antihypertensives: input.antihypertensive_meds ? 2 : 0,
    hyperglycemia: input.hyperglycemia_history ? 5 : 0,
    family: pointsFamily(input.family_diabetes),
  };
  const score =
    points.age + points.bmi + points.waist + points.activity +
    points.fruit_veg + points.antihypertensives + points.hyperglycemia + points.family;

  const band = bandFor(score);
  const needs_confirmation = score >= FINDRISC_CORTE_CONFIRMACION;
  const hidden_diabetes_alert = score >= FINDRISC_CORTE_DIABETES_OCULTA;

  const message = hidden_diabetes_alert
    ? `Tu puntaje FINDRISC es ${score}/26. No es un diagnóstico: es una señal fuerte de que ` +
      "debes pedirle a tu EPS un examen de glucosa cuanto antes — tienes derecho a ese examen " +
      "por la ruta de promoción y mantenimiento. Una persona de nuestro equipo te acompaña en el paso."
    : needs_confirmation
    ? `Tu puntaje FINDRISC es ${score}/26. No es un diagnóstico: significa que vale la pena ` +
      "confirmar con un examen de glucosa por tu EPS. Detectarlo temprano cambia todo — y el " +
      "examen es parte de tus derechos en la ruta preventiva."
    : `Tu puntaje FINDRISC es ${score}/26 (${RISK_10Y[band]}). Los hábitos que trabajas aquí ` +
      "— comida real, fuerza, cintura — son exactamente lo que mantiene ese riesgo abajo.";

  return { score, points, band, risk_10y: RISK_10Y[band], needs_confirmation, hidden_diabetes_alert, message };
}

// ════════════════════════════════════════════════════════════════════════════════
// MAPEO DESDE EL INTAKE — qué pregunta alimenta qué ítem, y qué falta
// ════════════════════════════════════════════════════════════════════════════════

export type FindriscFromAnswers =
  | { complete: true; input: FindriscInput; result: FindriscResult }
  | { complete: false; missing: string[] };

function num(v: unknown): number | null {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Construye la entrada FINDRISC desde las respuestas del intake (módulos v3).
 *
 * Ítems y su fuente:
 *   edad → `age` · IMC → `weight_kg`/`height_cm` · cintura → `waist_cm` (🔴 hoy NO se
 *   pregunta en ningún plan — decisión de producto pendiente, tracker M8) ·
 *   actividad → `activity_30min` · fruta/verdura → `fruit_veg_daily` ·
 *   antihipertensivos → `meds_other` incluye "antihypertensive" ·
 *   glucosa alta previa → `hyperglycemia_history` · familiar → `family_diabetes`.
 *
 * Si falta cualquier ítem, NO se calcula un score parcial: un FINDRISC incompleto no es
 * un FINDRISC. Se reporta qué falta, para que la superficie que lo use (cuando el
 * artefacto esté firmado) pida exactamente eso.
 */
export function findriscFromAnswers(answers: Answers): FindriscFromAnswers {
  const missing: string[] = [];

  const age = num(answers["age"]);
  if (age === null) missing.push("age");

  const weight = num(answers["weight_kg"]);
  const height = num(answers["height_cm"]);
  if (weight === null) missing.push("weight_kg");
  if (height === null) missing.push("height_cm");

  const waist = num(answers["waist_cm"]);
  if (waist === null) missing.push("waist_cm");

  const rawSex = String(answers["sex"] ?? "");
  const sex: Sex = rawSex === "m" || rawSex === "f" ? (rawSex as Sex) : "na";

  const activityRaw = String(answers["activity_30min"] ?? "");
  if (activityRaw !== "yes" && activityRaw !== "no") missing.push("activity_30min");

  const fruitRaw = String(answers["fruit_veg_daily"] ?? "");
  if (fruitRaw !== "yes" && fruitRaw !== "no") missing.push("fruit_veg_daily");

  const hyperRaw = String(answers["hyperglycemia_history"] ?? "");
  if (hyperRaw !== "yes" && hyperRaw !== "no") missing.push("hyperglycemia_history");

  const famRaw = String(answers["family_diabetes"] ?? "");
  const famMap: Record<string, FamilyDiabetes> = {
    none: "none", second: "second_degree", first: "first_degree",
  };
  if (!(famRaw in famMap)) missing.push("family_diabetes");

  // meds_other siempre existe en el intake v2+ (required). Si no está, falta el módulo.
  const meds = answers["meds_other"];
  if (!Array.isArray(meds)) missing.push("meds_other");

  if (missing.length > 0) return { complete: false, missing };

  const input: FindriscInput = {
    age: age!,
    sex,
    bmi: weight! / Math.pow(height! / 100, 2),
    waist_cm: waist!,
    activity_30min: activityRaw === "yes",
    fruit_veg_daily: fruitRaw === "yes",
    antihypertensive_meds: (meds as unknown[]).map(String).includes("antihypertensive"),
    hyperglycemia_history: hyperRaw === "yes",
    family_diabetes: famMap[famRaw],
  };

  const result = computeFindrisc(input);
  if (!result) return { complete: false, missing: ["datos_fuera_de_rango"] };
  return { complete: true, input, result };
}
