/**
 * FASES 6-7 — Estructura del plan semanal inteligente (preparación).
 * Aún no hay motor de generación: estos tipos definen el contrato que usarán
 * el generador (IA + aprobación humana), el render en dashboard, el PDF
 * semanal y la lista de compras. Se persisten en user_plans.plan_data (jsonb).
 */

/** Una opción de comida. Por cada comida se ofrecen ~3 opciones equivalentes. */
export type MealOption = {
  id: string;
  name: string;               // "Bowl de pollo teriyaki"
  description?: string;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  prep_minutes: number;
  tools?: string[];           // ["airfryer"] — debe respetar intake nutrition.tools
  ingredients: Ingredient[];
  steps?: string[];
  tags?: string[];            // ["rápido", "económico", "dulce"]
};

import { purchaseFor, formatGrams, type PurchaseInfo } from "./purchase";

export type Ingredient = {
  name: string;               // "Pechuga de pollo"
  quantity: number;
  unit: "g" | "ml" | "unidad" | "cda" | "taza";
  category: ShoppingCategory; // para agrupar la lista de compras
};

export type ShoppingCategory =
  | "proteinas" | "carbohidratos" | "frutas_verduras"
  | "lacteos" | "grasas" | "despensa" | "otros";

/** Una comida del día con sus opciones equivalentes (A/B/C). */
export type MealSlot = {
  slot: "desayuno" | "almuerzo" | "cena" | "snack";
  time_hint?: string;         // "7:00–9:00"
  options: MealOption[];      // ~3, equivalentes en kcal/proteína (±10%)
};

export type TrainingDay = {
  day: string;                // "Lunes"
  focus: string;              // "Tren inferior + core"
  duration_minutes: number;
  blocks: { name: string; sets?: string; notes?: string }[];
};

/** El plan semanal completo. Se publica SOLO con aprobación humana. */
export type WeeklyPlan = {
  week: number;
  targets: { kcal: number; protein_g: number; steps?: number };
  meals: MealSlot[];          // un slot por comida del día
  training: TrainingDay[];
  habits?: string[];          // 1-3 hábitos foco de la semana
  adjustments_note?: string;  // qué cambió vs semana anterior y por qué
};

export type ShoppingItem = {
  name: string;
  display: string;
  grams: number;
  category: ShoppingCategory;
  note?: string;
};

export type ShoppingList = {
  week: number;
  items: ShoppingItem[];
  pantry: ShoppingItem[];
  disclaimer: string;
};

/**
 * Deriva la lista de compras de un plan, TRADUCIDA AL IDIOMA DEL SUPERMERCADO.
 *
 * Cocinar y comprar hablan idiomas distintos, y la lista estaba escrita en el de la cocina:
 * pedía "7 tazas de arroz cocido" (en la tienda se compra arroz CRUDO, en bolsa),
 * "2.440 g de pollo" (se vende en bandejas de 500 g) y "9 cucharadas de aceite".
 * Una lista así no se puede llevar al mercado.
 *
 * SIMPLIFICACIÓN v0: se compra para la opción A. La solución de fondo es de contenido:
 * un cookbook con base de ingredientes compartida. Ver 01_PRODUCT/modelo_cookbook_y_lista_compras.md
 */
export function deriveShoppingList(plan: WeeklyPlan): ShoppingList {
  type Acc = { grams: number; discrete: number; info: PurchaseInfo };
  const acc = new Map<string, Acc>();

  for (const slot of plan.meals) {
    const option = slot.options[0];
    if (!option) continue;
    for (const ing of option.ingredients) {
      const info = purchaseFor(ing.name, ing.unit, ing.category);
      const gramsPerUnit = ing.unit === "g" || ing.unit === "ml" ? 1 : info.gramsPerRecipeUnit;
      const grams = ing.quantity * gramsPerUnit * 7;
      const discrete = ing.unit === "unidad" ? ing.quantity * 7 : 0;

      const key = info.display;
      const prev = acc.get(key);
      if (prev) { prev.grams += grams; prev.discrete += discrete; }
      else acc.set(key, { grams, discrete, info });
    }
  }

  const toItem = (a: Acc): ShoppingItem => {
    const { info } = a;
    let display: string;

    if (a.discrete > 0 && info.gramsPerRecipeUnit > 1) {
      const uds = Math.ceil(a.discrete);
      display = info.packGrams
        ? `${uds} unidades (${Math.max(1, Math.ceil(a.grams / info.packGrams))} × ${info.packLabel})`
        : `${uds} unidades`;
    } else if (info.packGrams) {
      const packs = Math.max(1, Math.ceil(a.grams / info.packGrams));
      display = `${formatGrams(packs * info.packGrams, info.liquid)} (${packs} × ${info.packLabel})`;
    } else {
      display = formatGrams(Math.max(50, Math.ceil(a.grams / 50) * 50), info.liquid);
    }

    return { name: info.display, display, grams: Math.round(a.grams), category: info.category, note: info.note };
  };

  const entries = [...acc.values()];
  const byCategory = (x: ShoppingItem, y: ShoppingItem) => x.category.localeCompare(y.category);

  return {
    week: plan.week,
    items: entries.filter((e) => !e.info.pantry).map(toItem).sort(byCategory),
    pantry: entries.filter((e) => e.info.pantry).map(toItem).sort(byCategory),
    disclaimer:
      "Esta lista alcanza para cocinar la opción A de cada comida durante 7 días. Si eliges " +
      "otras opciones, ajusta lo que compres. Preferimos que te sobre a que te falte el jueves.",
  };
}
