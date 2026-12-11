/**
 * AJUSTE SEMANAL — la promesa central del producto.
 *
 * Estas reglas son CLÍNICAS, no de ingeniería: si alguien las rompe sin darse cuenta,
 * el resultado es una persona real comiendo de menos. Por eso están congeladas aquí.
 *
 * La regla que más importa, y la que un "optimizador" rompería primero:
 *
 *   👉 SI EL USUARIO NO CUMPLIÓ EL PLAN, NO SE LE RECORTA NI UNA CALORÍA.
 *
 * Recortarle calorías a quien ya no está cumpliendo es la forma más rápida de que
 * abandone —y en alguien con una relación difícil con la comida, es peligroso—. Un
 * déficit solo se profundiza cuando la persona SÍ cumplió y aun así el peso no se movió.
 * Cualquier otra cosa es castigar a alguien por no poder, y llamarlo "algoritmo".
 */

import { computeAdjustment, type CheckinRecord, type Adjustment } from "../lib/motor/plans/adjust";
import { generateDraftPlan, applyAdjustment } from "../lib/motor/plans/generator";
import { computeTargets } from "../lib/motor/engine/nutrition";
import type { Answers } from "../lib/motor/questionnaires/types";

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.error(`  ✗ ${name} ${extra}`); }
}

const INTAKE: Answers = {
  age: "40", sex: "male", height_cm: "175", weight_kg: "95", city: "Bogotá",
  goal: "fat_loss", meals_per_day: "3", breakfast: "yes", fasting: "no", meals_out: "0-2",
  fav_foods: "arepa", disliked_foods: "ninguno", cravings: "salty", variety_pref: "variety",
  proteins_pref: ["chicken"], carbs_pref: ["rice"], fats_pref: ["avocado"],
  allergies: ["none"], restrictions: ["none"],
  budget: "high", cook_time: "mid", cook_skill: "medium",
  tools: ["stove", "oven", "airfryer", "microwave", "blender"],
  binge: "never", experience: "some", injuries: "ninguna", current_pain: "no",
  place: "gym", equipment: ["full_gym"], days_per_week: "4", session_time: "45",
  training_goal: "fat", enjoy: ["weights"], avoid_exercises: "ninguno", free_weights: "comfortable",
  sleep_hours: "7", steps: "medium", conditions: ["none"], symptoms: ["none"],
  weight_attempts: "none", glp1_history: "never", pregnant: "no", chest_pain: "no",
};

// 🔴 ESCALA 1–10: la del formulario y la base (migración 006). Los tests estaban escritos
// en 1–5 — el mismo error que tenía adjust.ts. Un check-in "normal-bueno" es 8/8/7.
const ci = (o: Partial<CheckinRecord>): CheckinRecord => ({
  week_number: 1, adherence_nutrition: 8, adherence_training: 8, energy: 7,
  weight_kg: 95, details: {}, created_at: new Date().toISOString(), ...o,
});

