/**
 * LISTA DE COMPRAS — que se pueda llevar al supermercado.
 *
 * Cocinar y comprar hablan idiomas distintos, y la lista estaba escrita en el de la cocina:
 *
 *   ❌ "Arroz cocido: 7 tazas"          → en la tienda se compra arroz CRUDO, en bolsa.
 *   ❌ "Pechuga de pollo: 2.440 g"      → se vende en bandejas de 500 g.
 *   ❌ "Aceite de oliva: 9 cucharadas"  → nadie compra cucharadas: tienes una botella.
 *   ❌ "Verduras para asar: 12,5 tazas" → eso no es un producto. No se puede comprar.
 *
 * Una lista que no se puede usar es PEOR que no dar lista: promete ayuda y entrega trabajo.
 *
 * El error más caro de todos era el crudo/cocido: una taza de arroz cocido son ~55 g de arroz
 * crudo. Tratar la taza como si fueran 150 g habría hecho comprar el TRIPLE de arroz, cada
 * semana, a todos los usuarios.
 */

import { generateDraftPlan } from "../lib/motor/plans/generator";
import { deriveShoppingList } from "../lib/motor/plans/types";
import { PURCHASE_CATALOG, formatGrams } from "../lib/motor/plans/purchase";
import type { Answers } from "../lib/motor/questionnaires/types";

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.error(`  ✗ ${name} ${extra}`); }
}

