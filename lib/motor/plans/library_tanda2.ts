/**
 * TANDA 2 — recetas de ALTA DENSIDAD PROTEICA.
 *
 * ⚠️ BORRADOR pendiente de RATIFICACIÓN MÉDICA / NUTRICIONAL (artefacto `plan_templates`
 * en lib/clinical_approval.ts). Los macros son estimaciones de porción media basadas en
 * tablas de composición estándar.
 *
 * ────────────────────────────────────────────────────────────────────────────────
 * POR QUÉ EXISTE ESTA TANDA
 *
 * Se midió el techo de proteína del catálogo — la suma de la MEJOR opción de cada
 * comida — contra el objetivo del motor. El resultado:
 *
 *   vegana · presupuesto bajo         63 g de 140 g objetivo   45%
 *   vegetariana · presupuesto bajo    94 g de 140 g            67%
 *   omnívora · presupuesto bajo      106 g de 140 g            76%
 *   omnívora · presupuesto alto      123 g de 184 g            67%
 *
 * **Ningún perfil llegaba.** No era un problema vegano: era el catálogo entero.
 * Y el motor no fallaba ruidosamente — cuadraba las calorías y **se quedaba corto de
 * proteína en silencio.** En un déficit, la proteína es justo lo que protege el músculo:
 * un plan que cumple kcal y falla proteína hace que la persona baje de peso perdiendo
 * lo que no debía perder.
 *
 * ────────────────────────────────────────────────────────────────────────────────
 * DÓNDE ESTABA EL HUECO
 *
 * No en el almuerzo (40–46 g: bien). Estaba en las puntas:
 *
 *   desayuno   mejor opción 23–27 g   → debería dar 30–35 g
 *   snack      mejor opción  6–21 g   → el snack era casi puro carbohidrato
 *
 * Por eso esta tanda es **6 desayunos y snacks contra 4 platos fuertes**: se arregla
 * donde está roto, no donde ya funcionaba.
 *
 * ────────────────────────────────────────────────────────────────────────────────
 * LA PALANCA VEGANA: CARNE DE SOYA TEXTURIZADA
 *
 * ~50 g de proteína por cada 100 g en seco, y cuesta una fracción de la carne en
 * cualquier tienda de barrio colombiana. Es el único ingrediente que le permite a una
 * dieta vegana económica llegar al objetivo **sin suplementos que la persona no va a
 * comprar.** Tres de estas recetas se apoyan en ella.
 *
 * LA PALANCA OMNÍVORA: EL ATÚN Y EL HUEVO EN EL SNACK.
 * Una lata de atún son ~25 g de proteína, no se cocina y cuesta poco. El snack pasa de
 * ser el agujero del día a ser la comida que cierra la cuenta.
 *
 * ────────────────────────────────────────────────────────────────────────────────
 * ⚠️ LO QUE ESTA TANDA **NO** RESUELVE — Y ES LA PREGUNTA PARA EL MÉDICO
 *
 * El objetivo de proteína se calcula sobre el **PESO ACTUAL** (lib/engine/nutrition.ts:
 * `protein_per_kg * input.weight_kg`, 2.0 g/kg en pérdida de grasa). En un producto de
 * obesidad eso pide **240 g de proteína a una persona de 120 kg** — más de un kilo de
 * pechuga al día. La proteína escala con la masa magra, no con la grasa.
 *
 * Ampliar el catálogo sube el techo. **No arregla la fórmula.** Ver
 * 03_LEGAL_CLINICAL/auditoria_proteina.md: es una decisión clínica, no de ingeniería,
 * y está marcada como artefacto que requiere firma (`protein_basis`).
 *
 * ────────────────────────────────────────────────────────────────────────────────
 * IDs INMUTABLES. Renombrar uno destruye, en silencio, el historial de preferencias
 * de todos los usuarios que ya cocinaron esa receta.
 */

import type { MealItem } from "./library";
import type { Ingredient, ShoppingCategory } from "./types";

const ing = (
  name: string,
  quantity: number,
  unit: Ingredient["unit"],
  category: ShoppingCategory
): Ingredient => ({ name, quantity, unit, category });

