/**
 * TANDA 1 — recetas que cierran los huecos MEDIDOS del catálogo.
 *
 * ⚠️ BORRADOR pendiente de RATIFICACIÓN MÉDICA / NUTRICIONAL. Los macros son estimaciones
 * de porción media basadas en tablas de composición estándar; el médico o nutricionista
 * los revisa antes de que lleguen a una persona (artefacto `plan_templates` en
 * lib/clinical_approval.ts).
 *
 * ────────────────────────────────────────────────────────────────────────────────
 * POR QUÉ ESTAS 12 Y NO OTRAS
 *
 * Se midió el catálogo (21 recetas) contra cada restricción real. El resultado:
 *
 *   Vegano + presupuesto bajo  →  0 desayunos · 0 almuerzos · 0 cenas · 0 snacks
 *
 * **Cero. En las cuatro comidas.** A esa persona el motor le relajaba los filtros y le
 * servía carne o comida que no puede pagar. No era un error del código: no había nada
 * que ofrecerle.
 *
 * LA PALANCA: una receta **vegana y económica** llena CINCO casillas a la vez —
 * vegana, vegetariana, sin huevo, sin lácteos y presupuesto bajo. Por eso todas las de
 * esta tanda lo son. Doce recetas cierran nueve huecos.
 *
 * ────────────────────────────────────────────────────────────────────────────────
 * REGLAS QUE CUMPLEN TODAS
 *
 * 1. **Colombianas y reales.** Fríjol, lenteja, garbanzo, arepa, plátano, yuca, papa,
 *    arroz, avena, maní, aguacate. Nada de kale ni quinoa importada: comida que se
 *    consigue en cualquier tienda de barrio y que la gente ya sabe cocinar.
 * 2. **Base de ingredientes compartida.** Se cocinan todas con el mismo mercado — es lo
 *    que hace posible una lista de compras honesta (ver modelo_cookbook_y_lista_compras.md).
 * 3. **Solo estufa.** `tools: ["stove"]` en casi todas: es la cocina que de verdad tiene
 *    la gente. Nada exige horno ni air fryer.
 * 4. **IDs inmutables.** Renombrar uno destruye, en silencio, el historial de preferencias
 *    de todos los usuarios. Nunca se cambian.
 *
 * NOTA NUTRICIONAL PARA EL MÉDICO: varias combinan **legumbre + cereal** (fríjol con
 * arroz, lentejas con arroz, garbanzo con pasta) — la complementación proteica clásica.
 * Es deliberado: en una dieta vegana económica es la forma realista de llegar a la
 * proteína objetivo sin suplementos que la persona no va a comprar.
 */

import type { MealItem } from "./library";
import type { Ingredient, ShoppingCategory } from "./types";

const ing = (
  name: string,
  quantity: number,
  unit: Ingredient["unit"],
  category: ShoppingCategory
): Ingredient => ({ name, quantity, unit, category });

