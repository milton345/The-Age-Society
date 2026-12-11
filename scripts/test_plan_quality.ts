/**
 * CALIDAD DEL PLAN — que el producto no le falte al respeto al usuario.
 *
 * El guardrail clínico (test_guardrail.ts) prueba que el plan sea SEGURO.
 * Esto prueba que el plan sea CREÍBLE. Son cosas distintas y las dos hunden una beta.
 *
 * Los cuatro fallos que estos tests congelan (todos encontrados leyendo planes reales):
 *
 *  1. El plan ignoraba los alimentos rechazados cuando se escribían por CATEGORÍA.
 *     Alguien escribía "pescado" y recibía "Tilapia con ensalada y yuca", porque la
 *     palabra "pescado" no aparece en el nombre del plato. El intake EXIGE esa respuesta
 *     y promete usarla. Preguntar y luego ignorar destruye más confianza que no preguntar.
 *
 *  2. Porciones imposibles: "Huevos 4.25 u", "Arepa 1.25 u". Nadie cocina 4,25 huevos.
 *     La precisión decimal en una unidad discreta no es rigor: es falta de criterio.
 *
 *  3. El documento se contradecía: prometía "3 opciones equivalentes" y a una usuaria
 *     vegetariana con presupuesto ajustado le entregaba UNA por comida.
 *
 *  4. Con 3 sesiones de cuerpo completo, entrenaba lunes, martes y miércoles — y luego
 *     cuatro días sin nada. Peor recuperación por el mismo esfuerzo.
 */

import { generateDraftPlan } from "../lib/motor/plans/generator";
import type { Answers } from "../lib/motor/questionnaires/types";

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.error(`  ✗ ${name} ${extra}`); }
}

const BASE: Answers = {
  age: "40", sex: "male", height_cm: "175", weight_kg: "88", city: "Bogotá",
  goal: "fat_loss", meals_per_day: "3", breakfast: "yes", fasting: "no", meals_out: "0-2",
  fav_foods: "arepa", disliked_foods: "ninguno", cravings: "salty", variety_pref: "variety",
  proteins_pref: ["chicken", "eggs"], carbs_pref: ["rice"], fats_pref: ["avocado"],
  allergies: ["none"], restrictions: ["none"],
  budget: "high", cook_time: "mid", cook_skill: "medium",
  tools: ["stove", "oven", "airfryer", "microwave", "blender"],
  binge: "never", experience: "some", injuries: "ninguna", current_pain: "no",
  place: "gym", equipment: ["full_gym"], days_per_week: "3", session_time: "45",
  training_goal: "fat", enjoy: ["weights"], avoid_exercises: "ninguno", free_weights: "comfortable",
  sleep_hours: "7", conditions: ["none"], symptoms: ["none"],
  weight_attempts: "none", glp1_history: "never", pregnant: "no", chest_pain: "no",
};

const plate = (a: Answers) => {
  const d = generateDraftPlan(a, 1, []);
  return (d.plan?.meals ?? []).flatMap((s) =>
    s.options.map((o) => (o.name + " " + o.ingredients.map((i) => i.name).join(" ")).toLowerCase())
  );
};

// ---------------------------------------------------------------- 1. Alimentos rechazados
console.log("\n1. El plan RESPETA lo que el usuario dijo que no quiere comer");
{
  const sinPescado = plate({ ...BASE, disliked_foods: "pescado" });
  check(
    'quien escribe "pescado" NO recibe tilapia (la categoría mapea a la especie)',
    !sinPescado.some((p) => p.includes("tilapia") || p.includes("atún") || p.includes("atun")),
    sinPescado.filter((p) => p.includes("tilapia")).join(" | ")
  );

  const sinPollo = plate({ ...BASE, disliked_foods: "pollo" });
  check('quien escribe "pollo" no recibe pechuga de pollo', !sinPollo.some((p) => p.includes("pollo")));

  const sinLacteos = plate({ ...BASE, disliked_foods: "lácteos" });
  check(
    'quien escribe "lácteos" (CON tilde) no recibe queso ni leche',
    !sinLacteos.some((p) => p.includes("queso campesino") || p.includes("yogur"))
  );

  const sinBrocoli = plate({ ...BASE, disliked_foods: "brocoli" });
  check(
    'quien escribe "brocoli" SIN tilde tampoco recibe brócoli (normalización)',
    !sinBrocoli.some((p) => p.includes("brócoli") || p.includes("brocoli"))
  );

  const conTodo = plate({ ...BASE, disliked_foods: "ninguno" });
  check('quien escribe "ninguno" recibe un plan normal (no se filtra todo)', conTodo.length >= 3, `${conTodo.length} opciones`);
}