export const TANDA_2: MealItem[] = [
  // ══════════════════════════ DESAYUNOS ══════════════════════════
  {
    id: "des_arepa_soya_guisada",
    name: "Arepa con carne de soya guisada",
    description:
      "Arepa asada con carne de soya guisada con tomate y cebolla. Sabe a desayuno paisa y tiene más proteína que uno con huevo.",
    slot: "desayuno", kcal: 450, protein_g: 30, carbs_g: 52, fat_g: 12, prep_minutes: 15,
    tools: ["stove"], diet: "vegan", allergens: [], proteins: ["legumes"],
    budget: "low", craving: "salty",
    tags: ["económico", "vegano", "alta proteína", "colombiano"],
    ingredients: [
      ing("Carne de soya texturizada", 50, "g", "proteinas"),
      ing("Arepa de maíz", 1, "unidad", "carbohidratos"),
      ing("Tomate", 1, "unidad", "frutas_verduras"),
      ing("Cebolla larga", 0.5, "unidad", "frutas_verduras"),
    ],
    steps: [
      "Hidrata la carne de soya en agua caliente 10 minutos y escúrrela bien apretándola.",
      "Sofríe cebolla y tomate picados; agrega la soya, sal, comino y color.",
      "Cocina 5 minutos más y sirve sobre la arepa asada.",
    ],
  },
  {
    id: "des_huevos_arepa_queso",
    name: "Huevos pericos con arepa y queso",
    description: "Tres huevos con tomate y cebolla, arepa y una tajada de queso campesino.",
    slot: "desayuno", kcal: 520, protein_g: 34, carbs_g: 38, fat_g: 25, prep_minutes: 12,
    tools: ["stove"], diet: "vegetarian", allergens: ["eggs", "lactose"], proteins: ["eggs", "dairy"],
    budget: "low", craving: "salty",
    tags: ["económico", "alta proteína", "colombiano"],
    ingredients: [
      ing("Huevos", 3, "unidad", "proteinas"),
      ing("Arepa de maíz", 1, "unidad", "carbohidratos"),
      ing("Queso campesino", 40, "g", "proteinas"),
      ing("Tomate", 1, "unidad", "frutas_verduras"),
    ],
    steps: [
      "Sofríe tomate y cebolla picados finos.",
      "Bate los huevos, viértelos y revuelve a fuego bajo hasta que cuajen.",
      "Sirve con la arepa asada y el queso encima.",
    ],
  },
  {
    id: "des_avena_soya_mani",
    name: "Avena con bebida de soya y maní",
    description:
      "La avena de siempre, cocida en bebida de soya en vez de agua. Mismo plato, el doble de proteína.",
    slot: "desayuno", kcal: 470, protein_g: 24, carbs_g: 58, fat_g: 17, prep_minutes: 8,
    tools: ["stove"], diet: "vegan", allergens: ["nuts"], proteins: ["legumes"],
    budget: "low", craving: "sweet",
    tags: ["económico", "vegano", "alta proteína", "sin lácteos"],
    ingredients: [
      ing("Avena en hojuelas", 60, "g", "carbohidratos"),
      ing("Bebida de soya", 300, "ml", "proteinas"),
      ing("Mantequilla de maní", 1.5, "cda", "otros"),
      ing("Banano", 1, "unidad", "frutas_verduras"),
    ],
    steps: [
      "Cocina la avena en la bebida de soya a fuego bajo, revolviendo, 5 minutos.",
      "Retira, agrega la mantequilla de maní y revuelve hasta disolverla.",
      "Sirve con el banano en rodajas.",
    ],
  },

  // ══════════════════════════ ALMUERZOS ══════════════════════════
  {
    id: "alm_soya_arroz_frijol",
    name: "Carne de soya guisada con arroz y fríjol",
    description:
      "El plato corriente colombiano, hecho con carne de soya. Es el almuerzo vegano con más proteína del catálogo.",
    slot: "almuerzo", kcal: 680, protein_g: 42, carbs_g: 92, fat_g: 15, prep_minutes: 25,
    tools: ["stove"], diet: "vegan", allergens: [], proteins: ["legumes"],
    budget: "low", craving: "salty",
    tags: ["económico", "vegano", "alta proteína", "colombiano"],
    ingredients: [
      ing("Carne de soya texturizada", 60, "g", "proteinas"),
      ing("Arroz blanco", 1, "taza", "carbohidratos"),
      ing("Fríjol cocido", 0.75, "taza", "proteinas"),
      ing("Ensalada (tomate, lechuga)", 1, "taza", "frutas_verduras"),
    ],
    steps: [
      "Hidrata la carne de soya 10 minutos en agua caliente y escúrrela apretándola bien.",
      "Guísala con cebolla, tomate, ajo, comino y color hasta que dore.",
      "Sirve con el arroz, el fríjol y la ensalada.",
    ],
  },
  {
    id: "alm_pollo_lentejas_arroz",
    name: "Pollo a la plancha con lentejas y arroz",
    description: "Pechuga a la plancha sobre lentejas guisadas. Proteína animal y vegetal en el mismo plato.",
    slot: "almuerzo", kcal: 700, protein_g: 58, carbs_g: 76, fat_g: 16, prep_minutes: 25,
    tools: ["stove"], diet: "omnivore", allergens: [], proteins: ["chicken", "legumes"],
    budget: "medium", craving: "salty",
    tags: ["alta proteína", "colombiano"],
    ingredients: [
      ing("Pechuga de pollo", 200, "g", "proteinas"),
      ing("Lentejas cocidas", 0.75, "taza", "proteinas"),
      ing("Arroz blanco", 0.75, "taza", "carbohidratos"),
      ing("Ensalada verde", 1, "taza", "frutas_verduras"),
    ],
    steps: [
      "Sazona la pechuga con sal, pimienta y limón; ásala a la plancha 6 minutos por lado.",
      "Calienta las lentejas guisadas con cebolla y zanahoria.",
      "Sirve el pollo sobre las lentejas, con arroz y ensalada.",
    ],
  },

  // ══════════════════════════ CENAS ══════════════════════════
  {
    id: "cen_soya_verduras_arepa",
    name: "Carne de soya salteada con verduras y arepa",
    description: "Salteado rápido de carne de soya con verduras, con arepa al lado. Cena vegana con proteína de verdad.",
    slot: "cena", kcal: 500, protein_g: 32, carbs_g: 58, fat_g: 14, prep_minutes: 18,
    tools: ["stove"], diet: "vegan", allergens: [], proteins: ["legumes"],
    budget: "low", craving: "salty",
    tags: ["económico", "vegano", "alta proteína"],
    ingredients: [
      ing("Carne de soya texturizada", 55, "g", "proteinas"),
      ing("Arepa de maíz", 1, "unidad", "carbohidratos"),
      ing("Verduras (calabacín, pimentón)", 1.5, "taza", "frutas_verduras"),
      ing("Aceite de oliva", 0.5, "cda", "otros"),
    ],
    steps: [
      "Hidrata y escurre la carne de soya.",
      "Saltea las verduras a fuego alto 4 minutos; agrega la soya, salsa de soya y ajo.",
      "Sirve con la arepa asada.",
    ],
  },
  {
    id: "cen_tortilla_atun_ensalada",
    name: "Tortilla de atún con ensalada",
    description: "Dos huevos con una lata de atún, a la sartén. Diez minutos, casi 40 g de proteína.",
    slot: "cena", kcal: 440, protein_g: 40, carbs_g: 20, fat_g: 22, prep_minutes: 10,
    tools: ["stove"], diet: "omnivore", allergens: ["eggs", "seafood"], proteins: ["eggs", "fish"],
    budget: "low", craving: "salty",
    tags: ["económico", "alta proteína", "rápido"],
    ingredients: [
      ing("Huevos", 2, "unidad", "proteinas"),
      ing("Atún en lata (en agua)", 1, "unidad", "proteinas"),
      ing("Ensalada verde", 1.5, "taza", "frutas_verduras"),
      ing("Aguacate", 0.25, "unidad", "frutas_verduras"),
    ],
    steps: [
      "Escurre el atún y mézclalo con los huevos batidos, cebolla picada y sal.",
      "Cuájalo en la sartén a fuego medio, 3 minutos por lado.",
      "Sirve con la ensalada y el aguacate.",
    ],
  },

  // ══════════════════════════ SNACKS ══════════════════════════
  // El snack era el agujero: la mejor opción daba 6 g (vegano) o 21 g (omnívoro).
  {
    id: "snk_atun_galletas",
    name: "Atún con galletas integrales",
    description: "Una lata de atún y cuatro galletas. Cero cocina, ~28 g de proteína, cuesta poco.",
    slot: "snack", kcal: 280, protein_g: 28, carbs_g: 24, fat_g: 9, prep_minutes: 2,
    tools: ["none"], diet: "omnivore", allergens: ["seafood", "gluten"], proteins: ["fish"],
    budget: "low", craving: "salty",
    tags: ["económico", "alta proteína", "sin cocina"],
    ingredients: [
      ing("Atún en lata (en agua)", 1, "unidad", "proteinas"),
      ing("Galletas integrales", 4, "unidad", "carbohidratos"),
      ing("Limón", 0.5, "unidad", "frutas_verduras"),
    ],
    steps: ["Escurre el atún, mézclalo con limón y sal, y cómelo sobre las galletas."],
  },
  {
    id: "snk_huevos_duros_fruta",
    name: "Huevos duros con fruta",
    description: "Tres huevos cocidos y una fruta. Se preparan de una vez para toda la semana.",
    slot: "snack", kcal: 290, protein_g: 21, carbs_g: 22, fat_g: 14, prep_minutes: 10,
    tools: ["stove"], diet: "vegetarian", allergens: ["eggs"], proteins: ["eggs"],
    budget: "low", craving: "salty",
    tags: ["económico", "alta proteína", "meal prep"],
    ingredients: [
      ing("Huevos", 3, "unidad", "proteinas"),
      ing("Fruta de temporada", 1, "unidad", "frutas_verduras"),
    ],
    steps: [
      "Cocina los huevos 10 minutos desde que hierve el agua.",
      "Pásalos a agua fría, pélalos y guárdalos. Duran 5 días en la nevera.",
    ],
  },
  {
    id: "snk_batido_soya_mani",
    name: "Batido de soya con maní y banano",
    description: "Licuadora, 2 minutos. El snack vegano con más proteína del catálogo — sin proteína en polvo.",
    slot: "snack", kcal: 300, protein_g: 18, carbs_g: 30, fat_g: 13, prep_minutes: 3,
    tools: ["blender"], diet: "vegan", allergens: ["nuts"], proteins: ["legumes"],
    budget: "low", craving: "sweet",
    tags: ["económico", "vegano", "alta proteína", "rápido"],
    ingredients: [
      ing("Bebida de soya", 300, "ml", "proteinas"),
      ing("Mantequilla de maní", 1.5, "cda", "otros"),
      ing("Banano", 1, "unidad", "frutas_verduras"),
      ing("Avena en hojuelas", 20, "g", "carbohidratos"),
    ],
    steps: ["Licúa todo con hielo hasta que quede cremoso."],
  },
  {
    id: "snk_soya_tostada",
    name: "Carne de soya tostada (crocante)",
    description:
      "Soya hidratada, sazonada y tostada en sartén hasta que cruje. Reemplaza los pasabocas de paquete.",
    slot: "snack", kcal: 250, protein_g: 26, carbs_g: 18, fat_g: 8, prep_minutes: 12,
    tools: ["stove"], diet: "vegan", allergens: [], proteins: ["legumes"],
    budget: "low", craving: "salty",
    tags: ["económico", "vegano", "alta proteína", "meal prep"],
    ingredients: [
      ing("Carne de soya texturizada", 50, "g", "proteinas"),
      ing("Aceite de oliva", 0.5, "cda", "otros"),
    ],
    steps: [
      "Hidrata la soya 10 minutos, escúrrela apretándola MUY bien (si queda agua no cruje).",
      "Sazónala con sal, ajo en polvo y paprika.",
      "Tuéstala en sartén con poco aceite, revolviendo, hasta que dore. Se guarda 4 días.",
    ],
  },
];
