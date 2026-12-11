/**
 * GENERADOR DE BORRADOR DE PLAN — la palanca #1.
 * BORRADOR TÉCNICO pendiente de aprobación médica.
 *
 * Toma las respuestas del intake (módulos profile/nutrition/training/clinical),
 * calcula objetivos con el motor nutricional determinista (computeTargets), elige
 * la plantilla (objetivo × equipamiento) y PRE-ARMA un plan completo: comidas con
 * 3 opciones equivalentes por comida y una rutina por días disponibles.
 *
 * NADA aquí es un acto médico ni se publica solo: el admin recibe un `content_md`
 * editable y un `plan_data` estructurado; revisa, ajusta y publica manualmente.
 *
 * GUARDRAILS (protocolo_nutricion.md §6 / protocolo_entrenamiento.md §8):
 * - Red flags clínicas duras (diabetes, cardiopatía, renal/hepática, TCA, embarazo,
 *   dolor de pecho al esfuerzo) → NO se autogenera plan: caso a revisión médica.
 * - Dolor que limita o lesión relevante → se omite el entrenamiento (nutrición sí),
 *   con nota de revisión humana.
 * - Fuera de rango del motor (edad, IMC) → se genera pero marcado needs_review.
 */

import { computeTargets, KCAL_FLOOR, type EngineInput, type GoalKey, type ActivityKey, type Sex } from "../engine/nutrition";
import type { NutritionTargets } from "../engine/nutrition";
import {
  MEALS_BY_SLOT, EXERCISE_LIBRARY,
  type MealItem, type Exercise, type EquipmentLevel, type Pattern, type SlotType,
  type Allergen, type ProteinType, type Budget, type Diet, type Tool,
} from "./library";
import { resolveTemplate, type PlanTemplate, type SplitDay } from "./templates";
import { splitFlags, describeFlag, type PersistedFlag } from "./red_flags";
import { parseGlp1, planForGlp1, type Glp1Plan } from "../engine/glp1";
import { scoffPositive, scoffScore } from "../questionnaires/scoff";
import type { Adjustment } from "./adjust";
import { REJECTED_SCORE, emptyPreferenceModel, type PreferenceModel } from "./preferences";
import { BRAND } from "../brand";
import type { Answers } from "../questionnaires/types";
import type { WeeklyPlan, MealSlot, MealOption, TrainingDay, Ingredient } from "./types";

// ---------- helpers de lectura de respuestas ----------
const str = (a: Answers, k: string): string => {
  const v = a[k];
  if (Array.isArray(v)) return v.join(", ");
  return v === undefined || v === null ? "" : String(v);
};
const num = (a: Answers, k: string): number => Number(a[k] ?? NaN);
const arr = (a: Answers, k: string): string[] => {
  const v = a[k];
  if (Array.isArray(v)) return v.map(String);
  return v === undefined || v === null || v === "" ? [] : [String(v)];
};

// ---------- mapeos intake → motor ----------
const ACTIVITY_BY_STEPS: Record<string, ActivityKey> = {
  lt5k: "sedentary", "5-8k": "light", "8-12k": "moderate", "12k+": "high",
};
const DAYS_NUM: Record<string, number> = { "2": 2, "3": 3, "4": 4, "5+": 5 };
const ALLERGY_MAP: Record<string, Allergen> = {
  lactose: "lactose", gluten: "gluten", nuts: "nuts", seafood: "seafood", eggs: "eggs",
};

/** Nivel de equipamiento a partir del intake de entrenamiento. */
function equipmentLevel(equipment: string[]): EquipmentLevel {
  const equipped = ["full_gym", "dumbbells", "bar"];
  return equipment.some((e) => equipped.includes(e)) ? "equipped" : "bodyweight";
}

/** Dieta más restrictiva declarada por el usuario. */
function userDiet(restrictions: string[]): Diet {
  if (restrictions.includes("vegan")) return "vegan";
  if (restrictions.includes("vegetarian")) return "vegetarian";
  return "omnivore";
}

/** ¿La dieta del plato satisface la del usuario? (vegan ⊂ vegetarian ⊂ omnivore) */
function dietOk(mealDiet: Diet, user: Diet): boolean {
  if (user === "omnivore") return true;
  if (user === "vegetarian") return mealDiet === "vegetarian" || mealDiet === "vegan";
  return mealDiet === "vegan";
}

// ---------- distribución de comidas ----------
const SLOT_PLAN: Record<number, SlotType[]> = {
  2: ["almuerzo", "cena"],
  3: ["desayuno", "almuerzo", "cena"],
  4: ["desayuno", "almuerzo", "snack", "cena"],
  5: ["desayuno", "snack", "almuerzo", "snack", "cena"],
};
const SLOT_RATIO: Record<SlotType, number> = {
  desayuno: 1, almuerzo: 1.4, cena: 1.2, snack: 0.5,
};

export type DraftResult = {
  blocked: boolean;                 // red flag clínica dura → no autogenerado
  needs_review: boolean;
  review_reasons: string[];
  template_id: string;
  targets: NutritionTargets;
  plan: WeeklyPlan | null;          // null si blocked
  content_md: string;
  suggested_title: string;
};