// ---------------------------------------------------------------- 1. LA REGLA QUE MANDA
console.log("\n1. 🔴 Si NO cumplió, NO se le recortan calorías");
{
  // Cumplió mal (2/10) y el peso no se movió en 3 semanas. La tentación algorítmica
  // sería recortar. Está PROHIBIDO.
  const adj = computeAdjustment(INTAKE, [
    ci({ week_number: 3, adherence_nutrition: 2, weight_kg: 95 }),
    ci({ week_number: 1, adherence_nutrition: 2, weight_kg: 95 }),
  ]);
  check("con adherencia 2/10 y peso estancado, el factor calórico es 0", adj.kcalFactor === 0, `= ${adj.kcalFactor}`);
  check(
    "y se le explica que el problema no es comer menos",
    adj.changes.some((c) => c.includes("no es pedirte comer menos")),
    adj.changes.join(" | ")
  );

  const adj1 = computeAdjustment(INTAKE, [ci({ week_number: 2, adherence_nutrition: 1, weight_kg: 96 })]);
  check("ni siquiera si SUBIÓ de peso con adherencia 1/10", adj1.kcalFactor === 0, `= ${adj1.kcalFactor}`);

  /**
   * 🔴 REGRESIÓN DEL BUG DE ESCALA (sept-2026). El formulario guarda 1–10 y los umbrales
   * razonan en 1–5. Antes de la conversión, una adherencia de 4/10 —mala— contaba como
   * "cumplió bien" (4 ≥ 4) y HABILITABA el recorte con peso estancado: la regla insignia
   * invertida. Estos asserts fijan la conversión de punta a punta.
   */
  const mala10 = computeAdjustment(INTAKE, [
    ci({ week_number: 3, adherence_nutrition: 4, weight_kg: 95 }),
    ci({ week_number: 1, adherence_nutrition: 4, weight_kg: 95 }),
  ]);
  check("adherencia 4/10 (mala) NO habilita recorte", mala10.kcalFactor === 0, `= ${mala10.kcalFactor}`);

  const media10 = computeAdjustment(INTAKE, [
    ci({ week_number: 3, adherence_nutrition: 6, weight_kg: 95 }),
    ci({ week_number: 1, adherence_nutrition: 6, weight_kg: 95 }),
  ]);
  check("adherencia 6/10 (media) tampoco recorta", media10.kcalFactor === 0, `= ${media10.kcalFactor}`);

  // 🔴 Y la adherencia DESCONOCIDA tampoco: antes `?? 5` la trataba como "cumplió bien"
  // y habilitaba el recorte con peso estancado. Desconocido no es cumplió (M10).
  const sinDato = computeAdjustment(INTAKE, [
    ci({ week_number: 3, adherence_nutrition: null, weight_kg: 95 }),
    ci({ week_number: 1, adherence_nutrition: null, weight_kg: 95 }),
  ]);
  check("sin dato de adherencia NO se recorta", sinDato.kcalFactor === 0, `= ${sinDato.kcalFactor}`);
  check("y se le pide el dato, sin castigo", sinDato.changes.some((c) => c.includes("no tenemos tu dato de adherencia")),
    sinDato.changes.join(" | "));
}

// ---------------------------------------------------------------- 2. Ajuste legítimo
console.log("\n2. Sí cumplió y aun así no se movió → ajuste fino (−5%)");
{
  const adj = computeAdjustment(INTAKE, [
    ci({ week_number: 3, adherence_nutrition: 9, weight_kg: 94.9 }),
    ci({ week_number: 1, adherence_nutrition: 9, weight_kg: 95 }),
  ]);
  check("baja un 5%, no más", adj.kcalFactor === -0.05, `= ${adj.kcalFactor}`);
  check("se lo explica como ajuste, no como castigo", adj.changes.some((c) => c.includes("no un castigo")));

  // El umbral del recorte en la escala del usuario: 7/10 es el mínimo que cuenta como
  // "cumplió bien" (7–8/10 ≡ 4/5 de la rúbrica). 6/10 ya no (probado arriba).
  const justo = computeAdjustment(INTAKE, [
    ci({ week_number: 3, adherence_nutrition: 7, weight_kg: 94.9 }),
    ci({ week_number: 1, adherence_nutrition: 7, weight_kg: 95 }),
  ]);
  check("adherencia 7/10 sí permite el ajuste fino", justo.kcalFactor === -0.05, `= ${justo.kcalFactor}`);
}

// ---------------------------------------------------------------- 3. Seguridad: pérdida rápida
console.log("\n3. 🔴 Bajar demasiado rápido SUBE las calorías (seguridad, no comodidad)");
{
  // 95 → 89 kg en 3 semanas = ~2.1%/semana. Demasiado rápido.
  const adj = computeAdjustment(INTAKE, [
    ci({ week_number: 4, adherence_nutrition: 9, weight_kg: 89 }),
    ci({ week_number: 1, adherence_nutrition: 9, weight_kg: 95 }),
  ]);
  check("el factor calórico SUBE", adj.kcalFactor > 0, `= ${adj.kcalFactor}`);
  check("y el caso queda marcado para revisión humana", adj.needs_review === true);
  check("con la razón explícita", adj.reviewReasons.some((r) => r.includes("acelerada")), adj.reviewReasons.join(" | "));
}

