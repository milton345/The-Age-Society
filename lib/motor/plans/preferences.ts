/**
 * MODELO DE PREFERENCIAS DE RECETAS — el ciclo de aprendizaje del cookbook.
 *
 * ⚠️ BORRADOR TÉCNICO. No es un acto médico (no toca calorías ni macros: solo decide QUÉ
 * platos se ofrecen dentro de los que ya pasaron todos los filtros clínicos y de macros).
 * Aun así lo revisa el médico, porque afecta la variedad de la dieta.
 *
 * ────────────────────────────────────────────────────────────────────────────────
 * DETERMINISTA Y EXPLICABLE — NADA DE MACHINE LEARNING
 *
 * Tres razones, y las tres son buenas:
 *   1. Con 30 usuarios × 4 semanas **no hay datos**. Un modelo aprendería ruido y lo
 *      llamaría preferencia.
 *   2. Es salud: cada decisión tiene que poder auditarse y explicarse.
 *   3. El usuario tiene derecho a entender por qué le llegó ese plato. "El algoritmo lo
 *      decidió" no es una respuesta que se le pueda dar a alguien sobre su comida.
 *
 * ────────────────────────────────────────────────────────────────────────────────
 * LA ASIMETRÍA QUE IMPORTA: "no me gustó" ≠ "no lo cociné"
 *
 * Un 👎 es una señal FUERTE: la persona probó el plato y lo rechazó. Se excluye, y no vuelve.
 *
 * Que NO haya cocinado algo es una señal DÉBIL: pudo estar de viaje, pudo no tener tiempo,
 * pudo comprar mal. **Tratar la ausencia de acción como rechazo es exactamente como los
 * sistemas de recomendación se vuelven raros y equivocados** — y en comida, además, empobrece
 * la dieta de alguien sin que nadie lo haya pedido. Penalización mínima, nunca exclusión.
 *
 * ────────────────────────────────────────────────────────────────────────────────
 * EL RIESGO QUE ESTE ARCHIVO TIENE QUE EVITAR: LA BURBUJA CULINARIA
 *
 * Un modelo que solo EXPLOTA lo que le gusta produce, en cuatro semanas, a una persona
 * comiendo los mismos cinco platos. Se aburre. Deja de necesitarte.
 * **La personalización perfecta es indistinguible del estancamiento.**
 *
 * Por eso el generador reserva siempre un cupo de EXPLORACIÓN: una receta que nunca se ha
 * ofrecido, marcada como nueva, con veto explícito del usuario. Ver `isExploration()`.
 */

/** Una señal de feedback ya guardada (una fila de `recipe_feedback`). */
export type RecipeSignal = {
  recipe_id: string;
  week_number: number;
  /** ¿La cocinó? */
  cooked: boolean;
  /** 5 = 👍 · 3 = 😐 · 1 = 👎 · null = no la calificó. */
  rating: number | null;
};

/** Qué recetas se le ofrecieron en cada semana (de `user_plans.offered_recipe_ids`). */
export type OfferedHistory = { week_number: number; recipe_ids: string[] };

export type PreferenceModel = {
  /** Puntuación por receta. Positiva = ofrecer más; muy negativa = excluida. */
  score: (recipeId: string) => number;
  /** ¿Está vetada por un 👎? */
  isRejected: (recipeId: string) => boolean;
  /** ¿Nunca se le ha ofrecido? (candidata al cupo de exploración) */
  isNew: (recipeId: string) => boolean;
  /** Explicación legible de por qué una receta tiene su puntuación. Para el panel y la traza. */
  explain: (recipeId: string) => string;
  /** ¿Hay señal suficiente para que el modelo aporte algo? */
  hasSignal: boolean;
};

/** Exclusión efectiva: cualquier puntuación por debajo de esto saca a la receta del pool. */
export const REJECTED_SCORE = -1000;

const BONUS_LIKED = 4;       // 👍
const BONUS_NEUTRAL = 1;     // 😐
const BONUS_COOKED = 0.5;    // la eligió pero no la calificó
const PENALTY_IGNORED = -1;  // se le ofreció ≥2 veces y nunca la cocinó (señal DÉBIL)
const PENALTY_FATIGUE = -2;  // cocinada en ≥2 de las últimas 3 semanas
const DECAY_AFTER_WEEKS = 8; // las señales viejas pesan la mitad: los gustos cambian