// ---------------------------------------------------------------- 2. Porciones cocinables
console.log("\n2. Las porciones se pueden cocinar de verdad");
{
  for (const peso of ["60", "88", "115"]) {
    const d = generateDraftPlan({ ...BASE, weight_kg: peso }, 1, []);
    const discretas = (d.plan?.meals ?? []).flatMap((s) =>
      s.options.flatMap((o) => o.ingredients.filter((i) => i.unit === "unidad"))
    );
    const absurdas = discretas.filter((i) => {
      const q = i.quantity;
      if (q >= 2) return !Number.isInteger(q);         // desde 2: enteras
      return Math.abs(q * 2 - Math.round(q * 2)) > 1e-9; // debajo de 2: medias
    });
    check(
      `a ${peso} kg no hay porciones imposibles (tipo "4.25 huevos")`,
      absurdas.length === 0,
      absurdas.map((i) => `${i.name} ${i.quantity}`).join(", ")
    );
    check(`a ${peso} kg ninguna cantidad discreta es 0`, discretas.every((i) => i.quantity >= 0.5));
  }
}

// ---------------------------------------------------------------- 3. El documento no miente
console.log("\n3. El plan no promete más opciones de las que entrega");
{
  // Vegetariana + presupuesto ajustado: el caso donde el catálogo da poco.
  const restringida: Answers = {
    ...BASE, sex: "female", weight_kg: "65", restrictions: ["vegetarian"], budget: "low",
    tools: ["stove"], proteins_pref: ["eggs", "legumes"],
  };
  const d = generateDraftPlan(restringida, 1, []);
  const minOpc = Math.min(...(d.plan?.meals ?? []).map((s) => s.options.length));
  const md = d.content_md;

  if (minOpc >= 3) {
    check("con 3+ opciones, el texto dice 3", md.includes("3 opciones equivalentes"));
  } else if (minOpc === 2) {
    check("con 2 opciones, el texto dice 2 (no 3)", md.includes("2 opciones equivalentes") && !md.includes("3 opciones"));
  } else {
    check(
      "con 1 opción, el texto NO promete 3 y lo explica con honestidad",
      !md.includes("3 opciones equivalentes") && md.includes("una sola opción"),
      md.split("\n").find((l) => l.includes("opci")) ?? ""
    );
  }
  check("una vegetariana NUNCA recibe carne", !plate(restringida).some((p) => p.includes("pollo") || p.includes("res ") || p.includes("tilapia")));
}

// ---------------------------------------------------------------- 4. Descanso entre sesiones
console.log("\n4. Los días de entrenamiento dejan descanso entre medio");
{
  const ORDEN = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
  for (const dias of ["2", "3"]) {
    const d = generateDraftPlan({ ...BASE, days_per_week: dias }, 1, []);
    const idx = (d.plan?.training ?? []).map((t) => ORDEN.indexOf(t.day));
    let consecutivos = 0;
    for (let i = 1; i < idx.length; i++) if (idx[i] - idx[i - 1] === 1) consecutivos++;
    check(
      `con ${dias} sesiones de cuerpo completo, ninguna cae en días consecutivos`,
      consecutivos === 0,
      (d.plan?.training ?? []).map((t) => t.day).join(" → ")
    );
  }
  const d3 = generateDraftPlan({ ...BASE, days_per_week: "3" }, 1, []);
  check(
    "3 sesiones → Lunes / Miércoles / Viernes",
    (d3.plan?.training ?? []).map((t) => t.day).join(",") === "Lunes,Miércoles,Viernes",
    (d3.plan?.training ?? []).map((t) => t.day).join(",")
  );
}

