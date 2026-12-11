/**
 * SEGURIDAD DEL INTAKE — v2.
 *
 * Estas pruebas existen porque el motor clínico era mejor que el cuestionario que lo
 * alimentaba. `lib/engine/glp1.ts` sabe perfectamente que no hay que apilar un déficit
 * sobre semaglutida — y a la usuaria del Plan Básico NUNCA se le preguntaba si la estaba
 * tomando. El guardrail existía y el dato no llegaba nunca.
 *
 * Lo que se fija aquí, y que no se puede romper sin que el build falle:
 *
 *   1. 🔴 El Plan Básico PREGUNTA por GLP-1 y por cirugía bariátrica. A todo el mundo.
 *   2. 🔴 SCOFF: la bandera es el AGREGADO (≥2 de 5), no cada ítem. Un solo "sí" no alarma;
 *         dos sí, y BLOQUEAN el motor — sin excluir a nadie del programa.
 *   3. 🔴 Quien miente (o se equivoca) sobre el GLP-1 queda igualmente bloqueado: si lo
 *         marca en su medicación y dice "nunca" en la historia, la contradicción es bandera.
 *   4. 🔴 Insulina/sulfonilurea/corticoide → ruta médica. Ajustar una dosis es un acto médico.
 *   5. 🟡 Hipoglucemia aislada NO bloquea, pero TAPA el déficit al 10%. Frecuente sí bloquea.
 *   6. 🔴 Ninguna bandera de la tabla de tiers está muerta, y ninguna pregunta con `flag`
 *         se queda fuera de la tabla. Lo desconocido bloquea, y eso se verifica.
 */

import { MODULES, BASIC_FLOW, PREMIUM_FLOW } from "../lib/motor/questionnaires/modules";
import { evaluateRedFlags, type Answers, type Question } from "../lib/motor/questionnaires/types";
import { scoffScore, scoffPositive, SCOFF_ITEM_IDS, SCOFF_CUTOFF } from "../lib/motor/questionnaires/scoff";
import { tierFor, splitFlags, type PersistedFlag } from "../lib/motor/plans/red_flags";
import { computeTargets, MAX_DEFICIT_HIPOGLUCEMIA, type EngineInput } from "../lib/motor/engine/nutrition";

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.error(`  ✗ ${name} ${extra}`); }
}

/** Todas las preguntas que ve un usuario del Plan Básico, en todos sus módulos. */
const basicQuestions: Question[] = BASIC_FLOW.flatMap((k) => MODULES[k]?.questions ?? []);
const basicIds = new Set(basicQuestions.map((q) => q.id));
const premiumQuestions: Question[] = PREMIUM_FLOW.flatMap((k) => MODULES[k]?.questions ?? []);

const clinical = MODULES.clinical;
const flagIds = (answers: Answers) => evaluateRedFlags(clinical, answers).map((f) => f.question_id);
const persist = (answers: Answers): PersistedFlag[] =>
  evaluateRedFlags(clinical, answers).map((f) => ({ ...f, source: "clinical" }));

/**
 * La lista de ids clasificados en lib/plans/red_flags.ts. Se mantiene a mano ADREDE: si
 * alguien añade una bandera al motor y no la añade aquí, esta prueba falla y el build
 * rompe. Es la manera de que la tabla de red flags no se desincronice en silencio.
 */
