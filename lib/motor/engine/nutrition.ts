/**
 * MOTOR NUTRICIONAL — cálculo determinista de objetivos energéticos y de macros.
 * BORRADOR TÉCNICO pendiente de validación médica (clinicalApproval).
 *
 * Base de evidencia (ver 02_TECH/protocolo_generacion_dietas.md para citas):
 * - Gasto basal: Mifflin-St Jeor (estándar clínico, menor error que Harris-Benedict).
 * - Proteína en déficit: 1.6–2.7 g/kg peso corporal (meta-análisis 2024). Usamos
 *   1.8–2.2 g/kg según objetivo, con techo de seguridad.
 * - Déficit: 15–25% del TDEE (pérdida sostenible ~0.5–0.9 kg/sem), nunca por debajo
 *   de un piso de kcal por seguridad.
 * - Grasa: piso de 0.6 g/kg para función hormonal; resto de kcal a carbohidratos.
 *
 * NADA aquí es un acto médico: son objetivos educativos que un médico/nutricionista
 * revisa antes de publicarse. La función marca `needs_review` cuando cae fuera de rango.
 */

import { computeProteinTarget, G_POR_KG_RENAL, MAX_FRACCION_KCAL } from "./protein";
import { MULTIPLICADOR_PROTEINA_GLP1 } from "./glp1";

export type Sex = "m" | "f" | "na";
export type GoalKey = "fat_loss" | "recomp" | "muscle" | "energy" | "health";
export type ActivityKey = "sedentary" | "light" | "moderate" | "high";

export type EngineInput = {
  sex: Sex;
  age: number;
  height_cm: number;
  weight_kg: number;
  goal: GoalKey;
  /** Nivel de actividad diaria fuera del entrenamiento */
  activity?: ActivityKey;
  /** Días de entrenamiento por semana (afinan el multiplicador) */
  training_days?: number;
  /**
   * Experiencia entrenando ("none" | "lt1" | "1-3" | "3+"). Cambia el coeficiente de
   * proteína: quien nunca ha entrenado no necesita el extremo alto del rango — necesita
   * poder cumplirlo. (Morton 2018: el efecto es mayor en personas ya entrenadas.)
   */
  experience?: string;
  /**
   * Condiciones declaradas. 🔴 `kidney_liver` RESTRINGE la proteína: en enfermedad renal
   * la pauta es reducir, no aumentar.
   */
  conditions?: string[];
  /**
   * 🔴 GLP-1 ACTIVO. Cambia dos cosas, y las dos son de seguridad:
   *
   *  1. **El déficit se apaga.** El fármaco ya suprime el apetito y ya crea el déficit.
   *     Apilar el nuestro encima no hace perder más grasa: hace perder más músculo.
   *     Se come EN MANTENIMIENTO y se deja que el fármaco haga su trabajo.
   *  2. **La proteína sube 15%.** Comer menos hace que importe más QUÉ se come. La
   *     pérdida de masa magra es el efecto adverso que de verdad importa aquí.
   *
   * Solo lo activa `glp1_track` firmado por el médico (ver lib/clinical_approval.ts).
   * El motor NUNCA prescribe, dosifica ni opina sobre el fármaco.
   */
  glp1_active?: boolean;
  /**
   * 🟡 HIPOGLUCEMIA AISLADA REPORTADA (no la frecuente ni la confirmada: esas BLOQUEAN el
   * motor y no llegan hasta aquí — ver `tierFor` en plans/red_flags.ts).
   *
   * Un episodio aislado no es un diagnóstico y no justifica mandar a alguien a urgencias.
   * Lo que sí justifica es dejar de asumir que todo el mundo tolera un recorte agresivo:
   * un déficit grande con ventanas largas sin comer es, precisamente, lo que precipita el
   * episodio siguiente. El motor tapa el déficit al 10% y deja el caso marcado para que un
   * humano lo lea. No diagnostica, no prescribe: se pone conservador.
   *
   * 🔴 Umbral pendiente de ratificación médica (artefacto `nutrition_engine`).
   */
  hypoglycemia_history?: boolean;
};