/** Detecta banderas clínicas duras que impiden autogenerar (ruta médica). */
function hardClinicalReasons(a: Answers): string[] {
  const reasons: string[] = [];
  const conditions = arr(a, "conditions");
  const map: Record<string, string> = {
    t2d: "Diabetes tipo 2 declarada", t1d: "Diabetes tipo 1 declarada",
    cardio: "Enfermedad cardiaca o hipertensión no controlada",
    kidney_liver: "Enfermedad renal o hepática", ed_history: "Antecedente de trastorno de conducta alimentaria",
  };
  for (const c of conditions) if (map[c]) reasons.push(map[c]);
  if (str(a, "pregnant") === "yes") reasons.push("Embarazo / lactancia / búsqueda de embarazo");
  if (str(a, "chest_pain") === "yes") reasons.push("Dolor de pecho o disnea al esfuerzo");
  if (["weekly", "daily"].includes(str(a, "binge"))) reasons.push("Episodios de atracón frecuentes");

  // ─── v2 del intake: lo que antes no se preguntaba ───────────────────────────────────
  if (scoffPositive(a)) {
    reasons.push(
      `Cribado SCOFF positivo (${scoffScore(a)}/5): posible trastorno de la conducta alimentaria. ` +
      "NO es un diagnóstico y NO excluye del programa — exige que un profesional lea el caso antes de cualquier plan."
    );
  }
  const hypo = str(a, "hypoglycemia");
  if (hypo === "frequent" || hypo === "diagnosed") {
    reasons.push("Hipoglucemia frecuente o confirmada por un médico: un déficit calórico no es seguro sin criterio clínico");
  }
  const surgery = str(a, "bariatric_surgery");
  if (surgery === "bariatric" || surgery === "abdominal") {
    const when = str(a, "surgery_when");
    reasons.push(
      `Cirugía ${surgery === "bariatric" ? "bariátrica" : "abdominal mayor"} declarada` +
      (when ? ` (${when === "lt6m" ? "hace menos de 6 meses" : when === "6-12m" ? "hace 6–12 meses" : "hace más de 12 meses"})` : "") +
      ": requerimientos nutricionales propios, fuera del motor"
    );
  }
  const highRisk = arr(a, "meds_high_risk").filter((m) => m !== "none");
  if (highRisk.length) {
    const label: Record<string, string> = {
      insulin: "insulina", sulfonylurea: "sulfonilurea", glp1: "inyectable GLP-1",
      steroids: "corticoide sistémico", diuretic: "diurético",
    };
    reasons.push(
      `Medicación de alto riesgo declarada (${highRisk.map((m) => label[m] ?? m).join(", ")}): ` +
      "bajo un cambio de alimentación la dosis puede quedar mal, y ajustar una dosis es un acto médico"
    );
  }
  return reasons;
}

/** ¿Se omite el entrenamiento por lesión/dolor? Devuelve razón o null. */
function trainingBlockReason(a: Answers): string | null {
  if (str(a, "current_pain") === "limiting") return "Dolor que limita el movimiento (reportado en el intake)";
  const inj = str(a, "injuries").trim().toLowerCase();
  if (inj && !["ninguna", "ninguno", "no", "n/a", "na"].includes(inj)) {
    return `Lesión o limitación declarada: “${str(a, "injuries").trim()}”`;
  }
  return null;
}

// ---------- selección y escalado de comidas ----------
function trainingDayNames(sessions: number): string[] {
  const REPARTOS: Record<number, string[]> = {
    1: ["Miércoles"],
    2: ["Lunes", "Jueves"],
    3: ["Lunes", "Miércoles", "Viernes"],
    4: ["Lunes", "Martes", "Jueves", "Viernes"],
    5: ["Lunes", "Martes", "Miércoles", "Viernes", "Sábado"],
    6: ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"],
  };
  return REPARTOS[sessions] ?? ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
}

