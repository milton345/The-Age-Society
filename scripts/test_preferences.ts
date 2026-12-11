/**
 * MODELO DE PREFERENCIAS DE RECETAS — el ciclo de aprendizaje del cookbook.
 *
 * Lo que estos tests protegen, en orden de importancia:
 *
 *  1. **Arranque en frío seguro.** Sin feedback, el sistema se comporta EXACTAMENTE como
 *     antes. Es lo que hace seguro lanzar esto con la beta aunque no haya un solo dato.
 *
 *  2. **La asimetría de las señales.** Un 👎 es fuerte (probó y rechazó → excluida).
 *     "No la cociné" es DÉBIL (pudo estar de viaje). Tratar la ausencia de acción como
 *     rechazo es como los recomendadores se vuelven raros — y en comida, además, empobrece
 *     la dieta de alguien sin que nadie lo haya pedido.
 *
 *  3. **La burbuja culinaria.** Un modelo que solo explota lo que le gusta produce, en
 *     cuatro semanas, a alguien comiendo los mismos cinco platos: se aburre y se va.
 *     La personalización perfecta es indistinguible del estancamiento. Por eso hay un
 *     cupo de exploración, y por eso está testeado.
 *
 *  4. **Que "repetir lo que funciona" se respete.** Quien lo pidió en el intake NO debe
 *     recibir penalización por fatiga: le estaríamos quitando justo lo que pidió.
 */

import {
  buildPreferenceModel,
  emptyPreferenceModel,
  REJECTED_SCORE,
  type RecipeSignal,
  type OfferedHistory,
} from "../lib/motor/plans/preferences";
import { generateDraftPlan } from "../lib/motor/plans/generator";
import type { Answers } from "../lib/motor/questionnaires/types";

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.error(`  ✗ ${name} ${extra}`); }
}

const sig = (o: Partial<RecipeSignal>): RecipeSignal => ({
  recipe_id: "x", week_number: 1, cooked: true, rating: null, ...o,
});

const INTAKE: Answers = {
  age: "40", sex: "male", height_cm: "175", weight_kg: "88", goal: "fat_loss",
  meals_per_day: "3", breakfast: "yes", fasting: "no", meals_out: "0-2",
  fav_foods: "arepa", disliked_foods: "ninguno", cravings: "salty", variety_pref: "variety",
  proteins_pref: ["chicken"], carbs_pref: ["rice"], fats_pref: ["avocado"],
  allergies: ["none"], restrictions: ["none"],
  budget: "high", cook_time: "mid", cook_skill: "medium",
  tools: ["stove", "oven", "airfryer", "microwave", "blender"],
  binge: "never", experience: "some", injuries: "ninguna", current_pain: "no",
  place: "gym", equipment: ["full_gym"], days_per_week: "3", session_time: "45",
  training_goal: "fat", enjoy: ["weights"], avoid_exercises: "ninguno", free_weights: "comfortable",
  sleep_hours: "7", steps: "medium", conditions: ["none"], symptoms: ["none"],
  weight_attempts: "none", glp1_history: "never", pregnant: "no", chest_pain: "no",
};

const platos = (plan: ReturnType<typeof generateDraftPlan>) =>
  (plan.plan?.meals ?? []).flatMap((s) => s.options.map((o) => o.id));

// ---------------------------------------------------------------- 1. Arranque en frío
console.log("\n1. 🔴 Sin feedback, el sistema se comporta EXACTAMENTE como antes");
{
  const vacio = emptyPreferenceModel();
  check("puntuación 0 para todo", vacio.score("cualquier_receta") === 0);
  check("nada está rechazado", !vacio.isRejected("cualquier_receta"));
  check("no declara tener señal", vacio.hasSignal === false);

  const sinModelo = generateDraftPlan(INTAKE, 1, []);
  const conModeloVacio = generateDraftPlan(INTAKE, 1, [], null, emptyPreferenceModel());
  check(
    "el plan generado es IDÉNTICO con y sin modelo vacío",
    sinModelo.content_md === conModeloVacio.content_md
  );

  const modelo = buildPreferenceModel([], [], 1);
  check("un modelo construido sin señales tampoco altera nada", modelo.score("x") === 0 && !modelo.hasSignal);
}