/**
 * Construye el modelo a partir del historial.
 *
 * @param signals    Feedback del usuario (cualquier orden).
 * @param offered    Qué se le ofreció cada semana.
 * @param currentWeek Semana que se está generando.
 * @param varietyPref "variety" | "repeat" — del intake. Quien dijo "repetir lo que funciona"
 *                    NO recibe penalización por fatiga: le estaríamos quitando justo lo que pidió.
 */
export function buildPreferenceModel(
  signals: RecipeSignal[],
  offered: OfferedHistory[],
  currentWeek: number,
  varietyPref: string = "variety",
): PreferenceModel {
  const wantsVariety = varietyPref !== "repeat";

  // Índices
  const byRecipe = new Map<string, RecipeSignal[]>();
  for (const s of signals) {
    const arr = byRecipe.get(s.recipe_id) ?? [];
    arr.push(s);
    byRecipe.set(s.recipe_id, arr);
  }

  const offeredCount = new Map<string, number>();
  const everOffered = new Set<string>();
  for (const o of offered) {
    for (const id of o.recipe_ids) {
      everOffered.add(id);
      offeredCount.set(id, (offeredCount.get(id) ?? 0) + 1);
    }
  }

  /** Peso temporal: una señal de hace más de 8 semanas vale la mitad. */
  const weight = (week: number) => (currentWeek - week > DECAY_AFTER_WEEKS ? 0.5 : 1);

  const rejected = new Set<string>();
  for (const [id, ss] of byRecipe) {
    // El rating MÁS RECIENTE manda: si probó de nuevo y le gustó, deja de estar vetada.
    const last = [...ss].sort((a, b) => b.week_number - a.week_number)[0];
    if (last?.rating === 1) rejected.add(id);
  }

  const scoreOf = (recipeId: string): number => {
    if (rejected.has(recipeId)) return REJECTED_SCORE;

    const ss = byRecipe.get(recipeId) ?? [];
    let score = 0;

    for (const s of ss) {
      const w = weight(s.week_number);
      if (s.rating === 5) score += BONUS_LIKED * w;
      else if (s.rating === 3) score += BONUS_NEUTRAL * w;
      else if (s.cooked) score += BONUS_COOKED * w;
    }

    // Ignorada: se le ofreció varias veces y nunca la cocinó. SEÑAL DÉBIL.
    const timesOffered = offeredCount.get(recipeId) ?? 0;
    const timesCooked = ss.filter((s) => s.cooked).length;
    if (timesOffered >= 2 && timesCooked === 0) score += PENALTY_IGNORED;

    // Fatiga: la cocinó en ≥2 de las últimas 3 semanas. Solo si quiere variedad.
    if (wantsVariety) {
      const recientes = ss.filter((s) => s.cooked && currentWeek - s.week_number <= 3).length;
      if (recientes >= 2) score += PENALTY_FATIGUE;
    }

    return score;
  };

  const explain = (recipeId: string): string => {
    if (rejected.has(recipeId)) return "No le gustó (👎): excluida.";
    const ss = byRecipe.get(recipeId) ?? [];
    if (ss.length === 0) {
      return everOffered.has(recipeId) ? "Se le ofreció y no la cocinó." : "Nueva: nunca se le ha ofrecido.";
    }
    const partes: string[] = [];
    const gustos = ss.filter((s) => s.rating === 5).length;
    const neutras = ss.filter((s) => s.rating === 3).length;
    const cocinadas = ss.filter((s) => s.cooked).length;
    if (gustos) partes.push(`le gustó ${gustos}×`);
    if (neutras) partes.push(`neutral ${neutras}×`);
    if (cocinadas) partes.push(`cocinada ${cocinadas}×`);
    const recientes = ss.filter((s) => s.cooked && currentWeek - s.week_number <= 3).length;
    if (wantsVariety && recientes >= 2) partes.push("repetida hace poco (fatiga)");
    return partes.join(" · ") || "sin señal";
  };

  return {
    score: scoreOf,
    isRejected: (id) => rejected.has(id),
    isNew: (id) => !everOffered.has(id),
    explain,
    hasSignal: signals.length > 0,
  };
}

/** Modelo vacío: arranque en frío. Se comporta EXACTAMENTE como el sistema de hoy. */
export function emptyPreferenceModel(): PreferenceModel {
  return {
    score: () => 0,
    isRejected: () => false,
    isNew: () => true,
    explain: () => "sin historial",
    hasSignal: false,
  };
}