// ---------------------------------------------------------------- 4. El piso de seguridad no se cruza
console.log("\n4. 🔴 Ningún ajuste puede bajar del piso calórico");
{
  // Persona pequeña, con déficit, a la que el ajuste intentaría recortar más.
  const pequena: Answers = { ...INTAKE, sex: "female", height_cm: "150", weight_kg: "48", age: "60", steps: "low" };
  const adj = computeAdjustment(pequena, [
    ci({ week_number: 3, adherence_nutrition: 9, weight_kg: 47.9 }),
    ci({ week_number: 1, adherence_nutrition: 9, weight_kg: 48 }),
  ]);
  const draft = generateDraftPlan(pequena, 3, [], adj);
  const kcal = draft.plan?.targets?.kcal ?? 0;
  check("el objetivo nunca queda por debajo de 1200 kcal (mujer)", kcal >= 1200, `= ${kcal} kcal`);
  if (adj.kcalFactor < 0) {
    check("si el ajuste tocó el piso, el caso exige lectura humana", draft.needs_review === true);
  } else {
    check("(el motor ya estaba en el piso: no se recortó nada)", true);
  }
}

// ---------------------------------------------------------------- 5. El peso REAL manda
console.log("\n5. El plan se recalcula con el peso ACTUAL, no con el del formulario");
{
  const sinAjuste = generateDraftPlan(INTAKE, 1, []);
  const conPerdida = computeAdjustment(INTAKE, [ci({ week_number: 5, weight_kg: 86, adherence_nutrition: 9 })]);
  const conAjuste = generateDraftPlan(INTAKE, 6, [], conPerdida);

  const k1 = sinAjuste.plan?.targets?.kcal ?? 0;
  const k2 = conAjuste.plan?.targets?.kcal ?? 0;
  check("tras bajar 9 kg, el objetivo calórico CAMBIA", k1 !== k2, `${k1} → ${k2}`);
  check("y baja (pesa menos, gasta menos)", k2 < k1, `${k1} → ${k2}`);
  // El motor ya no habla de "tu peso actual" sino de "tu tendencia de peso": la báscula de
  // un domingo es peso + agua, y decirle "peso actual" a una lectura cruda era mentirle
  // con precisión decimal.
  check("se le cuenta al usuario", conPerdida.changes.some((c) => c.includes("tendencia de peso")), conPerdida.changes.join(" | "));
}

// ---------------------------------------------------------------- 6. La semana 2 NO es una fotocopia
console.log("\n6. 🔴 EL FALLO ORIGINAL: la semana 2 ya no es idéntica a la 1");
{
  const semana1 = generateDraftPlan(INTAKE, 1, []);
  const adj = computeAdjustment(INTAKE, [
    ci({ week_number: 1, weight_kg: 93.5, adherence_nutrition: 9, adherence_training: 9,
         details: { meals_disliked: "tilapia" } }),
  ]);
  const semana2 = generateDraftPlan(INTAKE, 2, [], adj);

  check("el contenido de la semana 2 es DISTINTO al de la 1", semana1.content_md !== semana2.content_md);
  check(
    "la semana 2 le dice QUÉ cambió y por qué",
    semana2.content_md.includes("QUÉ CAMBIÓ ESTA SEMANA"),
  );
  check(
    "la semana 1 no finge que ajustó nada",
    semana1.content_md.includes("Primera semana") || !semana1.content_md.includes("salió de TU check-in"),
  );
}

// ---------------------------------------------------------------- 7. Lo que rechazó desaparece
console.log("\n7. Lo que dijo que no le gustó, desaparece del plan siguiente");
{
  const adj = computeAdjustment(INTAKE, [
    ci({ week_number: 1, weight_kg: 94, details: { meals_disliked: "tilapia, avena" } }),
  ]);
  check("se registran las comidas rechazadas", adj.excludedMealTokens.length === 2, adj.excludedMealTokens.join(","));

  const plan = generateDraftPlan(INTAKE, 2, [], adj);
  const platos = (plan.plan?.meals ?? []).flatMap((s) => s.options.map((o) => o.name.toLowerCase()));
  check("la tilapia ya no aparece", !platos.some((p) => p.includes("tilapia")), platos.join(" | "));
  check("la avena ya no aparece", !platos.some((p) => p.includes("avena")), platos.join(" | "));

  const vacio = computeAdjustment(INTAKE, [ci({ week_number: 1, details: { meals_disliked: "ninguna" } })]);
  check('"ninguna" no excluye nada', vacio.excludedMealTokens.length === 0);
}

