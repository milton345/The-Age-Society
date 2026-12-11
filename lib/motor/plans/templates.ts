/**
 * PLANTILLAS PARAMETRIZADAS — objetivo × nivel de equipamiento.
 * BORRADOR TÉCNICO pendiente de aprobación médica (clinicalApproval).
 *
 * El médico/nutricionista aprueba estas plantillas UNA vez; luego el generador
 * (lib/plans/generator.ts) las reutiliza para pre-armar cada plan. La plantilla
 * NO fija comidas ni cargas: define énfasis, split de entrenamiento sugerido,
 * hábitos foco y el tono. El motor determinista pone los números; el humano revisa.
 *
 * Cobertura: 5 objetivos (fat_loss, recomp, muscle, energy, health) × 2 niveles
 * de equipamiento (equipped = gym/mancuernas/barra; bodyweight = peso corporal/bandas)
 * = 10 combinaciones. Las 8 principales del beta están marcadas priority: true.
 */

import type { GoalKey } from "../engine/nutrition";
import type { EquipmentLevel, Pattern } from "./library";

export type SplitDay = { focus: string; patterns: Pattern[] };

export type PlanTemplate = {
  id: string;                       // ej. "fat_loss_equipped"
  goal: GoalKey;
  equipment: EquipmentLevel;
  label: string;
  clinicalApproval: "pending_medical_review" | "approved";
  priority: boolean;                // parte de las 8 plantillas foco del beta
  /** Énfasis nutricional que se muestra en el encabezado del plan. */
  nutritionEmphasis: string;
  /** Splits sugeridos por número de días (2/3/4/5+). El generador elige por days_per_week. */
  splitByDays: Record<"2" | "3" | "4" | "5", SplitDay[]>;
  /** Hábitos foco de la semana (1–3). Educativos, no prescriptivos. */
  habits: string[];
  /** Nota de tono para la redacción del plan. */
  toneNote: string;
};

// ---- Splits reutilizables (protocolo_entrenamiento.md §1) ----
const FULLBODY_2: SplitDay[] = [
  { focus: "Cuerpo completo A", patterns: ["rodilla_dominante", "empuje", "traccion", "core"] },
  { focus: "Cuerpo completo B", patterns: ["cadera_dominante", "empuje", "traccion", "core"] },
];
const FULLBODY_3: SplitDay[] = [
  { focus: "Cuerpo completo A", patterns: ["rodilla_dominante", "empuje", "traccion", "core"] },
  { focus: "Cuerpo completo B", patterns: ["cadera_dominante", "traccion", "empuje", "core"] },
  { focus: "Cuerpo completo C", patterns: ["rodilla_dominante", "empuje", "traccion", "cardio"] },
];
const TORSO_PIERNA_4: SplitDay[] = [
  { focus: "Torso (empuje/tracción)", patterns: ["empuje", "traccion", "empuje", "traccion"] },
  { focus: "Pierna", patterns: ["rodilla_dominante", "cadera_dominante", "core"] },
  { focus: "Torso (empuje/tracción)", patterns: ["traccion", "empuje", "traccion", "empuje"] },
  { focus: "Pierna", patterns: ["cadera_dominante", "rodilla_dominante", "core"] },
];
const PPL_5: SplitDay[] = [
  { focus: "Empuje", patterns: ["empuje", "empuje", "core"] },
  { focus: "Tracción", patterns: ["traccion", "traccion", "core"] },
  { focus: "Pierna", patterns: ["rodilla_dominante", "cadera_dominante", "core"] },
  { focus: "Torso completo", patterns: ["empuje", "traccion", "core"] },
  { focus: "Full body + cardio", patterns: ["rodilla_dominante", "empuje", "traccion", "cardio"] },
];

const DEFAULT_SPLITS: PlanTemplate["splitByDays"] = {
  "2": FULLBODY_2, "3": FULLBODY_3, "4": TORSO_PIERNA_4, "5": PPL_5,
};