const BASE: Answers = {
  age: "42", sex: "male", height_cm: "176", weight_kg: "92", goal: "fat_loss",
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

const listFor = (a: Answers) => deriveShoppingList(generateDraftPlan(a, 1, []).plan!);

// ---------------------------------------------------------------- 1. Idioma del supermercado
console.log("\n1. 🔴 La lista habla el idioma de la TIENDA, no el de la cocina");
{
  const l = listFor(BASE);
  const todos = [...l.items, ...l.pantry];

  check(
    "ningún renglón pide 'tazas' ni 'cucharadas'",
    !todos.some((i) => /taza|cda|cucharada/i.test(i.display)),
    todos.filter((i) => /taza|cda/i.test(i.display)).map((i) => i.display).join(" | ")
  );
  check(
    "ningún renglón dice 'verduras para asar' ni nada que no se pueda comprar",
    !todos.some((i) => /^verduras (para|salteadas|variadas)/i.test(i.name)),
    todos.map((i) => i.name).join(" | ")
  );
  check("todo renglón trae una cantidad legible", todos.every((i) => i.display.trim().length > 0));
}

// ---------------------------------------------------------------- 2. Crudo vs cocido
console.log("\n2. 🔴 Se compra CRUDO lo que se cocina (el error que triplicaba el arroz)");
{
  check("el arroz sabe que se compra crudo", PURCHASE_CATALOG["Arroz cocido"].gramsPerRecipeUnit <= 70,
    `= ${PURCHASE_CATALOG["Arroz cocido"].gramsPerRecipeUnit} g por taza cocida`);
  check("el fríjol también", PURCHASE_CATALOG["Fríjol cocido"].gramsPerRecipeUnit <= 70);
  check("y lo dice en la nota", (PURCHASE_CATALOG["Arroz cocido"].note ?? "").includes("CRUDO"));

  // El pollo ya viene en gramos: no debe re-convertirse.
  check("el pollo (que ya viene en g) no se multiplica por error",
    PURCHASE_CATALOG["Pechuga de pollo"].gramsPerRecipeUnit === 1);
}

// ---------------------------------------------------------------- 3. Presentaciones comerciales
console.log("\n3. Las cantidades corresponden a presentaciones reales");
{
  const l = listFor(BASE);
  const pollo = l.items.find((i) => i.name.includes("Pechuga"));
  check("el pollo viene en bandejas", !!pollo && /bandeja/.test(pollo.display), pollo?.display);
  check("y redondeado HACIA ARRIBA (nunca falta el jueves)",
    !!pollo && pollo.grams <= Number(pollo.display.match(/^([\d,]+)/)?.[1].replace(",", ".") ?? 0) * 1000,
    pollo?.display);

  const discretos = l.items.filter((i) => /unidades/.test(i.display));
  check("hay al menos un ingrediente que se pide por unidades", discretos.length > 0, l.items.map((i) => i.display).join(" | "));
  check(
    "y todas las unidades son enteras (nadie compra 3,5 aguacates)",
    discretos.every((i) => /^\d+ unidades/.test(i.display)),
    discretos.map((i) => i.display).join(" | ")
  );
}

// ---------------------------------------------------------------- 4. Líquidos en ml
console.log("\n4. Los líquidos van en ml / L, no en gramos");
{
  check('500 ml de aceite no se muestran como "500 g"', formatGrams(500, true) === "500 ml", formatGrams(500, true));
  check("1000 ml se muestran como 1 L", formatGrams(1000, true) === "1 L", formatGrams(1000, true));
  check("1500 g sólidos se muestran como 1,5 kg", formatGrams(1500) === "1,5 kg", formatGrams(1500));
}

// ---------------------------------------------------------------- 5. Despensa aparte
console.log("\n5. La despensa NO va en la compra semanal");
{
  const l = listFor(BASE);
  const nombresSemanal = l.items.map((i) => i.name);
  check("el aceite no está en la compra semanal", !nombresSemanal.some((n) => n.includes("Aceite")), nombresSemanal.join(" | "));
  check("pero sí aparece en la despensa", l.pantry.some((i) => i.name.includes("Aceite")));
  check("la lista semanal es CORTA (nadie usa una de 30 renglones)", l.items.length <= 15, `= ${l.items.length} renglones`);
}

// ---------------------------------------------------------------- 6. Nada duplicado
console.log("\n6. Un ingrediente = un renglón (se agrupa por lo que se COMPRA)");
{
  const l = listFor(BASE);
  const nombres = l.items.map((i) => i.name);
  check("ningún nombre aparece dos veces", new Set(nombres).size === nombres.length, nombres.join(" | "));

  // "Res magra" y "Res magra (posta/sobrebarriga)" son el MISMO producto en la tienda.
  check(
    "dos nombres de receta que se compran igual se suman en un solo renglón",
    PURCHASE_CATALOG["Res magra"].display === PURCHASE_CATALOG["Res magra (posta/sobrebarriga)"].display
  );
  check(
    'y las "verduras" genéricas también se unifican',
    PURCHASE_CATALOG["Verduras para asar"].display === PURCHASE_CATALOG["Verduras salteadas"].display
  );
}

// ---------------------------------------------------------------- 7. Honestidad
console.log("\n7. La lista es honesta sobre lo que cubre");
{
  const l = listFor(BASE);
  check("advierte que cubre la opción A", l.disclaimer.includes("opción A"));
  check("y que redondea hacia arriba", /sobre|falte/.test(l.disclaimer));
}

// ---------------------------------------------------------------- 8. Robustez
console.log("\n8. No se rompe con perfiles distintos");
{
  for (const [label, a] of [
    ["vegetariana, presupuesto ajustado", { ...BASE, sex: "female", weight_kg: "62", restrictions: ["vegetarian"], budget: "low", tools: ["stove"] }],
    ["IMC alto", { ...BASE, weight_kg: "115" }],
    ["5 comidas al día", { ...BASE, meals_per_day: "5" }],
  ] as [string, Answers][]) {
    const l = listFor(a);
    check(`${label}: genera una lista con renglones válidos`,
      l.items.length > 0 && l.items.every((i) => i.display.length > 0 && i.grams > 0),
      `${l.items.length} renglones`);
  }
}

console.log(`\n${passed} pasaron, ${failed} fallaron\n`);
process.exit(failed > 0 ? 1 : 0);