export type NutritionTargets = {
  bmr: number;
  tdee: number;
  target_kcal: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  deficit_pct: number;
  /** Sobre qué peso se calculó la proteína, y por qué. Auditable de un vistazo. */
  protein_basis_kg: number;
  protein_basis_method: "peso_actual" | "peso_ajustado";
  protein_g_per_kg: number;
  protein_rationale: string;
  /** 🔴 true = el déficit se apagó a propósito por GLP-1 activo. Auditable de un vistazo. */
  glp1_deficit_suppressed: boolean;
  /**
   * 🟡 Techo de déficit (en %) que NINGUNA capa posterior puede superar, o null si no aplica.
   * Hoy solo lo activa la hipoglucemia aislada (10%). Viaja dentro del target porque el
   * ajuste semanal (applyAdjustment) corre DESPUÉS de este motor y sin este dato apilaba
   * su −5% encima del techo: 10% + 5% ≈ 14,5% efectivo — por encima de lo firmable.
   */
  deficit_cap_pct: number | null;
  rationale: string;
  /** true si algún valor cae fuera de rango seguro → revisión humana obligatoria */
  needs_review: boolean;
  review_reasons: string[];
};

const ACTIVITY_FACTOR: Record<ActivityKey, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  high: 1.725,
};

/** Ajuste calórico y de proteína por objetivo. */
const GOAL_CONFIG: Record<GoalKey, { deficit: number; protein_per_kg: number; label: string }> = {
  fat_loss: { deficit: 0.20, protein_per_kg: 2.0, label: "Reducción de grasa" },
  recomp:   { deficit: 0.10, protein_per_kg: 2.2, label: "Recomposición corporal" },
  muscle:   { deficit: -0.10, protein_per_kg: 2.0, label: "Ganancia muscular" }, // superávit
  energy:   { deficit: 0.05, protein_per_kg: 1.8, label: "Energía y hábitos" },
  health:   { deficit: 0.12, protein_per_kg: 1.8, label: "Salud metabólica" },
};

/**
 * Piso de seguridad de kcal según sexo (evita déficits peligrosos).
 * Exportado: applyAdjustment (generator.ts) usa EL MISMO piso — si el médico cambia uno,
 * cambian los dos. Antes estaba duplicado a mano y podían divergir en silencio.
 */
export const KCAL_FLOOR: Record<Sex, number> = { f: 1200, m: 1500, na: 1300 };

/** 🟡 Techo de déficit cuando hay antecedente de hipoglucemia aislada. Pendiente de firma. */
export const MAX_DEFICIT_HIPOGLUCEMIA = 0.10;

export function mifflinStJeor(input: EngineInput): number {
  const { sex, weight_kg, height_cm, age } = input;
  const base = 10 * weight_kg + 6.25 * height_cm - 5 * age;
  if (sex === "m") return base + 5;
  if (sex === "f") return base - 161;
  return base - 78; // promedio cuando no se declara
}

/** Multiplicador de actividad afinado por días de entrenamiento. */
function activityMultiplier(input: EngineInput): number {
  let base = ACTIVITY_FACTOR[input.activity ?? "light"];
  const days = input.training_days ?? 0;
  if (days >= 5) base += 0.05;
  else if (days <= 1) base -= 0.05;
  return Math.min(Math.max(base, 1.2), 1.9);
}

/** Rangos plausibles de entrada. Fuera de esto el dato está corrupto, no "al límite". */
const AGE_MIN = 14, AGE_MAX = 100;
const WEIGHT_MIN = 30, WEIGHT_MAX = 300; // mismo rango que el CHECK de la base (migración 006)
const HEIGHT_MIN = 100, HEIGHT_MAX = 250;

/**
 * 🔴 GUARD CLAUSE DE ENTRADA. El motor confiaba en ser llamado solo por el intake propio,
 * que restringe los valores. Falso en cuanto exista una API B2B o importación de datos de
 * un tercero — y las dos rutas de fallo eran silenciosas y peligrosas:
 *   · `sex` fuera de {m,f,na} → `KCAL_FLOOR[sex]` es undefined y `target < undefined` es
 *     false: EL PISO DE SEGURIDAD QUEDABA DESACTIVADO sin ninguna señal.
 *   · `age` NaN → `NaN < 18 || NaN > 69` es false: la bandera etaria no dispara y el NaN
 *     se propaga a BMR, target y proteína → plan con "NaN kcal".
 * Lo desconocido nunca relaja un filtro: sexo inválido se trata como "na" (el piso más
 * conservador aplica) y antropometría corrupta produce un objetivo en piso, marcado para
 * revisión humana — nunca un número inventado.
 */