// ---------------------------------------------------------------- 8. Entrenamiento realista
console.log("\n8. Si no entrena, se le baja el volumen — no se le repite lo que ignora");
{
  const adj = computeAdjustment(INTAKE, [ci({ week_number: 2, adherence_training: 1, weight_kg: 95 })]);
  check("baja de 4 a 3 días", adj.trainingDaysOverride === 3, `= ${adj.trainingDaysOverride}`);
  check("sin juzgarlo", adj.changes.some((c) => c.includes("de verdad")), adj.changes.join(" | "));

  // En la escala del usuario: 4/10 de adherencia al entrenamiento (≡2/5) sí adapta el
  // volumen; 5/10 (≡3/5) ya no. Antes de la conversión, con 1–10 esto casi nunca disparaba.
  const adapta = computeAdjustment(INTAKE, [ci({ week_number: 2, adherence_training: 4, weight_kg: 95 })]);
  check("adherencia de entrenamiento 4/10 también adapta", adapta.trainingDaysOverride === 3, `= ${adapta.trainingDaysOverride}`);
  const noAdapta = computeAdjustment(INTAKE, [ci({ week_number: 2, adherence_training: 5, weight_kg: 95 })]);
  check("con 5/10 no toca los días", noAdapta.trainingDaysOverride === null, `= ${noAdapta.trainingDaysOverride}`);

  const plan = generateDraftPlan(INTAKE, 3, [], adj);
  check("el plan trae 3 sesiones, no 4", (plan.plan?.training ?? []).length === 3, `= ${(plan.plan?.training ?? []).length}`);

  const nunca = computeAdjustment({ ...INTAKE, days_per_week: "2" }, [
    ci({ week_number: 2, adherence_training: 1 }),
  ]);
  check("nunca baja de 2 días (hay un mínimo)", nunca.trainingDaysOverride === null || nunca.trainingDaysOverride >= 2);
}

// ---------------------------------------------------------------- 9. Energía baja = señal
console.log("\n9. Energía muy baja escala a revisión humana");
{
  const adj = computeAdjustment(INTAKE, [ci({ week_number: 2, energy: 1, weight_kg: 94 })]);
  check("energía 1/10 marca revisión", adj.needs_review === true);
  check("con la razón explícita", adj.reviewReasons.some((r) => r.includes("Energía muy baja")), adj.reviewReasons.join(" | "));

  // Umbral en la escala del usuario: 4/10 alerta (≡2/5); 5/10 no. Antes de la conversión,
  // la alerta de energía con datos 1–10 solo disparaba con 1–2/10: casi nunca.
  const alerta4 = computeAdjustment(INTAKE, [ci({ week_number: 2, energy: 4, weight_kg: 94 })]);
  check("energía 4/10 también alerta", alerta4.reviewReasons.some((r) => r.includes("Energía muy baja")), alerta4.reviewReasons.join(" | "));
  const sinAlerta = computeAdjustment(INTAKE, [ci({ week_number: 2, energy: 5, weight_kg: 94 })]);
  check("energía 5/10 no alerta", !sinAlerta.reviewReasons.some((r) => r.includes("Energía muy baja")), sinAlerta.reviewReasons.join(" | "));
}

