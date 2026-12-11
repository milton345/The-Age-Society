/**
 * EL TEST MÁS IMPORTANTE DEL REPOSITORIO.
 *
 * Verifica el guardrail clínico: que una bandera BLOQUEANTE nunca produzca un plan
 * automático, y que la regla conservadora ("lo desconocido bloquea") se sostenga.
 *
 * Si este test se pone rojo, NO se lanza. No importa qué más esté en verde.
 *
 * Correr:
 *   npx tsc --outDir /tmp/t --module commonjs --target es2022 --moduleResolution node \
 *     --skipLibCheck scripts/test_guardrail.ts && node /tmp/t/scripts/test_guardrail.js
 */

import { tierFor, splitFlags, type PersistedFlag } from "../lib/motor/plans/red_flags";
import { generateDraftPlan } from "../lib/motor/plans/generator";
import type { Answers } from "../lib/motor/questionnaires/types";

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.error(`  ✗ ${name} ${extra}`); }
}

const flag = (question_id: string): PersistedFlag => ({
  question_id,
  label: question_id,
  answer: "sí",
  source: "clinical",
});

/** Intake sano y completo: sirve de control (debe generar plan sin problema). */
const HEALTHY: Answers = {
  age: "35",
  sex: "male",
  height_cm: "175",
  weight_kg: "85",
  goal: "fat_loss",
  activity_level: "moderate",
  equipment: "gym",
  training_days: "3",
  diet_style: "omnivore",
};

// ---------------------------------------------------------------- 1. Estratificación
console.log("\n1. Estratificación de banderas");
check("dolor de pecho es BLOQUEANTE", tierFor("chest_pain") === "blocking");
check("embarazo es BLOQUEANTE", tierFor("pregnant") === "blocking");
check("atracones (señal de TCA) es BLOQUEANTE", tierFor("binge") === "blocking");
check("GLP-1 en curso es BLOQUEANTE", tierFor("glp1_history") === "blocking");
check("condiciones dx es BLOQUEANTE", tierFor("conditions") === "blocking");
check("sueño <4h es DE ATENCIÓN (no bloquea el plan)", tierFor("sleep_hours") === "advisory");
check("ánimo bajo es DE ATENCIÓN", tierFor("symptoms") === "advisory");
check(
  "REGLA CONSERVADORA: una bandera nueva sin clasificar BLOQUEA por defecto",
  tierFor("pregunta_que_agregue_el_medico_manana") === "blocking"
);

console.log("\n2. splitFlags separa correctamente");
{
  const { blocking, advisory } = splitFlags([flag("chest_pain"), flag("sleep_hours"), flag("sin_clasificar")]);
  check("2 bloqueantes (incluida la no clasificada)", blocking.length === 2, `= ${blocking.length}`);
  check("1 de atención", advisory.length === 1, `= ${advisory.length}`);
}

// ---------------------------------------------------------------- 3. El guardrail real
console.log("\n3. GUARDRAIL: ¿el generador respeta las banderas bloqueantes?");
{
  const control = generateDraftPlan(HEALTHY, 1, []);
  check("CONTROL — un intake sano SÍ genera plan", control.blocked === false && control.plan !== null);

  const blocked = generateDraftPlan(HEALTHY, 1, [flag("chest_pain")]);
  check("con dolor de pecho, blocked = true", blocked.blocked === true);
  check("con dolor de pecho, NO hay plan (plan === null)", blocked.plan === null);
  check("el borrador queda marcado needs_review", blocked.needs_review === true);
  check(
    "el contenido no es un plan: es un aviso de ruta médica",
    /revisi[oó]n m[eé]dica|caso a revisi/i.test(blocked.content_md),
    blocked.content_md.slice(0, 80)
  );

  const pregnant = generateDraftPlan(HEALTHY, 1, [flag("pregnant")]);
  check("embarazo bloquea igual", pregnant.blocked === true && pregnant.plan === null);

  const unknown = generateDraftPlan(HEALTHY, 1, [flag("una_bandera_que_nadie_clasifico")]);
  check(
    "una bandera SIN CLASIFICAR también bloquea (fallamos hacia lo seguro)",
    unknown.blocked === true && unknown.plan === null
  );

  const advisory = generateDraftPlan(HEALTHY, 1, [flag("sleep_hours")]);
  check("una bandera DE ATENCIÓN sí genera plan…", advisory.blocked === false && advisory.plan !== null);
  check("…pero lo marca needs_review para lectura humana", advisory.needs_review === true);

  const mixed = generateDraftPlan(HEALTHY, 1, [flag("sleep_hours"), flag("chest_pain")]);
  check(
    "si hay UNA bloqueante entre varias de atención, gana la bloqueante",
    mixed.blocked === true && mixed.plan === null
  );
}

// ---------------------------------------------------------------- 4. Menores y mayores
console.log("\n4. Edad fuera de rango (18–69)");
{
  const minor = generateDraftPlan({ ...HEALTHY, age: "16" }, 1, [flag("age")]);
  check("un menor de edad NUNCA recibe plan del motor", minor.blocked === true && minor.plan === null);
}

console.log(`\n${passed} pasaron, ${failed} fallaron`);
if (failed > 0) {
  console.error("\n🔴 GUARDRAIL CLÍNICO ROTO — NO SE LANZA.\n");
} else {
  console.log("\n🟢 Guardrail clínico intacto.\n");
}
process.exit(failed > 0 ? 1 : 0);