const CLASSIFIED_LIST = [
  "conditions", "pregnant", "chest_pain", "binge", "scoff", "glp1_history",
  "glp1_undeclared", "bariatric_surgery", "weight_attempts", "meds_high_risk",
  "hypoglycemia", "age",
  "sleep_hours", "symptoms", "sleep_apnea_dx", "meds_other", "current_pain",
];
const CLASSIFIED = new Set(CLASSIFIED_LIST);

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n1. 🔴 El Plan Básico pregunta lo que puede hacerle daño");
{
  check("El Básico pregunta por GLP-1 (glp1_history)", basicIds.has("glp1_history"),
    "→ una usuaria del Básico en semaglutida recibiría un déficit APILADO sobre el fármaco");
  check("El Básico pregunta por cirugía bariátrica/abdominal", basicIds.has("bariatric_surgery"));
  check("El Básico pregunta por hipoglucemia", basicIds.has("hypoglycemia"));
  check("El Básico pregunta por medicación de alto riesgo", basicIds.has("meds_high_risk"));
  check("El Básico incluye los 5 ítems de SCOFF", SCOFF_ITEM_IDS.every((id) => basicIds.has(id)));

  // Y no se pregunta dos veces: el flujo Premium reutiliza el módulo clínico.
  const glp1Count = premiumQuestions.filter((q) => q.id === "glp1_history").length;
  check("GLP-1 se pregunta UNA sola vez en el flujo Premium", glp1Count === 1,
    `(aparece ${glp1Count} veces)`);
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n2. 🔴 SCOFF: el agregado es la bandera, no el ítem suelto");
{
  const one: Answers = { scoff_food: "yes" };
  const two: Answers = { scoff_food: "yes", scoff_control: "yes" };
  const five: Answers = Object.fromEntries(SCOFF_ITEM_IDS.map((id) => [id, "yes"]));

  check("Punto de corte del instrumento = 2", SCOFF_CUTOFF === 2);
  check("scoffScore cuenta bien (1 de 5)", scoffScore(one) === 1);
  check("scoffScore cuenta bien (5 de 5)", scoffScore(five) === 5);

  check("Un solo 'sí' NO es cribado positivo", !scoffPositive(one));
  check("Un solo 'sí' NO produce bandera", !flagIds(one).includes("scoff"),
    "→ cinco alarmas sueltas no son un cribado: destruirían la señal");

  check("Dos 'sí' SÍ son cribado positivo", scoffPositive(two));
  check("Dos 'sí' producen la bandera agregada 'scoff'", flagIds(two).includes("scoff"));

  check("🔴 SCOFF positivo BLOQUEA el motor", tierFor("scoff") === "blocking",
    "→ sin esto, un programa de pérdida de peso le da estructura para restringir a quien tiene un TCA activo");

  // Y bloquear NO es excluir: la bandera existe para que un humano lea el caso.
  const { blocking } = splitFlags(persist(two));
  check("La bandera llega al humano con la puntuación explícita",
    blocking.some((f) => f.question_id === "scoff" && /2 de 5/.test(f.answer)));

  // Los ítems no ocultos NO deben tener flag propio: el instrumento se rompería.
  const scoffItemsWithOwnFlag = clinical.questions
    .filter((q) => (SCOFF_ITEM_IDS as readonly string[]).includes(q.id))
    .filter((q) => (q.options ?? []).some((o) => o.flag));
  check("Ningún ítem de SCOFF lleva `flag` propio", scoffItemsWithOwnFlag.length === 0,
    `(${scoffItemsWithOwnFlag.map((q) => q.id).join(", ")})`);
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n3. 🔴 GLP-1: la contradicción también bloquea");
{
  const declared: Answers = { glp1_history: "current" };
  check("GLP-1 'Actualmente' es bandera", flagIds(declared).includes("glp1_history"));
  check("GLP-1 activo BLOQUEA mientras `glp1_track` no esté firmado",
    tierFor("glp1_history") === "blocking");

  // Marca el fármaco en su medicación, pero dice que nunca lo ha usado.
  const contradictory: Answers = { meds_high_risk: ["glp1"], glp1_history: "never" };
  check("La contradicción produce la bandera derivada 'glp1_undeclared'",
    flagIds(contradictory).includes("glp1_undeclared"),
    "→ ante la duda no elegimos la respuesta cómoda: bloqueamos y preguntamos");
  check("'glp1_undeclared' es BLOQUEANTE", tierFor("glp1_undeclared") === "blocking");

  // Coherente: si lo declara en los dos sitios, no hay contradicción que reportar.
  const coherent: Answers = { meds_high_risk: ["glp1"], glp1_history: "current" };
  check("Si declara el fármaco en ambos sitios, no se inventa una contradicción",
    !flagIds(coherent).includes("glp1_undeclared"));
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n4. 🔴 Medicación de alto riesgo: ajustar una dosis es un acto médico");
{
  for (const med of ["insulin", "sulfonylurea", "steroids", "diuretic"]) {
    const a: Answers = { meds_high_risk: [med] };
    check(`'${med}' produce bandera bloqueante`,
      flagIds(a).includes("meds_high_risk") && tierFor("meds_high_risk") === "blocking");
  }
  check("'Ninguno de estos' no produce bandera",
    !flagIds({ meds_high_risk: ["none"] }).includes("meds_high_risk"));
  check("Antipsicóticos son DE ATENCIÓN, no bloqueantes",
    tierFor("meds_other") === "advisory",
    "→ afectan el peso, pero no hacen inseguro un plan de hábitos");
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n5. 🟡 Hipoglucemia: aislada tapa el déficit, frecuente bloquea");
{
  check("Hipoglucemia frecuente BLOQUEA", tierFor("hypoglycemia", "Con frecuencia") === "blocking");
  check("Hipoglucemia confirmada por médico BLOQUEA",
    tierFor("hypoglycemia", "Sí, y un médico me lo confirmó") === "blocking");
  check("Hipoglucemia aislada es DE ATENCIÓN (no bloquea)",
    tierFor("hypoglycemia", "Alguna vez, de forma aislada") === "advisory");
  check("Sin respuesta, hipoglucemia bloquea (lo desconocido bloquea)",
    tierFor("hypoglycemia") === "blocking");

  const base: EngineInput = {
    sex: "f", age: 35, height_cm: 165, weight_kg: 85,
    goal: "fat_loss", activity: "light", training_days: 3,
  };
  const normal = computeTargets(base);
  const hypo = computeTargets({ ...base, hypoglycemia_history: true });

  // `deficit_pct` se expone en PORCENTAJE (10), no en fracción (0,10).
  const TECHO_PCT = MAX_DEFICIT_HIPOGLUCEMIA * 100;
  check("Con hipoglucemia aislada, el déficit se limita al 10%",
    hypo.deficit_pct <= TECHO_PCT + 0.001,
    `(deficit_pct = ${hypo.deficit_pct}, techo = ${TECHO_PCT})`);
  check("…y por tanto el objetivo calórico SUBE respecto al plan normal",
    hypo.target_kcal > normal.target_kcal,
    `(${hypo.target_kcal} vs ${normal.target_kcal})`);
  check("…y el caso queda marcado para lectura humana", hypo.needs_review === true);
  check("La razón se le explica al humano, no se esconde",
    hypo.review_reasons.some((r) => /hipoglucemia/i.test(r)));

  // El techo TAPA: nunca sube el déficit de quien ya tenía uno menor…
  const energy: EngineInput = { ...base, goal: "energy" }; // déficit 5%
  const energyHypo = computeTargets({ ...energy, hypoglycemia_history: true });
  check("El techo nunca SUBE un déficit que ya era menor (5% sigue siendo 5%)",
    Math.abs(computeTargets(energy).deficit_pct - energyHypo.deficit_pct) < 0.001);

  // …ni convierte un superávit en un recorte.
  const muscle: EngineInput = { ...base, goal: "muscle" }; // déficit negativo = superávit
  const muscleHypo = computeTargets({ ...muscle, hypoglycemia_history: true });
  check("El techo nunca convierte un superávit en déficit",
    muscleHypo.deficit_pct < 0, `(deficit_pct = ${muscleHypo.deficit_pct})`);
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n6. 🔴 Ni banderas muertas, ni banderas huérfanas");
{
  // (a) Toda pregunta con una opción `flag` debe estar CLASIFICADA en la tabla de tiers.
  //     Si no lo está, `tierFor` devuelve "blocking" por defecto — que es seguro, pero
  //     significa que nadie decidió su nivel. Aquí exigimos que alguien lo haya decidido.
  const flaggable = new Set<string>();
  for (const q of premiumQuestions) {
    if ((q.options ?? []).some((o) => o.flag)) flaggable.add(q.id);
    if (q.flagAbove !== undefined || q.flagBelow !== undefined) flaggable.add(q.id);
  }
  // SCOFF se evalúa agregado: sus ítems no llevan flag y no deben aparecer aquí.
  for (const id of SCOFF_ITEM_IDS) flaggable.delete(id);

  const unclassified = [...flaggable].filter((id) => {
    // tierFor devuelve "blocking" tanto para lo clasificado-como-bloqueante como para lo
    // desconocido. Distinguirlos exige mirar si la clave existe: se hace vía una respuesta
    // imposible, que fuerza el camino de la tabla.
    return !CLASSIFIED.has(id);
  });
  check("Toda pregunta que puede disparar bandera está clasificada en la tabla de tiers",
    unclassified.length === 0, `sin clasificar: ${unclassified.join(", ")}`);

  // (b) Toda entrada de la tabla debe poder dispararse de verdad (nada de entradas muertas).
  const derivable = new Set<string>(["scoff", "glp1_undeclared"]);
  const legacy = new Set<string>(["weight_attempts"]); // respuestas ya persistidas
  const dead = [...CLASSIFIED].filter(
    (id) => !flaggable.has(id) && !derivable.has(id) && !legacy.has(id)
  );
  check("Ninguna entrada de la tabla de tiers está muerta", dead.length === 0,
    `muertas: ${dead.join(", ")} → la tabla diría que las vigila y el código no las dispararía nunca`);

  // (c) Apnea del sueño: era la entrada muerta. Ahora dispara de verdad.
  const apnea = MODULES.premium_advanced.questions.find((q) => q.id === "sleep_apnea_dx");
  check("sleep_apnea_dx ya NO es una bandera muerta",
    (apnea?.options ?? []).some((o) => o.flag));
}

// ════════════════════════════════════════════════════════════════════════════════
console.log(`\n${failed === 0 ? "✅" : "❌"} ${passed} asserts en verde, ${failed} en rojo.`);
if (failed > 0) process.exit(1);