// Objetivos con énfasis nutricional (protocolo_nutricion.md).
const GOAL_META: Record<GoalKey, { label: string; nutrition: string; habits: string[]; tone: string }> = {
  fat_loss: {
    label: "Reducción de grasa",
    nutrition: "Déficit moderado con proteína alta para proteger músculo. Volumen de vegetales y saciedad.",
    habits: ["Proteína en cada comida", "10.000 pasos diarios", "Registrar peso 2–3 veces/semana en ayunas"],
    tone: "Directo y motivador; la constancia mueve el número, no la perfección.",
  },
  recomp: {
    label: "Recomposición corporal",
    nutrition: "Cerca de mantenimiento con proteína alta. Carbohidratos alrededor del entrenamiento.",
    habits: ["Proteína 1.8–2.2 g/kg", "Fuerza progresiva 3–4 días", "Dormir 7–8 horas"],
    tone: "Paciente y técnico; el cambio de composición toma semanas, no días.",
  },
  muscle: {
    label: "Ganancia muscular",
    nutrition: "Superávit ligero. Proteína alta y carbohidratos suficientes para rendir y recuperar.",
    habits: ["Comer suficiente aunque no haya hambre", "Sobrecarga progresiva", "Dormir 7–9 horas"],
    tone: "Enfocado en rendimiento y progresión de cargas.",
  },
  energy: {
    label: "Energía y hábitos",
    nutrition: "Cerca de mantenimiento; comidas estables para energía sostenida. Sin restricciones agresivas.",
    habits: ["Desayuno con proteína", "Caminar después de comer", "Hidratación y sueño constante"],
    tone: "Amable y sostenible; construir hábitos que duren.",
  },
  health: {
    label: "Salud metabólica",
    nutrition: "Déficit ligero, fibra alta, priorizar comida real. Reducir ultraprocesados y azúcar líquido.",
    habits: ["Fibra en cada comida", "Movimiento diario", "Reducir bebidas azucaradas"],
    tone: "Educativo y preventivo; foco en hábitos metabólicos.",
  },
};

const EQUIP_META: Record<EquipmentLevel, { label: string; note: string }> = {
  equipped: { label: "gimnasio / mancuernas", note: "Con cargas: prioriza técnica y sobrecarga progresiva." },
  bodyweight: { label: "peso corporal / bandas", note: "Sin cargas: progresa con repeticiones, tempo y variantes." },
};

/** Genera la matriz completa 5 × 2. Las 8 primeras (fat_loss, recomp, muscle, health) son priority. */
function buildTemplates(): Record<string, PlanTemplate> {
  const goals: GoalKey[] = ["fat_loss", "recomp", "muscle", "energy", "health"];
  const equips: EquipmentLevel[] = ["equipped", "bodyweight"];
  const priorityGoals = new Set<GoalKey>(["fat_loss", "recomp", "muscle", "health"]); // 4 × 2 = 8
  const out: Record<string, PlanTemplate> = {};
  for (const goal of goals) {
    for (const equipment of equips) {
      const id = `${goal}_${equipment}`;
      const g = GOAL_META[goal];
      const e = EQUIP_META[equipment];
      out[id] = {
        id, goal, equipment,
        label: `${g.label} — ${e.label}`,
        clinicalApproval: "pending_medical_review",
        priority: priorityGoals.has(goal),
        nutritionEmphasis: g.nutrition,
        splitByDays: DEFAULT_SPLITS,
        habits: g.habits,
        toneNote: `${g.tone} ${e.note}`,
      };
    }
  }
  return out;
}

export const PLAN_TEMPLATES: Record<string, PlanTemplate> = buildTemplates();

/** Resuelve la plantilla por objetivo y nivel de equipamiento (siempre devuelve una). */
export function resolveTemplate(goal: GoalKey, equipment: EquipmentLevel): PlanTemplate {
  return PLAN_TEMPLATES[`${goal}_${equipment}`] ?? PLAN_TEMPLATES["health_bodyweight"];
}

/** Las 8 plantillas foco del beta (objetivos priority × 2 equipamientos). */
export const PRIORITY_TEMPLATES: PlanTemplate[] = Object.values(PLAN_TEMPLATES).filter((t) => t.priority);
