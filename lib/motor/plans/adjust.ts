/**
 * AJUSTE SEMANAL — la promesa central del producto, que hasta hoy NO EXISTÍA.
 *
 * ⚠️ BORRADOR TÉCNICO pendiente de RATIFICACIÓN MÉDICA. Las reglas de corrección
 * calórica son decisiones clínicas, no de ingeniería. Ver `lib/clinical_approval.ts`
 * (artefacto `nutrition_engine`).
 *
 * ────────────────────────────────────────────────────────────────────────────────
 * EL FALLO QUE ESTO CORRIGE
 *
 * `generateDraftPlan(answers, week, flags)` nunca recibió el check-in. Nada del motor
 * lo leía. Consecuencia real: **el plan de la semana 2 era una fotocopia del de la
 * semana 1.** Mismas calorías (calculadas sobre el peso del intake, que no se
 * actualizaba nunca), mismas comidas, mismo entrenamiento — con el título cambiado.
 *
 * El producto le pide al usuario, cada domingo, su peso, su adherencia, su energía y
 * qué comidas no le gustaron. Y le promete —en la landing, en el correo y en el propio
 * plan— que "tu plan se recalibra contigo cada semana". Recogíamos todo eso y **no
 * usábamos nada**.
 *
 * Ese es exactamente el momento en que un founder se da de baja: abre su plan de la
 * semana 2, ve el mismo documento, y entiende que "el sistema" era un PDF con un número
 * distinto. Y es justo la semana en la que la tesis del negocio (retención por ajuste
 * semanal) tenía que demostrarse.
 *
 * ────────────────────────────────────────────────────────────────────────────────
 * PRINCIPIO QUE ORDENA TODAS LAS REGLAS: LA ADHERENCIA MANDA
 *
 * Si el usuario NO cumplió el plan, **no se le recorta ni una caloría**. El problema no
 * es el objetivo: es que el plan no cupo en su vida. Recortarle calorías a quien ya no
 * está cumpliendo es la forma más rápida de que abandone — y en alguien con señales de
 * relación difícil con la comida, es además peligroso.
 *
 * Un déficit solo se profundiza cuando la persona SÍ cumplió y aun así el peso no se
 * movió. Cualquier otra cosa es castigar a alguien por no poder, y llamarlo "algoritmo".
 */

import type { Answers } from "../questionnaires/types";
import {
  computeWeightTrend,
  type WeightPoint,
  type WeightTrend,
} from "../engine/weight_trend";

/**
 * Una fila de `checkins` (lo que el usuario reporta cada domingo).
 *
 * 🔴 ESCALA: el formulario (CheckinForm.tsx) y la base (migración 006, CHECK 1–10) guardan
 * adherencia y energía en **1–10**. Este tipo declaraba 1–5 y los umbrales de abajo también
 * razonaban en 1–5 — con datos reales 1–10, una adherencia de 4/10 (mala) contaba como
 * "cumplió bien" (≥4) y HABILITABA el recorte: exactamente lo contrario de la regla
 * insignia. La rúbrica clínica sigue definida en 1–5 (así está escrita en
 * `ajuste_semanal_para_medico.md`); la conversión vive en `scale10to5` y en ningún otro sitio.
 */
export type CheckinRecord = {
  week_number: number;
  /** 1–10 (escala del formulario y de la base). Qué tanto siguió el plan de nutrición. */
  adherence_nutrition: number | null;
  /** 1–10. Qué tanto cumplió los entrenamientos. */
  adherence_training: number | null;
  /** 1–10. Cómo se sintió de energía. */
  energy: number | null;
  weight_kg: number | null;
  /** Campos libres: meals_disliked, meals_liked, hardest, variety_next… */
  details: Record<string, unknown> | null;
  created_at: string;
};

/**
 * Convierte la escala del formulario (1–10) a la rúbrica clínica (1–5) con el mapeo
 * neutro `ceil(v/2)`: 1–2→1 · 3–4→2 · 5–6→3 · 7–8→4 · 9–10→5.
 *
 * Es una conversión mecánica, no una decisión clínica nueva: preserva los umbrales tal
 * como fueron escritos para el médico (<3 protege · ≥4 permite ajuste fino · ≤2 alerta).
 * En la escala del usuario eso significa: 1–4/10 protege · 7–10/10 permite el ajuste ·
 * 1–4/10 alerta de energía. 🔴 El mapeo forma parte del artefacto que firma el médico
 * (`ajuste_semanal_para_medico.md`): si él prefiere otros cortes, se cambian ALLÍ y aquí.
 *
 * Valores ya en 1–5 (filas de antes de la migración 006 — solo cuentas de prueba, la beta
 * no ha arrancado) se leen como 1–10 bajos: el efecto es CONSERVADOR (protege más, nunca
 * recorta de más), que es la dirección correcta para un dato ambiguo.
 */