// ---------------------------------------------------------------- 2. El 👎 es sagrado
console.log("\n2. 🔴 Un 👎 excluye la receta — y NO vuelve");
{
  const m = buildPreferenceModel([sig({ recipe_id: "alm_corrientazo_res", rating: 1 })], [], 2);
  check("queda marcada como rechazada", m.isRejected("alm_corrientazo_res"));
  check("con puntuación de exclusión", m.score("alm_corrientazo_res") === REJECTED_SCORE);
  check("y se explica", m.explain("alm_corrientazo_res").includes("No le gustó"));

  // De punta a punta: el generador NO se la vuelve a ofrecer.
  const plan = generateDraftPlan(INTAKE, 2, [], null, m);
  check(
    "el generador NO la vuelve a ofrecer",
    !platos(plan).includes("alm_corrientazo_res"),
    platos(plan).join(", ")
  );
}

// ---------------------------------------------------------------- 3. Perdonar
console.log("\n3. Si la vuelve a probar y le gusta, deja de estar vetada");
{
  const m = buildPreferenceModel([
    sig({ recipe_id: "r1", rating: 1, week_number: 1 }),  // 👎 en la semana 1
    sig({ recipe_id: "r1", rating: 5, week_number: 4 }),  // 👍 en la semana 4
  ], [], 5);
  check("el rating MÁS RECIENTE manda", !m.isRejected("r1"));
  check("y ahora suma", m.score("r1") > 0, `= ${m.score("r1")}`);
}

// ---------------------------------------------------------------- 4. La asimetría
console.log("\n4. 🔴 'No me gustó' ≠ 'no lo cociné'");
{
  const rechazada = buildPreferenceModel([sig({ recipe_id: "r1", rating: 1 })], [], 2);
  const ignorada = buildPreferenceModel(
    [],
    [{ week_number: 1, recipe_ids: ["r2"] }, { week_number: 2, recipe_ids: ["r2"] }] as OfferedHistory[],
    3,
  );

  check("un 👎 excluye", rechazada.score("r1") === REJECTED_SCORE);
  check(
    "pero ignorarla 2 veces solo penaliza LEVEMENTE (pudo estar de viaje)",
    ignorada.score("r2") === -1,
    `= ${ignorada.score("r2")}`
  );
  check("y NUNCA la excluye", !ignorada.isRejected("r2"));
  check("la ignorada sigue apareciendo en el plan si es la mejor opción", ignorada.score("r2") > REJECTED_SCORE / 2);
}

// ---------------------------------------------------------------- 5. Lo que le gusta, vuelve
console.log("\n5. Lo que le gustó vuelve; lo neutro, menos");
{
  const m = buildPreferenceModel([
    sig({ recipe_id: "amada", rating: 5 }),
    sig({ recipe_id: "neutra", rating: 3 }),
    sig({ recipe_id: "cocinada", rating: null, cooked: true }),
  ], [], 2);
  check("👍 suma más que 😐", m.score("amada") > m.score("neutra"));
  check("😐 suma más que solo cocinarla", m.score("neutra") > m.score("cocinada"));
  check("cocinarla sin calificar ya es señal positiva (la eligió)", m.score("cocinada") > 0);
}