// ════════════════════════════════════════════════════════════════════════════════
// LA PROTEÍNA NO PUEDE FALLAR EN SILENCIO
//
// El motor cuadraba las calorías y se quedaba corto de proteína sin decir nada. En un
// déficit, la proteína es lo que protege el músculo: un plan que cumple kcal y falla
// proteína hace que la persona adelgace perdiendo lo que no debía perder.
//
// Estas pruebas NO exigen que el techo llegue al objetivo — eso depende de una decisión
// clínica pendiente (ver 03_LEGAL_CLINICAL/auditoria_proteina.md, artefacto `protein_basis`).
// Exigen algo más importante: que **cuando no llegue, el plan lo diga y pase por un humano.**
// ════════════════════════════════════════════════════════════════════════════════
console.log("\n🔴 La brecha de proteína se declara, nunca se esconde");
{
  const perfiles: [string, Partial<Answers>][] = [
    ["vegana · presupuesto bajo", { restrictions: ["vegan"], budget: "low", tools: ["stove"] }],
    ["vegetariana · presupuesto bajo", { restrictions: ["vegetarian"], budget: "low", tools: ["stove"] }],
    ["omnívora · presupuesto bajo", { restrictions: ["none"], budget: "low", tools: ["stove"] }],
    ["obesidad · 120 kg", { sex: "male", weight_kg: "120", height_cm: "175", restrictions: ["none"], budget: "medium" }],
  ];

  for (const [label, patch] of perfiles) {
    const r = generateDraftPlan({ ...BASE, ...patch } as Answers, 1, []);
    const plan = r.plan;
    if (!plan) { check(`${label}: genera plan`, false); continue; }

    const techo = plan.meals.reduce(
      (s, slot) => s + Math.max(0, ...slot.options.map((o) => o.protein_g)), 0);
    const pct = Math.round((techo / plan.targets.protein_g) * 100);
    const loDice = r.review_reasons.some((x) => /proteína/i.test(x));

    // La propiedad de seguridad: llegar O avisar. Nunca callar.
    check(
      `${label}: llega al objetivo de proteína, o lo declara para revisión humana (${pct}%)`,
      pct >= 85 || loDice,
      `techo ${techo}g / obj ${plan.targets.protein_g}g y NO lo reportó`
    );
  }

  // Regresión: el catálogo llegó a tener CERO opciones veganas económicas en las 4 comidas.
  const vegana = generateDraftPlan(
    { ...BASE, restrictions: ["vegan"], budget: "low", tools: ["stove"] } as Answers, 1, []);
  for (const slot of vegana.plan!.meals) {
    check(
      `vegana económica: ${slot.slot} tiene opciones reales (no una lista vacía)`,
      slot.options.length >= 2,
      `${slot.options.length} opciones`
    );
  }
}

// ───────────────────────────────────── Restricciones que se preguntan, SE HONRAN
console.log("\n★ Lo que se pregunta se honra: restricción religiosa y bajo-en-carbohidratos");
{
  /**
   * 🔴 Hasta 01-sep ambas opciones se preguntaban y se IGNORABAN: quien marcaba
   * restricción religiosa ("no como cerdo") podía recibir cerdo, y el low-carb recibía la
   * distribución estándar sin ninguna nota. Dato sensible sin finalidad (Ley 1581) y una
   * falta de respeto. Estos asserts fijan el arreglo.
   */
  const sinCerdo = generateDraftPlan(
    { ...BASE, restrictions: ["religious"], restrictions_religious_detail: "cerdo" } as Answers, 1, []);
  const platos = (sinCerdo.plan?.meals ?? []).flatMap((s) => s.options.map((o) => o.name.toLowerCase()));
  check("con restricción religiosa 'cerdo', ningún plato lo contiene",
    !platos.some((p) => p.includes("cerdo") || p.includes("chicharr") || p.includes("lomo de cerdo")),
    platos.filter((p) => p.includes("cerdo")).join(" | "));

  const lowCarb = generateDraftPlan({ ...BASE, restrictions: ["low_carb"] } as Answers, 1, []);
  check("low-carb marca el plan para ajuste humano (no finge serlo)",
    lowCarb.review_reasons.some((r) => r.includes("BAJO EN CARBOHIDRATOS")),
    lowCarb.review_reasons.join(" | "));
  check("y por tanto exige revisión antes de publicar", lowCarb.needs_review === true);
}

console.log(`\n${passed} pasaron, ${failed} fallaron\n`);
process.exit(failed > 0 ? 1 : 0);