function scale10to5(v: number | null): number | null {
  if (v === null || !Number.isFinite(v)) return null;
  const clamped = Math.min(10, Math.max(1, v));
  return Math.ceil(clamped / 2);
}

export type Adjustment = {
  /**
   * El peso con el que se recalculan los objetivos.
   *
   * 🔴 Ya NO es la última lectura de báscula: es la TENDENCIA suavizada. La báscula de un
   * día es peso + agua + sal + glucógeno + fase del ciclo. La tendencia es el cuerpo.
   */
  currentWeightKg: number | null;
  /** La tendencia completa. `null` si no hay ningún peso reportado. */
  trend: WeightTrend | null;
  /** Corrección calórica acotada (−0.10 … +0.10). Se aplica SOBRE el target del motor. */
  kcalFactor: number;
  /** Días de entrenamiento para la próxima semana (baja si no está entrenando). */
  trainingDaysOverride: number | null;
  /** Comidas que dijo que no le gustaron → se excluyen la próxima semana. */
  excludedMealTokens: string[];
  /** Qué cambió y POR QUÉ. Se imprime en el plan: es la prueba visible de que el sistema escucha. */
  changes: string[];
  /** Señales que exigen lectura humana antes de publicar. */
  needs_review: boolean;
  reviewReasons: string[];
};

/** Objetivos donde tiene sentido profundizar un déficit. */
const DEFICIT_GOALS = new Set(["fat_loss", "recomp", "health"]);

/** Límites duros de la corrección. Ninguna semana mueve el objetivo más de un 10%. */
const MAX_KCAL_FACTOR = 0.10;

/** Ritmo de pérdida (%/semana). Debajo de MIN = estancado; encima de MAX = demasiado rápido. */
const RATE_MIN = 0.25;
const RATE_MAX = 1.25;