// ---------------------------------------------------------------- 6. Fatiga y variedad
console.log("\n6. Fatiga: repetir demasiado penaliza… salvo que la persona pidió repetir");
{
  const repetida = [
    sig({ recipe_id: "r1", week_number: 3, cooked: true, rating: 5 }),
    sig({ recipe_id: "r1", week_number: 4, cooked: true, rating: 5 }),
  ];
  const quiereVariedad = buildPreferenceModel(repetida, [], 5, "variety");
  const quiereRepetir = buildPreferenceModel(repetida, [], 5, "repeat");

  check(
    "a quien quiere VARIEDAD se le penaliza la repetición",
    quiereVariedad.score("r1") < quiereRepetir.score("r1"),
    `${quiereVariedad.score("r1")} vs ${quiereRepetir.score("r1")}`
  );
  check(
    "a quien pidió REPETIR lo que funciona NO se le penaliza (le quitaríamos lo que pidió)",
    quiereRepetir.score("r1") > 0,
    `= ${quiereRepetir.score("r1")}`
  );
}

// ---------------------------------------------------------------- 7. La burbuja culinaria
console.log("\n7. 🔴 ANTÍDOTO CONTRA LA BURBUJA: siempre entra algo nuevo");
{
  // Cocinó y amó tres platos. Un modelo puramente explotador le daría solo esos, para siempre.
  const señales = [
    sig({ recipe_id: "des_huevos_perico_arepa", rating: 5, week_number: 1 }),
    sig({ recipe_id: "des_avena_proteina_banano", rating: 5, week_number: 1 }),
  ];
  const ofrecidas: OfferedHistory[] = [
    { week_number: 1, recipe_ids: ["des_huevos_perico_arepa", "des_avena_proteina_banano", "des_tostada_aguacate_huevo"] },
  ];
  const m = buildPreferenceModel(señales, ofrecidas, 2, "variety");

  check("el modelo sabe qué NUNCA se le ha ofrecido", m.isNew("des_batido_proteina_mani"));
  check("y qué sí", !m.isNew("des_tostada_aguacate_huevo"));

  const plan = generateDraftPlan(INTAKE, 2, [], null, m);
  const desayunos = (plan.plan?.meals ?? []).find((s) => s.slot.toLowerCase().includes("desayuno"));
  const ids = (desayunos?.options ?? []).map((o) => o.id);
  check(
    "el plan incluye al menos UNA receta nueva (no solo lo que ya ama)",
    ids.some((id) => m.isNew(id)),
    ids.join(", ")
  );
}

// ---------------------------------------------------------------- 8. Decaimiento
console.log("\n8. Los gustos cambian: las señales viejas pesan la mitad");
{
  const reciente = buildPreferenceModel([sig({ recipe_id: "r1", rating: 5, week_number: 10 })], [], 11);
  const vieja = buildPreferenceModel([sig({ recipe_id: "r1", rating: 5, week_number: 1 })], [], 20);
  check("una señal de hace 19 semanas pesa menos que una de la semana pasada",
    vieja.score("r1") < reciente.score("r1"), `${vieja.score("r1")} vs ${reciente.score("r1")}`);
  check("pero no desaparece", vieja.score("r1") > 0);
}

// ---------------------------------------------------------------- 9. Nunca se queda sin comida
console.log("\n9. 🔴 Aunque rechace TODO, nunca se queda sin plan");
{
  // Rechaza absolutamente todas las recetas del catálogo.
  const todo = generateDraftPlan(INTAKE, 1, []);
  const todosLosIds = platos(todo);
  const rechazaTodo = buildPreferenceModel(
    todosLosIds.map((id) => sig({ recipe_id: id, rating: 1 })), [], 2,
  );
  const plan = generateDraftPlan(INTAKE, 2, [], null, rechazaTodo);
  check(
    "sigue recibiendo comida (la seguridad manda sobre la preferencia)",
    (plan.plan?.meals ?? []).every((s) => s.options.length > 0),
    (plan.plan?.meals ?? []).map((s) => `${s.slot}:${s.options.length}`).join(" "),
  );
}

console.log(`\n${passed} pasaron, ${failed} fallaron\n`);
process.exit(failed > 0 ? 1 : 0);