function sanitizeInput(input: EngineInput, reasons: string[]): { input: EngineInput; corrupt: boolean } {
  let sex = input.sex;
  if (sex !== "m" && sex !== "f" && sex !== "na") {
    reasons.push(`Sexo no reconocido ("${String(sex)}"): se aplica el piso de seguridad más conservador.`);
    sex = "na";
  }
  const badAge = !Number.isFinite(input.age) || input.age < AGE_MIN || input.age > AGE_MAX;
  const badWeight = !Number.isFinite(input.weight_kg) || input.weight_kg < WEIGHT_MIN || input.weight_kg > WEIGHT_MAX;
  const badHeight = !Number.isFinite(input.height_cm) || input.height_cm < HEIGHT_MIN || input.height_cm > HEIGHT_MAX;
  if (badAge) reasons.push(`Edad fuera de rango plausible (${String(input.age)}): dato descartado.`);
  if (badWeight) reasons.push(`Peso fuera de rango plausible (${String(input.weight_kg)} kg): dato descartado.`);
  if (badHeight) reasons.push(`Estatura fuera de rango plausible (${String(input.height_cm)} cm): dato descartado.`);
  return { input: { ...input, sex }, corrupt: badAge || badWeight || badHeight };
}

export function computeTargets(rawInput: EngineInput): NutritionTargets {
  const reasons: string[] = [];
  const { input, corrupt } = sanitizeInput(rawInput, reasons);

  if (corrupt) {
    // Datos antropométricos corruptos: NO se calcula nada sobre ellos. Se devuelve un
    // objetivo en el piso de seguridad, bloqueado para publicación sin lectura humana.
    const floor = KCAL_FLOOR[input.sex];
    reasons.push("🔴 Datos de entrada inválidos: objetivo en piso de seguridad. NO PUBLICAR sin revisión humana.");
    return {
      bmr: 0, tdee: 0, target_kcal: floor,
      protein_g: 0, fat_g: 0, carbs_g: 0, deficit_pct: 0,
      protein_basis_kg: 0, protein_basis_method: "peso_actual", protein_g_per_kg: 0,
      protein_rationale: "No calculada: datos antropométricos inválidos.",
      glp1_deficit_suppressed: false,
      deficit_cap_pct: null,
      rationale: "Entrada inválida — el motor no inventa objetivos sobre datos corruptos.",
      needs_review: true,
      review_reasons: reasons,
    };
  }

  const bmr = Math.round(mifflinStJeor(input));
  const tdee = Math.round(bmr * activityMultiplier(input));

  const cfg = GOAL_CONFIG[input.goal] ?? GOAL_CONFIG.health;

  /**
   * 🔴 EL DÉFICIT NO SE APILA SOBRE EL FÁRMACO.
   * Un usuario con GLP-1 activo come en MANTENIMIENTO. El fármaco ya le quitó el hambre;
   * si además le recortamos calorías, lo que se pierde no es grasa: es músculo. Esta línea
   * es la razón entera por la que existe el track.
   */
  const glp1Active = input.glp1_active === true;
  let effectiveDeficit = glp1Active ? 0 : cfg.deficit;
  if (glp1Active) {
    reasons.push(
      "GLP-1 activo: objetivo calórico en MANTENIMIENTO (sin déficit apilado). " +
      "Caso con tratamiento farmacológico en curso — requiere lectura médica."
    );
  }

  /**
   * 🟡 HIPOGLUCEMIA AISLADA → TECHO DE DÉFICIT DEL 10%.
   * Solo TAPA: nunca sube el déficit de quien ya tenía uno menor, y nunca convierte un
   * superávit (objetivo `muscle`, déficit negativo) en un recorte. El `Math.min` es
   * deliberado y hay una prueba que lo fija.
   */
  if (input.hypoglycemia_history === true && effectiveDeficit > MAX_DEFICIT_HIPOGLUCEMIA) {
    effectiveDeficit = MAX_DEFICIT_HIPOGLUCEMIA;
    reasons.push(
      `Antecedente de hipoglucemia aislada: déficit calórico limitado al ${Math.round(MAX_DEFICIT_HIPOGLUCEMIA * 100)}% ` +
      "y comidas repartidas, para no precipitar un episodio. Requiere lectura humana."
    );
  }

  let target = Math.round(tdee * (1 - effectiveDeficit));

  // Piso de seguridad
  const floor = KCAL_FLOOR[input.sex];
  if (target < floor) {
    target = floor;
    reasons.push(`Objetivo calórico ajustado al piso de seguridad (${floor} kcal).`);
  }

  /**
   * ─── PROTEÍNA ──────────────────────────────────────────────────────────────────
   * Ya NO se calcula sobre el peso actual. Antes: 2,0 g/kg × 120 kg = 240 g/día —
   * más de un kilo de pechuga. La proteína la consume el tejido magro, no la grasa.
   *
   * Ahora vive en lib/engine/protein.ts: peso ajustado si hay obesidad, coeficiente
   * según experiencia entrenando, y restricción dura si hay enfermedad renal.
   *
   * Las CALORÍAS, en cambio, siguen sobre el PESO ACTUAL — a propósito. Mifflin-St Jeor
   * está validada con peso actual y es la ecuación recomendada para sobrepeso y obesidad.
   * Un cuerpo de 120 kg gasta de verdad más que uno de 75. Ver el comentario largo en
   * protein.ts: la energía escala con el cuerpo entero; la proteína, con el tejido magro.
   */
  const prot = computeProteinTarget({
    sex: input.sex,
    age: input.age,
    height_cm: input.height_cm,
    weight_kg: input.weight_kg,
    goal: input.goal,
    experience: input.experience,
    conditions: input.conditions,
    target_kcal: target,
  });
  let protein_g = prot.protein_g;
  reasons.push(...prot.review_reasons);

  /**
   * 🔴 PROTEÍNA +15% CON GLP-1 — pero NUNCA por encima de dos techos:
   *
   *  a) **Freno renal.** Si protein.ts ya restringió por enfermedad renal (0,8 g/kg),
   *     el multiplicador NO se aplica. En enfermedad renal la pauta es reducir proteína.
   *     Subirla un 15% "porque toma Ozempic" sería exactamente el tipo de regla que
   *     suena razonable y hace daño. El freno de seguridad gana siempre.
   *  b) **Techo calórico.** La proteína nunca pasa del 40% de las kcal del día.
   */
  if (glp1Active && prot.g_per_kg > G_POR_KG_RENAL) {
    const techoKcal = Math.floor((target * MAX_FRACCION_KCAL) / 4);
    const subido = Math.round(protein_g * MULTIPLICADOR_PROTEINA_GLP1);
    protein_g = Math.min(subido, techoKcal);
    reasons.push(
      `GLP-1 activo: proteína elevada a ${protein_g} g/día (${prot.protein_g} g base). ` +
      `Con menos apetito, proteger la masa magra deja de ser opcional.`
    );
  } else if (glp1Active) {
    reasons.push(
      "🔴 GLP-1 activo CON restricción renal de proteína: NO se aplicó el aumento del 15%. " +
      "El freno renal manda. Caso obligatorio de revisión médica."
    );
  }

  // Grasa: piso de 0.6 g/kg para función hormonal; objetivo ~25-30% de kcal
  const fatFloorG = Math.round(0.6 * input.weight_kg);
  let fat_g = Math.round((target * 0.27) / 9);
  if (fat_g < fatFloorG) fat_g = fatFloorG;

  // Carbohidratos = resto de kcal
  const proteinKcal = protein_g * 4;
  const fatKcal = fat_g * 9;
  let carbs_g = Math.round((target - proteinKcal - fatKcal) / 4);
  if (carbs_g < 50) {
    carbs_g = 50;
    reasons.push("Carbohidratos por debajo de 50g: revisar balance de macros.");
  }

  // Banderas de revisión (edad, IMC extremo, déficit agresivo)
  const bmi = input.weight_kg / Math.pow(input.height_cm / 100, 2);
  if (input.age < 18 || input.age > 69) reasons.push("Edad fuera del rango objetivo (18–69).");
  if (bmi < 18.5) reasons.push(`IMC bajo (${bmi.toFixed(1)}): un déficit puede no ser apropiado.`);
  if (bmi >= 35) reasons.push(`IMC alto (${bmi.toFixed(1)}): caso candidato a acompañamiento clínico (Premium).`);

  const rationale =
    `${cfg.label}. TDEE estimado ${tdee} kcal (Mifflin-St Jeor × actividad). ` +
    `${glp1Active ? "MANTENIMIENTO (GLP-1 activo: sin déficit apilado)" : cfg.deficit >= 0 ? `Déficit del ${Math.round(cfg.deficit * 100)}%` : `Superávit del ${Math.abs(Math.round(cfg.deficit * 100))}%`}. ` +
    `${prot.rationale} Objetivos educativos — requieren revisión profesional antes de publicar.`;

  return {
    bmr,
    tdee,
    target_kcal: target,
    protein_g,
    fat_g,
    carbs_g,
    deficit_pct: Math.round(effectiveDeficit * 100),
    protein_basis_kg: prot.basis_kg,
    protein_basis_method: prot.method,
    protein_g_per_kg: prot.g_per_kg,
    protein_rationale: prot.rationale,
    glp1_deficit_suppressed: glp1Active,
    // El techo viaja con el target: es propiedad de la PERSONA (su antecedente), no del
    // cálculo inicial. applyAdjustment lo respeta aunque el ajuste semanal quiera recortar.
    deficit_cap_pct: input.hypoglycemia_history === true ? Math.round(MAX_DEFICIT_HIPOGLUCEMIA * 100) : null,
    rationale,
    needs_review: reasons.length > 0,
    review_reasons: reasons,
  };
}