/** Normaliza para comparar: minúsculas y SIN TILDES ("Brócoli" ≡ "brocoli"). */
function norm(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

const NEUTRAL_DISLIKE_TOKENS = new Set(["ninguno", "ninguna", "nada", "no", "n/a", "na"]);

/** Categorías que la gente escribe → tipos de proteína que hay que excluir. */
const DISLIKE_CATEGORIES: Record<string, ProteinType[]> = {
  pescado: ["fish"], pescados: ["fish"], mariscos: ["fish"], marisco: ["fish"], atun: ["fish"],
  pollo: ["chicken"], ave: ["chicken"],
  carne: ["beef", "pork"], res: ["beef"], cerdo: ["pork"], puerco: ["pork"],
  huevo: ["eggs"], huevos: ["eggs"],
  lacteos: ["dairy"], lacteo: ["dairy"], leche: ["dairy"], queso: ["dairy"],
  legumbres: ["legumes"], frijol: ["legumes"], frijoles: ["legumes"],
  lenteja: ["legumes"], lentejas: ["legumes"],
};

function roundQuantity(quantity: number, unit: Ingredient["unit"]): number {
  if (unit === "g" || unit === "ml") return Math.round(quantity);
  if (unit === "unidad") {
    if (quantity >= 2) return Math.max(1, Math.round(quantity));
    return Math.max(0.5, Math.round(quantity * 2) / 2);
  }
  return Math.round(quantity * 4) / 4;
}

function pickMealsForSlot(
  slotType: SlotType, slotKcal: number, a: Answers,
  diet: Diet, allergies: Set<Allergen>, dislikedTokens: string[],
  proteinPrefs: Set<ProteinType>, budget: Budget, tools: Set<Tool>, craving: string,
  prefs: PreferenceModel, maxOptions: number,
  reviewReasons: string[],
): MealOption[] {
  const pool = MEALS_BY_SLOT[slotType];
  const budgetRank: Record<Budget, number> = { low: 1, medium: 2, high: 3 };
  const userBudgetRank = budgetRank[budget];

  const toolsOk = (m: MealItem) => m.tools.every((t) => t === "none" || tools.has(t));
  const notDisliked = (m: MealItem) => {
    const hay = norm(m.name + " " + m.ingredients.map((i) => i.name).join(" "));
    for (const raw of dislikedTokens) {
      const tok = norm(raw);
      if (tok.length < 3) continue;
      if (NEUTRAL_DISLIKE_TOKENS.has(tok)) continue;
      if (hay.includes(tok)) return false;
      const cats = DISLIKE_CATEGORIES[tok];
      if (cats && m.proteins.some((p) => cats.includes(p))) return false;
    }
    return true;
  };
  const allergyOk = (m: MealItem) => !m.allergens.some((al) => allergies.has(al));

  // Filtro duro → relajaciones progresivas si queda vacío.
  const hard = pool.filter((m) => dietOk(m.diet, diet) && allergyOk(m) && notDisliked(m));
  let candidates = hard.filter((m) => toolsOk(m) && budgetRank[m.budget] <= userBudgetRank);
  if (candidates.length === 0) candidates = hard.filter((m) => toolsOk(m));
  if (candidates.length === 0) candidates = hard;
  if (candidates.length === 0) {
    /**
     * 🔴 ÚLTIMO FALLBACK — YA NO ES SILENCIOSO. Aquí se relajan la DIETA declarada y los
     * rechazos (los alérgenos jamás): un vegano con alergias y rechazos podía recibir
     * carne sin que nadie —ni él, ni el humano que publica— se enterara. En un contrato
     * institucional, violar una restricción alimentaria (ética o religiosa) es una queja
     * formal, no churn silencioso. El plan se genera igual (nunca se deja a alguien sin
     * comida), pero queda BLOQUEADO para publicación sin sustitución manual.
     */
    candidates = pool.filter((m) => allergyOk(m)); // seguridad: alérgenos nunca se relajan
    reviewReasons.push(
      `🔴 Catálogo insuficiente para el slot "${slotType}" con la dieta y restricciones declaradas: ` +
      "las opciones ofrecidas VIOLAN la dieta o los rechazos del usuario. NO PUBLICAR sin " +
      "sustituir esas comidas a mano."
    );
  }

  // Un 👎 saca la receta del pool igual que un alimento rechazado: la persona la probó
  // y la rechazó. Es la señal más fuerte que existe y se respeta sin discusión.
  const notRejected = candidates.filter((m) => !prefs.isRejected(m.id));
  const pool2 = notRejected.length > 0 ? notRejected : candidates; // nunca dejarlo sin comida

  const scored = pool2
    .map((m) => {
      let score = -Math.abs(m.kcal - slotKcal) / 100;
      for (const p of m.proteins) if (proteinPrefs.has(p)) score += 2;
      if (craving && m.craving === craving) score += 1;
      // Historial real: lo que cocinó, lo que le gustó, lo que ignoró.
      const pref = prefs.score(m.id);
      if (pref > REJECTED_SCORE / 2) score += pref;
      return { m, score };
    })
    .sort((x, y) => y.score - x.score);

  const chosen: MealItem[] = scored.slice(0, maxOptions).map((s) => s.m);

  // CUPO DE EXPLORACIÓN — el antídoto contra la burbuja culinaria.
  //
  // Un modelo que solo explota lo que le gusta produce, en cuatro semanas, a alguien
  // comiendo los mismos cinco platos: se aburre y deja de necesitarnos. La personalización
  // perfecta es indistinguible del estancamiento.
  //
  // Por eso, si ya hay historial y ninguna de las elegidas es nueva, se fuerza UNA que
  // nunca se le haya ofrecido, sacrificando la peor puntuada. Solo cuando hay catálogo
  // suficiente: con 5 recetas por comida no hay nada que explorar (ver el diseño del cookbook).
  if (prefs.hasSignal && chosen.length >= 2 && !chosen.some((m) => prefs.isNew(m.id))) {
    const nueva = scored.find((s) => prefs.isNew(s.m.id) && !chosen.includes(s.m));
    if (nueva) chosen[chosen.length - 1] = nueva.m;
  }

  return chosen.map((m) => scaleMeal(m, slotKcal));
}

/** Escala una comida a un objetivo calórico (factor 0.6–1.6). */
function scaleMeal(m: MealItem, slotKcal: number): MealOption {
  const factor = Math.min(1.6, Math.max(0.6, slotKcal / m.kcal));
  const r1 = (n: number) => Math.round(n);
  const ingredients: Ingredient[] = m.ingredients.map((i) => ({
    ...i, quantity: roundQuantity(i.quantity * factor, i.unit),
  }));
  return {
    id: m.id, name: m.name, description: m.description,
    kcal: r1(m.kcal * factor), protein_g: r1(m.protein_g * factor),
    carbs_g: r1(m.carbs_g * factor), fat_g: r1(m.fat_g * factor),
    prep_minutes: m.prep_minutes, tools: m.tools, ingredients, tags: m.tags,
  };
}

// ---------- selección de ejercicios ----------
function pickExercise(
  pattern: Pattern, level: EquipmentLevel, avoidTokens: string[], used: Set<string>,
): Exercise | null {
  const banned = (ex: Exercise) => (ex.loads ?? []).some((l) => avoidTokens.includes(l));
  const byLevel = (ex: Exercise) =>
    level === "bodyweight" ? ex.level === "bodyweight" : true; // equipped puede usar ambos
  let pool = EXERCISE_LIBRARY.filter((e) => e.pattern === pattern && byLevel(e) && !banned(e));
  // preferir no repetidos y, en equipped, priorizar los con carga
  pool = pool.sort((a, b) => {
    const rep = (used.has(a.id) ? 1 : 0) - (used.has(b.id) ? 1 : 0);
    if (rep !== 0) return rep;
    if (level === "equipped") return (a.level === "equipped" ? -1 : 0) - (b.level === "equipped" ? -1 : 0);
    return 0;
  });
  const pick = pool[0] ?? null;
  if (pick) used.add(pick.id);
  return pick;
}

function setsRepsFor(goal: GoalKey, experience: string, pattern: Pattern): { sets: string; notes: string } {
  const beginner = experience === "none" || experience === "lt1";
  if (pattern === "cardio") return { sets: beginner ? "10–15 min" : "15–20 min", notes: "Ritmo cómodo-exigente." };
  if (pattern === "core") return { sets: beginner ? "2 × 30–40 s" : "3 × 40–60 s", notes: "Control, sin dolor lumbar." };
  if (goal === "muscle") return { sets: beginner ? "3 × 8–10" : "4 × 8–12", notes: "1–3 reps en reserva." };
  if (goal === "fat_loss" || goal === "health") return { sets: beginner ? "2–3 × 10–15" : "3 × 12–15", notes: "Descanso 45–90 s." };
  return { sets: beginner ? "3 × 8–12" : "3–4 × 8–12", notes: "Técnica primero, luego carga." };
}

function buildTraining(
  template: PlanTemplate, days: number, a: Answers, goal: GoalKey,
): TrainingDay[] {
  const daysKey = (Math.min(Math.max(days, 2), 5) === 5 ? "5" : String(Math.min(Math.max(days, 2), 4))) as "2" | "3" | "4" | "5";
  const split: SplitDay[] = template.splitByDays[daysKey];
  const experience = str(a, "experience");
  const sessionMin = Number(str(a, "session_time").replace(/\D/g, "")) || 45;
  const avoidText = (str(a, "avoid_exercises") + " " + str(a, "injuries")).toLowerCase();
  const avoidTokens = ["rodilla", "hombro", "lumbar", "muñeca", "pecho"].filter((t) => avoidText.includes(t));
  const used = new Set<string>();
  const dayNames = trainingDayNames(split.length);

  return split.map((day, i) => {
    const blocks = day.patterns
      .map((p) => {
        const ex = pickExercise(p, template.equipment, avoidTokens, used);
        if (!ex) return null;
        const sr = setsRepsFor(goal, experience, p);
        return { name: ex.name, sets: sr.sets, notes: `${ex.cue} ${sr.notes}`.trim() };
      })
      .filter((b): b is NonNullable<typeof b> => b !== null);
    return { day: dayNames[i] ?? `Día ${i + 1}`, focus: day.focus, duration_minutes: sessionMin, blocks };
  });
}

// ---------- render de content_md (texto plano, se ve con white-space: pre-wrap) ----------
function renderContentMd(
  plan: WeeklyPlan, t: NutritionTargets, template: PlanTemplate,
  reviewReasons: string[], trainingOmittedReason: string | null,
  glp1: Glp1Plan | null,
  adjustment: Adjustment | null = null,
): string {
  const L: string[] = [];
  L.push(`BORRADOR — plan generado automáticamente. Requiere revisión y aprobación humana antes de publicar. Educativo; no es un acto médico ni una prescripción.`);
  L.push("");
  L.push(`OBJETIVO: ${template.label}`);
  L.push(`Meta calórica: ${t.target_kcal} kcal/día · Proteína ${t.protein_g} g · Carbohidratos ${t.carbs_g} g · Grasa ${t.fat_g} g`);
  L.push(template.nutritionEmphasis);
  L.push("");

  /**
   * Lo que la persona con GLP-1 lee. Dos cosas que NO están aquí, a propósito:
   *  · No hay una sola palabra sobre el fármaco, su dosis o si debe seguir tomándolo.
   *  · No hay sermón. Ya tiene bastante.
   */
  if (glp1?.active) {
    L.push("── TU PLAN CON GLP-1 ──");
    L.push(glp1.message);
    L.push("");
    for (const e of glp1.strategies) L.push(`• ${e}`);
    L.push("");
  }

  L.push("── NUTRICIÓN ──");
  const minOpciones = Math.min(...plan.meals.map((s) => s.options.length));
  if (minOpciones >= 3) {
    L.push("Cada comida trae 3 opciones equivalentes: elige la que quieras cada día.");
  } else if (minOpciones === 2) {
    L.push("Cada comida trae 2 opciones equivalentes: elige la que quieras cada día.");
  } else {
    L.push(
      "Esta semana algunas comidas traen una sola opción: con tus restricciones y preferencias, " +
      "es lo que hoy podemos ofrecerte sin inventar nada. Dinos en tu check-in qué te gustó y qué no, " +
      "y ampliamos tu abanico la próxima semana."
    );
  }
  for (const slot of plan.meals) {
    L.push("");
    L.push(`• ${slot.slot.toUpperCase()}${slot.time_hint ? ` (${slot.time_hint})` : ""}`);
    slot.options.forEach((o, i) => {
      L.push(`   ${String.fromCharCode(65 + i)}) ${o.name} — ${o.kcal} kcal · P${o.protein_g}/C${o.carbs_g}/G${o.fat_g} · ${o.prep_minutes} min`);
      L.push(`      ${o.ingredients.map((ing) => `${ing.name} ${ing.quantity}${ing.unit === "unidad" ? " u" : ing.unit}`).join(", ")}`);
    });
  }
  L.push("");
  L.push("Modo restaurante (comer fuera): pide la proteína a la plancha o asada, cambia la gaseosa por agua, la sopa sin pasta y prioriza verduras. Un corrientazo bien pedido cabe en tu plan.");
  L.push("");
  L.push("── ENTRENAMIENTO ──");
  if (trainingOmittedReason) {
    L.push(`Entrenamiento no autogenerado: ${trainingOmittedReason}.`);
    L.push("El médico definirá contigo una rutina segura antes de asignarla.");
  } else if (plan.training.length === 0) {
    L.push("Sin rutina generada.");
  } else {
    for (const d of plan.training) {
      L.push("");
      L.push(`• ${d.day} — ${d.focus} (~${d.duration_minutes} min)`);
      for (const b of d.blocks) L.push(`   - ${b.name}: ${b.sets ?? ""}. ${b.notes ?? ""}`.trimEnd());
    }
  }
  L.push("");
  L.push("── HÁBITOS DE LA SEMANA ──");
  for (const h of plan.habits ?? []) L.push(`• ${h}`);
  L.push("");
  L.push("── QUÉ CAMBIÓ ESTA SEMANA (Y POR QUÉ) ──");
  // Es la prueba visible de que el sistema escucha. Sin esta sección, el usuario no
  // tiene forma de distinguir un plan recalibrado de una fotocopia con otro número —
  // y si no la ve, para él NO ocurrió, por mucho que el motor haya ajustado.
  if (adjustment && adjustment.changes.length > 0) {
    for (const c of adjustment.changes) L.push(`• ${c}`);
    L.push("");
    L.push("Esto salió de TU check-in del domingo. Si algo no cuadra, dínoslo y lo corregimos.");
  } else {
    L.push(plan.adjustments_note ?? "Primera semana: establecemos tu línea base. Con tu check-in del domingo ajustamos la próxima.");
  }
  if (reviewReasons.length > 0) {
    L.push("");
    L.push("── NOTAS PARA REVISIÓN INTERNA (no publicar tal cual) ──");
    for (const r of reviewReasons) L.push(`• ${r}`);
  }
  L.push("");
  L.push(`${BRAND.name} no atiende urgencias. Si sientes malestar importante, busca atención médica (línea ${BRAND.emergencyLine}).`);
  return L.join("\n");
}

/**
 * Aplica la corrección calórica semanal SIN romper los pisos de seguridad.
 *
 * El motor nutricional ya garantiza un mínimo (1200 kcal en mujeres, 1500 en hombres).
 * Un ajuste automático JAMÁS puede pasar por debajo de eso: si la corrección lo
 * intentara, se recorta y se deja constancia. Un algoritmo que empuja a alguien a un
 * déficit peligroso porque "el peso no bajó" es exactamente lo que este producto promete
 * en público que nunca va a hacer.
 *
 * Las proteínas NO se recortan con las calorías: en déficit son lo que protege el músculo.
 */
export function applyAdjustment(
  base: NutritionTargets,
  adj: Adjustment | null,
  sex: Sex,
): NutritionTargets {
  if (!adj || adj.kcalFactor === 0) return base;

  const floor = KCAL_FLOOR[sex] ?? KCAL_FLOOR.na;

  let kcalFactor = adj.kcalFactor;
  const reasons = [...(base.review_reasons ?? [])];
  let needsReview = base.needs_review;

  /**
   * 🔴 EL AJUSTE SEMANAL NO PUEDE DESHACER LO QUE EL MOTOR PROMETIÓ.
   *
   * `computeTargets` apaga el déficit con GLP-1 activo ("el fármaco ya lo crea; apilar el
   * nuestro pierde músculo, no grasa") y tapa el déficit al 10% con hipoglucemia aislada.
   * Pero este ajuste corre DESPUÉS, sobre el target ya calculado — y hasta hoy aplicaba su
   * −5% semanal encima, sin saber nada de eso: al usuario GLP-1 estancado (lo esperable
   * comiendo en mantenimiento) le recortaba el mantenimiento; al de hipoglucemia lo dejaba
   * en ~14,5% de déficit efectivo, por encima del techo firmable.
   *
   * Reglas de composición:
   *  · GLP-1 activo → ningún recorte automático. Las SUBIDAS de seguridad (pérdida
   *    acelerada, +5%) SÍ pasan: protegen, no apilan.
   *  · Techo de déficit (hipoglucemia) → el target ajustado nunca implica un déficit mayor
   *    al techo que el motor declaró en `deficit_cap_pct`.
   */
  if (base.glp1_deficit_suppressed && kcalFactor < 0) {
    kcalFactor = 0;
    needsReview = true;
    reasons.push(
      "GLP-1 activo: el recorte del ajuste semanal NO se aplica (el objetivo se queda en " +
      "mantenimiento). Un estancamiento con GLP-1 es caso de lectura médica, no de menos comida."
    );
    return { ...base, needs_review: needsReview, review_reasons: reasons };
  }

  let target = Math.round(base.target_kcal * (1 + kcalFactor));

  if (base.deficit_cap_pct !== null && base.tdee > 0) {
    const capFloor = Math.round(base.tdee * (1 - base.deficit_cap_pct / 100));
    if (target < capFloor) {
      target = capFloor;
      needsReview = true;
      reasons.push(
        `El ajuste semanal habría superado el techo de déficit del ${base.deficit_cap_pct}% ` +
        `(antecedente de hipoglucemia). Se dejó en ${capFloor} kcal. Requiere lectura humana.`
      );
    }
  }

  if (target < floor) {
    target = floor;
    needsReview = true;
    reasons.push(
      `El ajuste semanal habría bajado el objetivo por debajo del piso de seguridad (${floor} kcal). ` +
      `Se dejó en el piso. Este caso NO se resuelve recortando más: requiere mirada humana.`
    );
  }

  // La proteína se mantiene (protege músculo en déficit); el resto se recalcula.
  const kcalFromProteinFat = base.protein_g * 4 + base.fat_g * 9;
  const carbs = Math.max(50, Math.round((target - kcalFromProteinFat) / 4));

  return {
    ...base,
    target_kcal: target,
    carbs_g: carbs,
    needs_review: needsReview,
    review_reasons: reasons,
  };
}

/**
 * Punto de entrada: arma el borrador a partir de las respuestas agregadas del intake.
 *
 * @param persistedFlags Banderas ya guardadas en CUALQUIER instrumento (incluidos los
 *   cuestionarios legados 'basic'/'premium'). Se estratifican con lib/plans/red_flags.ts:
 *   las BLOQUEANTES impiden la autogeneración (ruta médica); las DE ATENCIÓN generan el
 *   plan pero lo marcan `needs_review` con la señal explícita para el humano.
 *   Así una red flag registrada nunca se pierde por venir de un instrumento viejo, y
 *   tampoco se frena un plan educativo por una señal que no lo hace inseguro.
 */
export function generateDraftPlan(
  answers: Answers,
  week = 1,
  persistedFlags: PersistedFlag[] = [],
  adjustment: Adjustment | null = null,
  prefs: PreferenceModel = emptyPreferenceModel(),
): DraftResult {
  const goal = (str(answers, "goal") || "health") as GoalKey;
  const equipment = arr(answers, "equipment");
  const level = equipmentLevel(equipment);
  const template = resolveTemplate(goal, level);

  /**
   * ─── TRACK GLP-1 ────────────────────────────────────────────────────────────────
   * Se lee del intake (`glp1_history`), que hasta hoy se preguntaba y se IGNORABA.
   *
   * Solo se activa con "Actualmente". `unknown` NUNCA lo activa: si no sabemos, no
   * asumimos que hay un fármaco encima. Y la persona solo llega hasta aquí si el médico
   * firmó `glp1_track` — si no, `glp1_history` es bandera bloqueante y el caso ni siquiera
   * pasa por el generador (ver `lib/plans/red_flags.ts`).
   *
   * El motor no prescribe, no dosifica, no recomienda y no opina sobre el medicamento.
   * Solo protege lo que el fármaco pone en riesgo: el músculo.
   */
  const glp1 = planForGlp1(parseGlp1(str(answers, "glp1_history")), goal, (str(answers, "sex") || "na") as Sex);

  // Motor nutricional
  const input: EngineInput = {
    sex: (str(answers, "sex") || "na") as Sex,
    age: num(answers, "age"),
    height_cm: num(answers, "height_cm"),
    // El peso del check-in MANDA sobre el del intake: sin esto, todas las calorías del
    // programa se seguirían calculando sobre la persona que llenó el formulario hace
    // cinco semanas, no sobre la que existe hoy.
    weight_kg: adjustment?.currentWeightKg ?? num(answers, "weight_kg"),
    goal,
    activity: ACTIVITY_BY_STEPS[str(answers, "steps")] ?? "light",
    training_days: adjustment?.trainingDaysOverride ?? DAYS_NUM[str(answers, "days_per_week")] ?? 3,
    // Sin estas dos líneas, el motor de proteína no sirve para nada: calcularía siempre
    // como "sin experiencia" y nunca vería una enfermedad renal.
    experience: str(answers, "experience"),
    conditions: arr(answers, "conditions"),
    // 🔴 Apaga el déficit y sube la proteína. Ver el comentario largo en engine/nutrition.ts.
    glp1_active: glp1.active,
    /**
     * 🟡 Hipoglucemia AISLADA. Los casos frecuente/confirmado son bandera bloqueante y no
     * llegan hasta aquí (el generador devuelve placeholder de revisión). Este campo solo
     * puede ser true en el caso aislado, y lo único que hace es tapar el déficit al 10%.
     */
    hypoglycemia_history: str(answers, "hypoglycemia") === "occasional",
  };
  const baseTargets = computeTargets(input);

  // Corrección semanal acotada, SIEMPRE por encima del piso de seguridad del motor.
  // Un ajuste no puede llevar a nadie por debajo de 1200/1500 kcal: eso lo garantiza
  // computeTargets, y aquí no se puede pasar por encima.
  const targets = applyAdjustment(baseTargets, adjustment, input.sex);

  // Banderas persistidas, estratificadas: las bloqueantes cortan la autogeneración;
  // las de atención solo obligan a lectura humana antes de publicar.
  const { blocking, advisory } = splitFlags(persistedFlags);

  const clinicalReasons = [
    ...new Set([...hardClinicalReasons(answers), ...blocking.map(describeFlag)]),
  ];
  const reviewReasons = [
    ...clinicalReasons,
    ...advisory.map((f) => `Señal de atención — ${describeFlag(f)}`),
    ...targets.review_reasons,
    // Incluye también el caso "lo usó en el pasado": la reganancia tras suspender el
    // fármaco es la regla, no la excepción, y eso cambia cómo se acompaña a la persona.
    ...glp1.review_reasons,
  ];
  const suggested_title = `Plan Semana ${week} — ${template.label}`;

  // Bloqueo clínico duro → no autogenerar plan; devolver placeholder de revisión.
  if (clinicalReasons.length > 0) {
    const md = [
      "CASO A REVISIÓN MÉDICA — no se generó un plan automático.",
      "",
      "El intake reporta señales que exigen mirada humana antes de cualquier plan:",
      ...clinicalReasons.map((r) => `• ${r}`),
      "",
      `Objetivos calóricos de referencia (NO publicar sin validación): ${targets.target_kcal} kcal, ${targets.protein_g} g proteína.`,
      "",
      "Siguiente paso: el médico define la conducta. La app no atiende urgencias (línea 123).",
    ].join("\n");
    return {
      blocked: true, needs_review: true, review_reasons: reviewReasons,
      template_id: template.id, targets, plan: null, content_md: md, suggested_title,
    };
  }

  // Nutrición
  const mealsPerDay = Math.min(Math.max(DAYS_NUM_MEALS(str(answers, "meals_per_day")), 2), 5);
  const slotTypes = SLOT_PLAN[mealsPerDay];
  const ratioSum = slotTypes.reduce((s, st) => s + SLOT_RATIO[st], 0);
  const diet = userDiet(arr(answers, "restrictions"));
  const allergies = new Set<Allergen>(arr(answers, "allergies").map((x) => ALLERGY_MAP[x]).filter(Boolean) as Allergen[]);
  const dislikedTokens = [
    ...str(answers, "disliked_foods").toLowerCase().split(/[,;\n]/).map((s) => s.trim()).filter(Boolean),
    // 🔴 Restricción religiosa (v2 nutrición): se excluye por el MISMO mecanismo de los
    // rechazos (tokens + DISLIKE_CATEGORIES: "cerdo" saca todo plato con proteína pork).
    // Hasta 01-sep esto se preguntaba y se ignoraba — un vegano por convicción o alguien
    // que no come cerdo podía recibirlo. Violar una restricción religiosa no es churn:
    // es una falta de respeto y un problema de Ley 1581 (dato sensible sin finalidad).
    ...str(answers, "restrictions_religious_detail").toLowerCase().split(/[,;\n]/).map((s) => s.trim()).filter(Boolean),
    // Lo que dijo en el CHECK-IN que no le gustó también desaparece. Es lo que hace que
    // el plan se sienta vivo: se quejó de algo y a la semana siguiente ya no está.
    ...(adjustment?.excludedMealTokens ?? []),
  ];

  // 🔴 "Bajo en carbohidratos" también se preguntaba y se ignoraba. Las plantillas
  // actuales NO son low-carb (distribución estándar): en vez de fingir, se marca el plan
  // para ajuste humano. Lo indefendible es preguntar e ignorar.
  if (arr(answers, "restrictions").includes("low_carb")) {
    reviewReasons.push(
      "El usuario pidió patrón BAJO EN CARBOHIDRATOS y la plantilla estándar no lo es: " +
      "revisar y ajustar la distribución a mano antes de publicar (o explicarle por qué no)."
    );
  }
  const proteinPrefs = new Set<ProteinType>(arr(answers, "proteins_pref") as ProteinType[]);
  const budget = (str(answers, "budget") || "medium") as Budget;
  const tools = new Set<Tool>(arr(answers, "tools") as Tool[]);
  const craving = str(answers, "cravings");

  // Nota: con 5 comidas hay dos slots "snack"; se conservan ambos (no se deduplica).
  const meals: MealSlot[] = slotTypes.map((slotType) => {
    const slotKcal = Math.round((targets.target_kcal * SLOT_RATIO[slotType]) / ratioSum);
    // 3 opciones por defecto; 5 si el usuario dijo en el intake que prefiere VARIEDAD.
    // Ese dato ya estaba en la base y no se estaba usando.
    const maxOptions = str(answers, "variety_pref") === "variety" ? 5 : 3;
    const options = pickMealsForSlot(
      slotType, slotKcal, answers, diet, allergies, dislikedTokens,
      proteinPrefs, budget, tools, craving, prefs, maxOptions, reviewReasons,
    );
    return { slot: slotType, options, time_hint: TIME_HINTS[slotType] };
  });

  // Entrenamiento
  const trainingOmitted = trainingBlockReason(answers);

  /**
   * 🔴 CON GLP-1, LA FUERZA NO ES OPCIONAL — es la única herramienta que tenemos.
   *
   * El fármaco hace perder peso; una parte grande de ese peso es masa magra. La proteína
   * y el entrenamiento de resistencia son lo único que decide si lo que se va es grasa o
   * músculo. Por eso, con el track activo, el piso sube a 2 días aunque la persona haya
   * declarado que no quiere entrenar.
   */
  let trainingDays = adjustment?.trainingDaysOverride ?? DAYS_NUM[str(answers, "days_per_week")] ?? 3;
  if (glp1.active && glp1.resistance_training_mandatory) trainingDays = Math.max(2, trainingDays);

  const training: TrainingDay[] = trainingOmitted
    ? []
    : buildTraining(template, trainingDays, answers, goal);

  if (trainingOmitted) reviewReasons.push(trainingOmitted + " → entrenamiento omitido, definir con revisión humana.");

  /**
   * 🔴 EL CRUCE QUE NO PUEDE PASAR EN SILENCIO.
   * GLP-1 activo + entrenamiento omitido (por dolor o lesión) = la persona está perdiendo
   * peso con un fármaco y NO tiene el único estímulo que protege su músculo. La nutrición
   * sola no alcanza. Esto no se resuelve con una plantilla: se resuelve con un humano.
   */
  if (glp1.active && trainingOmitted) {
    reviewReasons.push(
      "🔴 GLP-1 activo Y entrenamiento omitido (dolor/lesión): la persona pierde peso con el " +
      "fármaco sin el estímulo que protege la masa magra. Contactar antes de publicar y " +
      "buscar una alternativa de fuerza que sí tolere."
    );
  }

  const plan: WeeklyPlan = {
    week,
    targets: { kcal: targets.target_kcal, protein_g: targets.protein_g, steps: STEPS_TARGET[str(answers, "steps")] },
    meals,
    training,
    habits: template.habits,
    adjustments_note: week === 1
      ? "Primera semana: establecemos tu línea base. Con tu check-in del domingo ajustamos la próxima."
      : undefined,
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // BRECHA DE PROTEÍNA — el macro que el motor cuadraba mal EN SILENCIO.
  //
  // El generador escala las porciones para acertar las CALORÍAS. Pero con ciertos
  // catálogos —una dieta vegana de presupuesto bajo, sin suplementos— es imposible
  // llegar al objetivo de proteína por muchas porciones que se sirvan: no hay densidad
  // proteica suficiente en fríjol, arroz y arepa.
  //
  // Medido: una mujer vegana de 70 kg en déficit recibía **60 g de 140 g objetivo (43%)**
  // y el plan salía marcado como correcto. En un déficit calórico, la proteína es
  // justamente lo que protege la masa muscular: fallarla no es un detalle de macros,
  // es perder músculo mientras se pierde grasa.
  //
  // Se comprueba el MEJOR caso posible (la opción más proteica de cada comida): si ni
  // así se llega, el catálogo **no puede alimentar a esta persona** y eso lo tiene que
  // ver un humano antes de publicar. No se "arregla" subiendo porciones: se arregla
  // añadiendo fuentes de proteína al catálogo, o el médico ajusta el objetivo.
  const proteinaMax = plan.meals.reduce(
    (s, slot) => s + Math.max(0, ...slot.options.map((o) => o.protein_g)),
    0,
  );
  const pctProteina = targets.protein_g > 0 ? Math.round((proteinaMax / targets.protein_g) * 100) : 100;
  if (pctProteina < 85) {
    reviewReasons.push(
      `Brecha de proteína: con el catálogo disponible, el mejor plan posible llega a ` +
      `${proteinaMax} g de los ${targets.protein_g} g objetivo (${pctProteina}%). ` +
      `Revisar antes de publicar: en déficit, la proteína protege la masa muscular. ` +
      `No se resuelve con más porciones — faltan fuentes de proteína en el catálogo para ` +
      `este perfil, o el objetivo debe ajustarlo el médico.`
    );
  }

  const content_md = renderContentMd(plan, targets, template, reviewReasons, trainingOmitted, glp1, adjustment);

  return {
    blocked: false,
    needs_review: reviewReasons.length > 0,
    review_reasons: reviewReasons,
    template_id: template.id,
    targets,
    plan,
    content_md,
    suggested_title,
  };
}

const TIME_HINTS: Record<SlotType, string> = {
  desayuno: "7:00–9:00", almuerzo: "12:00–14:00", cena: "19:00–21:00", snack: "media mañana / tarde",
};
const STEPS_TARGET: Record<string, number> = { lt5k: 7000, "5-8k": 9000, "8-12k": 10000, "12k+": 12000 };

function DAYS_NUM_MEALS(v: string): number {
  const n = Number((v || "3").replace(/\D/g, ""));
  return Number.isFinite(n) && n >= 2 ? n : 3;
}
