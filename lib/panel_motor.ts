/**
 * PANEL DEL MOTOR para la app del médico (P01 §4, columna "Ayuda del motor").
 *
 * Calcula y PROPONE; no decide. Cada número va con su estado de firma: si el artefacto del
 * motor no está firmado por el director médico, el panel lo dice. Nunca sugiere fármacos ni
 * dosis (la regla del motor se mantiene).
 */
import { computeTargets, type ActivityKey, type GoalKey, type NutritionTargets, type Sex } from "./motor/engine/nutrition";
import { parseGlp1, planForGlp1, type Glp1Plan } from "./motor/engine/glp1";
import { assessWaist, type WaistAssessment } from "./motor/engine/waist";
import { bmiOf } from "./motor/engine/protein";
import { isApproved, type ClinicalArtifact } from "./motor/clinical_approval";
import type { Answers } from "./motor/questionnaires/types";

const ACT: Record<string, ActivityKey> = { lt5k: "sedentary", "5-8k": "light", "8-12k": "moderate", "12k+": "high" };
const DIAS: Record<string, number> = { "2": 2, "3": 3, "4": 4, "5+": 5 };

export type PanelMotor = {
  entrada: { peso: number | null; talla: number | null; cintura: number | null; fuente: string };
  imc: number | null;
  cintura: WaistAssessment;
  metas: NutritionTargets | null;
  glp1: Glp1Plan;
  firmas: Record<ClinicalArtifact, boolean>;
  avisos: string[];
};

function n(v: unknown): number | null {
  const x = Number(v);
  return Number.isFinite(x) && x > 0 ? x : null;
}

/**
 * @param intake respuestas unidas de la preconsulta
 * @param medidas medidas tomadas por el médico en la nota (mandan sobre el intake)
 */
export function panelMotor(intake: Answers, medidas: { peso_kg?: unknown; talla_cm?: unknown; cintura_cm?: unknown } = {}): PanelMotor {
  const avisos: string[] = [];
  const sex = (["m", "f"].includes(String(intake.sex)) ? String(intake.sex) : "na") as Sex;
  const peso = n(medidas.peso_kg) ?? n(intake.weight_kg);
  const talla = n(medidas.talla_cm) ?? n(intake.height_cm);
  const cintura = n(medidas.cintura_cm) ?? n(intake.waist_cm);
  const fuente = n(medidas.peso_kg) ? "medidas de la consulta" : "preconsulta (autorreporte)";
  const edad = n(intake.age);
  const goal = (String(intake.goal || "health")) as GoalKey;
  const glp1 = planForGlp1(parseGlp1(String(intake.glp1_history ?? "")), goal, sex);

  let metas: NutritionTargets | null = null;
  if (peso && talla && edad) {
    metas = computeTargets({
      sex, age: edad, height_cm: talla, weight_kg: peso, goal,
      activity: ACT[String(intake.steps)] ?? "light",
      training_days: DIAS[String(intake.days_per_week)] ?? 3,
      experience: String(intake.experience ?? ""),
      conditions: Array.isArray(intake.conditions) ? intake.conditions.map(String) : [],
      glp1_active: glp1.active,
      hypoglycemia_history: String(intake.hypoglycemia) === "occasional",
    });
  } else {
    avisos.push("Faltan edad, peso o talla: el motor no calcula metas (lo desconocido no se inventa).");
  }

  const firmas = {
    intake_modules: isApproved("intake_modules"), red_flag_tiers: isApproved("red_flag_tiers"), plan_templates: isApproved("plan_templates"),
    nutrition_engine: isApproved("nutrition_engine"), escalation_protocol: isApproved("escalation_protocol"), protein_basis: isApproved("protein_basis"),
    waist_thresholds: isApproved("waist_thresholds"), weight_trend: isApproved("weight_trend"), glp1_track: isApproved("glp1_track"), findrisc_score: isApproved("findrisc_score"),
  } satisfies Record<ClinicalArtifact, boolean>;
  if (!firmas.nutrition_engine) avisos.push("Motor nutricional sin firma del director médico: metas en BORRADOR.");
  if (!firmas.protein_basis) avisos.push("Base de proteína (peso ajustado) sin firma: borrador.");
  if (glp1.active && !firmas.glp1_track) avisos.push("Track GLP-1 sin firma: el motor apaga el déficit, pero el artefacto está en borrador.");

  return {
    entrada: { peso, talla, cintura, fuente },
    imc: peso && talla ? Math.round(bmiOf(peso, talla) * 10) / 10 : null,
    cintura: assessWaist(cintura, sex),
    metas,
    glp1,
    firmas,
    avisos,
  };
}