export const TANDA_1: MealItem[] = [
  // ══════════════════════════ DESAYUNOS ══════════════════════════
  {
    id: "des_avena_platano_mani",
    name: "Avena con banano y maní",
    description: "Avena cocida con banano en rodajas y maní. Sin huevo, sin lácteos.",
    slot: "desayuno", kcal: 430, protein_g: 14, carbs_g: 62, fat_g: 15, prep_minutes: 8,
    tools: ["stove"], diet: "vegan", allergens: ["nuts"], proteins: ["legumes"],
    budget: "low", craving: "sweet", tags: ["económico", "vegano", "sin lácteos"],
    ingredients: [
      ing("Avena en hojuelas", 60, "g", "carbohidratos"),
      ing("Banano", 1, "unidad", "frutas_verduras"),
      ing("Almendras o maní", 25, "g", "otros"),
      ing("Agua o bebida vegetal", 200, "ml", "otros"),
    ],
  },
  {
    id: "des_arepa_frijol_aguacate",
    name: "Arepa con fríjol y aguacate",
    description: "Arepa asada con fríjol guisado y aguacate. El desayuno paisa, sin carne.",
    slot: "desayuno", kcal: 470, protein_g: 16, carbs_g: 58, fat_g: 19, prep_minutes: 12,
    tools: ["stove"], diet: "vegan", allergens: [], proteins: ["legumes"],
    budget: "low", craving: "salty", tags: ["económico", "vegano", "colombiano"],
    ingredients: [
      ing("Arepa de maíz", 1, "unidad", "carbohidratos"),
      ing("Fríjol cocido", 0.75, "taza", "proteinas"),
      ing("Aguacate", 0.5, "unidad", "frutas_verduras"),
      ing("Tomate", 0.5, "unidad", "frutas_verduras"),
    ],
  },
  {
    id: "des_batido_platano_avena_mani",
    name: "Batido de banano, avena y maní",
    description: "Rápido y sin cocinar: licuadora y listo. Sin huevo ni lácteos.",
    slot: "desayuno", kcal: 420, protein_g: 15, carbs_g: 58, fat_g: 14, prep_minutes: 3,
    tools: ["blender"], diet: "vegan", allergens: ["nuts"], proteins: ["legumes"],
    budget: "low", craving: "sweet", tags: ["económico", "vegano", "rápido"],
    ingredients: [
      ing("Banano", 1, "unidad", "frutas_verduras"),
      ing("Avena en hojuelas", 45, "g", "carbohidratos"),
      ing("Mantequilla de maní", 1, "cda", "otros"),
      ing("Bebida vegetal", 250, "ml", "otros"),
    ],
  },

  // ══════════════════════════ ALMUERZOS ══════════════════════════
  {
    id: "alm_frijol_arroz_platano",
    name: "Fríjoles con arroz y plátano maduro",
    description: "El plato de siempre, hecho bien. Legumbre + cereal: proteína completa.",
    slot: "almuerzo", kcal: 640, protein_g: 24, carbs_g: 98, fat_g: 14, prep_minutes: 25,
    tools: ["stove"], diet: "vegan", allergens: [], proteins: ["legumes"],
    budget: "low", craving: "salty", tags: ["económico", "vegano", "colombiano"],
    ingredients: [
      ing("Fríjol cocido", 1.25, "taza", "proteinas"),
      ing("Arroz blanco", 1, "taza", "carbohidratos"),
      ing("Plátano maduro", 0.5, "unidad", "carbohidratos"),
      ing("Ensalada (tomate, lechuga)", 1, "taza", "frutas_verduras"),
    ],
  },
  {
    id: "alm_lentejas_arroz_aguacate",
    name: "Lentejas guisadas con arroz y aguacate",
    description: "Lentejas con cebolla y zanahoria, arroz y aguacate. Vegano.",
    slot: "almuerzo", kcal: 610, protein_g: 23, carbs_g: 88, fat_g: 17, prep_minutes: 25,
    tools: ["stove"], diet: "vegan", allergens: [], proteins: ["legumes"],
    budget: "low", craving: "salty", tags: ["económico", "vegano"],
    ingredients: [
      ing("Lentejas cocidas", 1.25, "taza", "proteinas"),
      ing("Arroz blanco", 0.75, "taza", "carbohidratos"),
      ing("Aguacate", 0.5, "unidad", "frutas_verduras"),
      ing("Zanahoria y cebolla", 0.5, "taza", "frutas_verduras"),
    ],
  },
  {
    id: "alm_garbanzos_guisados_arroz",
    name: "Garbanzos guisados con arroz",
    description: "Garbanzos con tomate, cebolla y comino, sobre arroz. Vegano.",
    slot: "almuerzo", kcal: 600, protein_g: 22, carbs_g: 90, fat_g: 15, prep_minutes: 22,
    tools: ["stove"], diet: "vegan", allergens: [], proteins: ["legumes"],
    budget: "low", craving: "salty", tags: ["económico", "vegano"],
    ingredients: [
      ing("Garbanzos cocidos", 1.25, "taza", "proteinas"),
      ing("Arroz blanco", 0.75, "taza", "carbohidratos"),
      ing("Salsa de tomate natural", 0.5, "taza", "frutas_verduras"),
      ing("Zanahoria y cebolla", 0.5, "taza", "frutas_verduras"),
    ],
  },

  // ══════════════════════════ CENAS ══════════════════════════
  {
    id: "cen_sopa_lentejas_verduras",
    name: "Sopa de lentejas con verduras",
    description: "Sopa espesa de lentejas con zanahoria, papa y cebolla. Cena liviana.",
    slot: "cena", kcal: 480, protein_g: 22, carbs_g: 68, fat_g: 10, prep_minutes: 30,
    tools: ["stove"], diet: "vegan", allergens: [], proteins: ["legumes"],
    budget: "low", craving: "salty", tags: ["económico", "vegano", "liviano"],
    ingredients: [
      ing("Lentejas cocidas", 1.25, "taza", "proteinas"),
      ing("Papa", 120, "g", "carbohidratos"),
      ing("Zanahoria y cebolla", 1, "taza", "frutas_verduras"),
      ing("Aceite de oliva", 0.5, "cda", "otros"),
    ],
  },
  {
    id: "cen_arepa_frijol_ensalada",
    name: "Arepa rellena de fríjol con ensalada",
    description: "Arepa asada rellena de fríjol guisado, con ensalada fresca al lado.",
    slot: "cena", kcal: 520, protein_g: 20, carbs_g: 76, fat_g: 14, prep_minutes: 15,
    tools: ["stove"], diet: "vegan", allergens: [], proteins: ["legumes"],
    budget: "low", craving: "salty", tags: ["económico", "vegano", "colombiano"],
    ingredients: [
      ing("Arepa de maíz", 1.5, "unidad", "carbohidratos"),
      ing("Fríjol cocido", 1, "taza", "proteinas"),
      ing("Ensalada (tomate, lechuga)", 1.5, "taza", "frutas_verduras"),
      ing("Aguacate", 0.25, "unidad", "frutas_verduras"),
    ],
  },
  {
    id: "cen_papa_lentejas_ensalada",
    name: "Papa con guiso de lentejas y ensalada",
    description: "Papa cocida con lentejas guisadas encima. Sin gluten, vegano.",
    slot: "cena", kcal: 500, protein_g: 21, carbs_g: 78, fat_g: 10, prep_minutes: 25,
    tools: ["stove"], diet: "vegan", allergens: [], proteins: ["legumes"],
    budget: "low", craving: "salty", tags: ["económico", "vegano", "sin gluten"],
    ingredients: [
      ing("Papa", 200, "g", "carbohidratos"),
      ing("Lentejas cocidas", 1, "taza", "proteinas"),
      ing("Ensalada verde", 1.5, "taza", "frutas_verduras"),
      ing("Aceite de oliva", 0.5, "cda", "otros"),
    ],
  },
  {
    id: "cen_pasta_garbanzos_tomate",
    name: "Pasta con garbanzos y salsa de tomate",
    description: "Pasta con garbanzos salteados en salsa de tomate natural. Vegano.",
    slot: "cena", kcal: 560, protein_g: 22, carbs_g: 88, fat_g: 12, prep_minutes: 20,
    tools: ["stove"], diet: "vegan", allergens: ["gluten"], proteins: ["legumes"],
    budget: "low", craving: "salty", tags: ["económico", "vegano"],
    ingredients: [
      ing("Pasta integral", 80, "g", "carbohidratos"),
      ing("Garbanzos cocidos", 1, "taza", "proteinas"),
      ing("Salsa de tomate natural", 0.75, "taza", "frutas_verduras"),
      ing("Verduras (calabacín, pimentón)", 1, "taza", "frutas_verduras"),
    ],
  },

  // ══════════════════════════ SNACKS ══════════════════════════
  {
    id: "snk_banano_mani",
    name: "Banano con mantequilla de maní",
    description: "Dos ingredientes, cero cocina. Vegano y sin lácteos.",
    slot: "snack", kcal: 240, protein_g: 7, carbs_g: 30, fat_g: 11, prep_minutes: 1,
    tools: ["none"], diet: "vegan", allergens: ["nuts"], proteins: ["legumes"],
    budget: "low", craving: "sweet", tags: ["económico", "vegano", "sin cocina"],
    ingredients: [
      ing("Banano", 1, "unidad", "frutas_verduras"),
      ing("Mantequilla de maní", 1, "cda", "otros"),
    ],
  },
  {
    id: "snk_arepa_aguacate",
    name: "Mini arepa con aguacate",
    description: "Arepa pequeña asada con aguacate y sal. Vegano.",
    slot: "snack", kcal: 230, protein_g: 5, carbs_g: 28, fat_g: 11, prep_minutes: 8,
    tools: ["stove"], diet: "vegan", allergens: [], proteins: ["legumes"],
    budget: "low", craving: "salty", tags: ["económico", "vegano", "colombiano"],
    ingredients: [
      ing("Arepa de maíz", 1, "unidad", "carbohidratos"),
      ing("Aguacate", 0.5, "unidad", "frutas_verduras"),
    ],
  },
];