function num(v: unknown): number | null {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Calcula el ajuste de la próxima semana a partir de los check-ins.
 * `checkins` debe venir ordenado del MÁS RECIENTE al más antiguo.
 */
export function computeAdjustment(
  answers: Answers,
  checkins: CheckinRecord[],
): Adjustment {
  const changes: string[] = [];
  const reviewReasons: string[] = [];
  const excludedMealTokens: string[] = [];

  const empty: Adjustment = {
    currentWeightKg: null, trend: null, kcalFactor: 0, trainingDaysOverride: null,
    excludedMealTokens: [], changes: [], needs_review: false, reviewReasons: [],
  };
  if (checkins.length === 0) return empty;

  const last = checkins[0];
  const goal = String(answers["goal"] ?? "health");
  const intakeWeight = num(answers["weight_kg"]);

  // ---------------------------------------------------------------- 1. PESO (TENDENCIA)
  /**
   * 🔴 AQUÍ ESTABA EL BUG MÁS CARO DEL MOTOR.
   *
   * Antes: `currentWeightKg = último peso reportado`. Es decir, el motor decidía si
   * recortarte calorías comparando DOS PUNTOS DE BÁSCULA.
   *
   * El problema es de física, no de código: en una semana, el ruido (agua, sal, glucógeno,
   * intestino, fase lútea) es de 1 a 2 kg. La señal —la grasa que de verdad perdiste—
   * es de 0,3 a 0,5 kg. **El ruido es tres o cuatro veces más grande que la señal.**
   *
   * Consecuencia real, y no hipotética: la mitad de nuestras usuarias retiene 1–2 kg de
   * agua en la fase lútea, TODOS LOS MESES. Con la regla vieja, esa semana el motor leía
   * "no bajó nada" y le recortaba calorías. Le recortábamos comida por su ciclo menstrual,
   * con la seguridad de un algoritmo.
   *
   * Ahora: media móvil exponencial (Hacker's Diet) sobre TODOS los puntos, y la regla que
   * de verdad protege: **la semana en que la báscula salta ≥1 kg, no se ajusta nada.**
   * Se espera. Actuar sobre ruido no es actuar: es hacer daño con confianza.
   */
  const points: WeightPoint[] = [];
  if (intakeWeight) points.push({ week: 0, kg: intakeWeight });
  for (const c of [...checkins].reverse()) {
    const kg = num(c.weight_kg);
    if (kg) points.push({ week: c.week_number, kg });
  }
  const trend = computeWeightTrend(points);

  const currentWeightKg = trend.trend_kg ?? num(last.weight_kg) ?? intakeWeight;

  if (trend.trend_kg && intakeWeight) {
    const delta = trend.trend_kg - intakeWeight;
    if (Math.abs(delta) >= 0.5) {
      changes.push(
        `Recalculamos tus objetivos con tu tendencia de peso (${trend.trend_kg.toFixed(1)} kg, ` +
        `${delta < 0 ? "−" : "+"}${Math.abs(delta).toFixed(1)} kg desde que empezaste). ` +
        `Usamos la tendencia y no la báscula del domingo: la báscula de un día es peso más agua.`
      );
    }
  }
  reviewReasons.push(...trend.review_reasons);

  // ---------------------------------------------------------------- 2. ADHERENCIA
  // 🔴 Los valores crudos vienen en 1–10 (formulario y base); la rúbrica de umbrales está
  // en 1–5. La conversión pasa por scale10to5 y por NINGÚN otro camino.
  const energyRaw = last.energy ?? null;
  const adhNut = scale10to5(last.adherence_nutrition);
  const adhTrain = scale10to5(last.adherence_training);
  const energy = scale10to5(energyRaw);

  // ---------------------------------------------------------------- 3. RITMO DE CAMBIO
  // Ya no se calcula con dos lecturas de báscula, sino con la pendiente de la TENDENCIA.
  // `rate_pct_per_week` es positivo cuando se está perdiendo peso.
  const ratePctPerWeek = trend.rate_pct_per_week;
  const weeksElapsed = trend.points_used - 1;

  // ---------------------------------------------------------------- 4. CORRECCIÓN CALÓRICA
  let kcalFactor = 0;

  /**
   * 🔴 LA ALARMA DE SEGURIDAD SE EVALÚA PRIMERO, Y FUERA DE LA PUERTA.
   *
   * Si la tendencia —no la báscula, la tendencia— dice que está bajando más rápido de lo
   * saludable, se le suben las calorías AUNQUE la semana sea ruidosa. Es la única regla
   * que se salta el freno del ruido, y se lo salta por una razón: **el freno existe para
   * no quitarle comida a alguien por un dato falso. No para negársela cuando se está
   * desplomando.**
   */
  // Se evalúa con el ritmo CRUDO, no con el de la tendencia. La EMA va con retraso y
  // subestima: alguien cayendo a 1,6%/semana aparecía como 1,0% y la alarma no sonaba.
  // Para quitar comida usamos el estimador conservador; para devolverla, el sensible.
  const rateRaw = trend.rate_raw_pct_per_week;
  const bajandoDemasiadoRapido =
    rateRaw !== null && rateRaw > RATE_MAX && DEFICIT_GOALS.has(goal);

  if (bajandoDemasiadoRapido) {
    kcalFactor = +0.05;
    changes.push(
      "Estás bajando más rápido de lo saludable: subimos tu objetivo un 5% para proteger " +
      "tu masa muscular y tu energía. Bajar rápido no es bajar mejor."
    );
    reviewReasons.push(
      `Pérdida acelerada (${rateRaw!.toFixed(1)}%/semana): revisar antes de publicar.`
    );
  } else if (!trend.usable_for_adjustment) {
    /**
     * 🔴 LA PUERTA. Si la tendencia no es fiable, NO se ajusta. Punto.
     *
     * Dos motivos posibles, y los dos exigen la misma respuesta — esperar:
     *  · `pocos_datos`   → menos de 3 pesos. No hay tendencia, hay puntos sueltos.
     *  · `semana_ruidosa`→ la báscula saltó ≥1 kg. Eso es agua, en cualquier dirección.
     *
     * Es simétrico a propósito: un desplome de −1,5 kg también es agua, y también congela
     * el ajuste. Si solo frenáramos las subidas, estaríamos premiando el ruido que nos
     * gusta y castigando el que no. Eso no es un motor: es un sesgo.
     */
    changes.push(trend.message);
  } else if (adhNut !== null && adhNut < 3) {
    // LA REGLA QUE MÁS IMPORTA. No cumplió → no se recorta nada.
    changes.push(
      "Mantenemos tus calorías igual. No cumpliste el plan esta semana y la respuesta a eso " +
      "no es pedirte comer menos: es hacer que el plan quepa en tu vida. Cuéntanos en tu " +
      "próximo check-in qué fue lo más difícil."
    );
  } else if (ratePctPerWeek !== null && DEFICIT_GOALS.has(goal)) {
    /**
     * 🔴 SIN DATO DE ADHERENCIA, NO SE RECORTA. Antes: `(adhNut ?? 5) >= 4` — la
     * adherencia DESCONOCIDA contaba como "cumplió bien" y habilitaba el recorte. Eso
     * viola la regla firmable ("un déficit solo se profundiza cuando la persona SÍ
     * cumplió"): desconocido no es cumplió. Lo desconocido nunca relaja un filtro —
     * misma doctrina que el resto del motor. Cambio CONSERVADOR (solo evita recortes);
     * queda a ratificación del médico (tracker M10).
     */
    if (ratePctPerWeek < RATE_MIN && adhNut !== null && adhNut >= 4 && weeksElapsed >= 2) {
      // Cumplió bien y aun así no se movió → ahí sí, ajuste fino.
      kcalFactor = -0.05;
      changes.push(
        "Cumpliste el plan y el peso no se movió: bajamos tu objetivo un 5%. " +
        "Es un ajuste fino, no un castigo."
      );
    } else if (ratePctPerWeek < RATE_MIN && adhNut === null && weeksElapsed >= 2) {
      changes.push(
        "Tu peso no se movió, pero no tenemos tu dato de adherencia de esta semana — y sin " +
        "él no recortamos calorías. Cuéntanoslo en tu próximo check-in y ajustamos con datos."
      );
    } else if (ratePctPerWeek >= RATE_MIN) {
      changes.push("Vas al ritmo correcto: mantenemos tu objetivo calórico. Lo que funciona, no se toca.");
    }
  }
  kcalFactor = Math.max(-MAX_KCAL_FACTOR, Math.min(MAX_KCAL_FACTOR, kcalFactor));

  // ---------------------------------------------------------------- 5. ENTRENAMIENTO
  // Si no está entrenando, el plan se ajusta a su realidad. No al revés.
  let trainingDaysOverride: number | null = null;
  const declaredDays = Number(String(answers["days_per_week"] ?? "3").replace(/\D/g, "")) || 3;
  if (adhTrain !== null && adhTrain <= 2 && declaredDays > 2) {
    trainingDaysOverride = Math.max(2, declaredDays - 1);
    changes.push(
      `Bajamos a ${trainingDaysOverride} entrenamientos por semana. Prefiero que hagas ` +
      `${trainingDaysOverride} de verdad a que dejes ${declaredDays} en el papel.`
    );
  }

  // ---------------------------------------------------------------- 6. COMIDAS RECHAZADAS
  // Lo que hace que el plan se sienta VIVO: dijo que algo no le gustó y desaparece.
  const disliked = String(last.details?.["meals_disliked"] ?? "").trim();
  if (disliked && !/^(ning|nada|no\b|-)/i.test(disliked)) {
    excludedMealTokens.push(...disliked.split(/[,;\n]/).map((s) => s.trim()).filter((s) => s.length >= 3));
    if (excludedMealTokens.length > 0) {
      changes.push(`Quitamos de tu plan lo que nos dijiste que no te gustó: ${excludedMealTokens.join(", ")}.`);
    }
  }

  // ---------------------------------------------------------------- 7. SEÑALES DE ALERTA
  if (energy !== null && energy <= 2) {
    reviewReasons.push(
      `Energía muy baja (${energyRaw}/10): puede ser sueño, un déficit demasiado agresivo o algo más. ` +
      `Requiere lectura humana.`
    );
  }
  if (adhNut !== null && adhNut <= 2 && adhTrain !== null && adhTrain <= 2) {
    reviewReasons.push("Adherencia baja en nutrición Y entrenamiento: hablar con la persona antes de publicar otro plan.");
  }

  return {
    currentWeightKg,
    trend,
    kcalFactor,
    trainingDaysOverride,
    excludedMealTokens,
    changes,
    needs_review: reviewReasons.length > 0,
    reviewReasons,
  };
}