// ---------------------------------------------------------------- 11. COMPOSICIÓN MOTOR + AJUSTE
console.log("\n11. 🔴 El ajuste semanal no deshace lo que el motor prometió (GLP-1, hipoglucemia)");
{
  const baseInput = {
    sex: "m" as const, age: 40, height_cm: 175, weight_kg: 95,
    activity: "moderate" as const, training_days: 4,
    goal: "fat_loss" as const, experience: "some" as const, conditions: [] as string[],
  };
  const recorte: Adjustment = {
    currentWeightKg: 95, trend: null, kcalFactor: -0.05, trainingDaysOverride: null,
    excludedMealTokens: [], changes: [], needs_review: false, reviewReasons: [],
  };
  const subida: Adjustment = { ...recorte, kcalFactor: +0.05 };

  // GLP-1 activo: el motor pone MANTENIMIENTO. El −5% semanal NO puede apilarse encima.
  const glp1Base = computeTargets({ ...baseInput, glp1_active: true });
  const glp1Ajustado = applyAdjustment(glp1Base, recorte, "m");
  check("con GLP-1 activo, el recorte semanal NO se aplica", glp1Ajustado.target_kcal === glp1Base.target_kcal,
    `${glp1Base.target_kcal} → ${glp1Ajustado.target_kcal}`);
  check("y el caso queda para lectura médica", glp1Ajustado.needs_review === true);
  const glp1Subido = applyAdjustment(glp1Base, subida, "m");
  check("la SUBIDA de seguridad sí pasa (protege, no apila)", glp1Subido.target_kcal > glp1Base.target_kcal,
    `${glp1Base.target_kcal} → ${glp1Subido.target_kcal}`);

  // Hipoglucemia aislada: techo de déficit del 10%. El −5% semanal no puede superarlo.
  const hipoBase = computeTargets({ ...baseInput, hypoglycemia_history: true });
  check("el motor declara el techo en el target", hipoBase.deficit_cap_pct === 10, `= ${hipoBase.deficit_cap_pct}`);
  const hipoAjustado = applyAdjustment(hipoBase, recorte, "m");
  const pisoTecho = Math.round(hipoBase.tdee * 0.90);
  check("el target ajustado respeta el techo del 10%", hipoAjustado.target_kcal >= pisoTecho,
    `${hipoAjustado.target_kcal} vs piso ${pisoTecho}`);
  check("con constancia explícita para el humano", hipoAjustado.review_reasons.some((r) => r.includes("techo de déficit")),
    hipoAjustado.review_reasons.join(" | "));

  // Sin condiciones especiales, el recorte del 5% funciona igual que siempre.
  const normal = computeTargets(baseInput);
  const normalAjustado = applyAdjustment(normal, recorte, "m");
  check("sin GLP-1 ni hipoglucemia, el −5% se aplica normal",
    normalAjustado.target_kcal === Math.round(normal.target_kcal * 0.95),
    `${normal.target_kcal} → ${normalAjustado.target_kcal}`);
}

// ---------------------------------------------------------------- 12. ENTRADA CORRUPTA
console.log("\n12. 🔴 Datos corruptos no desactivan pisos en silencio");
{
  const base = {
    age: 40, height_cm: 175, weight_kg: 95,
    activity: "moderate" as const, training_days: 4,
    goal: "fat_loss" as const, experience: "some" as const, conditions: [] as string[],
  };
  // Sexo inválido (p. ej. "male" del intake en inglés sin mapear): antes KCAL_FLOOR[sex]
  // era undefined y el piso de seguridad quedaba DESACTIVADO sin señal alguna.
  const sexoInvalido = computeTargets({ ...base, sex: "male" as never });
  check("sexo inválido no produce NaN", Number.isFinite(sexoInvalido.target_kcal), `= ${sexoInvalido.target_kcal}`);
  check("y queda marcado para revisión", sexoInvalido.needs_review === true);

  // Edad NaN: antes apagaba la bandera etaria y propagaba NaN hasta el plan.
  const edadNaN = computeTargets({ ...base, sex: "m", age: Number.NaN });
  check("edad NaN no produce un plan con NaN kcal", Number.isFinite(edadNaN.target_kcal), `= ${edadNaN.target_kcal}`);
  check("el objetivo cae al piso de seguridad, no a un número inventado", edadNaN.target_kcal >= 1200);
  check("bloqueado para publicación sin humano", edadNaN.needs_review === true &&
    edadNaN.review_reasons.some((r) => r.includes("NO PUBLICAR")), edadNaN.review_reasons.join(" | "));
}

// ---------------------------------------------------------------- 10. Sin check-ins, no inventa
console.log("\n10. Sin check-ins, el ajuste no inventa nada");
{
  const adj = computeAdjustment(INTAKE, []);
  check("factor calórico 0", adj.kcalFactor === 0);
  check("sin cambios que anunciar", adj.changes.length === 0);
  check("sin exclusiones", adj.excludedMealTokens.length === 0);
  check("no marca revisión sin motivo", adj.needs_review === false);
}

console.log(`\n${passed} pasaron, ${failed} fallaron\n`);
process.exit(failed > 0 ? 1 : 0);
