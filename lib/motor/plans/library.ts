/**
 * BIBLIOTECA CURADA — comidas colombianas y ejercicios.
 * BORRADOR TÉCNICO pendiente de aprobación del médico/nutricionista in-house
 * (clinicalApproval). NADA aquí es un acto médico: son opciones educativas que
 * el motor determinista (lib/plans/generator.ts) selecciona y escala DENTRO de
 * los targets calculados; un humano revisa y aprueba antes de publicar.
 *
 * Las macros de cada comida están en una "porción media" de referencia; el
 * generador escala la porción para acercarse al target por comida (factor 0.6–1.6).
 * Precios base colombianos reales; presupuesto low/medium/high para filtrar.
 */

import type { Ingredient, ShoppingCategory } from "./types";
import { TANDA_1 } from "./library_tanda1";
import { TANDA_2 } from "./library_tanda2";

export type Diet = "omnivore" | "vegetarian" | "vegan";
export type Allergen = "lactose" | "gluten" | "nuts" | "seafood" | "eggs";
export type ProteinType =
  | "chicken" | "beef" | "pork" | "fish" | "eggs" | "dairy" | "legumes" | "protein_powder";
export type Budget = "low" | "medium" | "high";
export type SlotType = "desayuno" | "almuerzo" | "cena" | "snack";
export type Craving = "sweet" | "salty";
export type Tool = "stove" | "oven" | "airfryer" | "microwave" | "blender" | "none";

/** Item de la biblioteca de comidas (superset de MealOption con metadata de filtrado). */
export type MealItem = {
  id: string;
  name: string;
  description?: string;
  slot: SlotType;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  prep_minutes: number;
  tools: Tool[];               // herramientas requeridas (⊆ intake nutrition.tools)
  ingredients: Ingredient[];
  steps?: string[];
  tags?: string[];
  /** Dieta que satisface el plato (vegan ⊂ vegetarian ⊂ omnivore). */
  diet: Diet;
  allergens: Allergen[];       // alérgenos presentes → exclusión dura
  proteins: ProteinType[];     // fuentes de proteína → para preferencias
  budget: Budget;              // costo del plato
  craving?: Craving;           // antojo que satisface
};

const ing = (
  name: string,
  quantity: number,
  unit: Ingredient["unit"],
  category: ShoppingCategory
): Ingredient => ({ name, quantity, unit, category });

// =============================================================
// DESAYUNOS
// =============================================================
const DESAYUNOS: MealItem[] = [
  {
    id: "des_huevos_perico_arepa",
    name: "Huevos pericos con arepa",
    description: "Huevos revueltos con tomate y cebolla, arepa asada.",
    slot: "desayuno", kcal: 430, protein_g: 25, carbs_g: 38, fat_g: 20, prep_minutes: 12,
    tools: ["stove"], diet: "vegetarian", allergens: ["eggs"], proteins: ["eggs"],
    budget: "low", craving: "salty", tags: ["económico", "clásico"],
    ingredients: [
      ing("Huevos", 3, "unidad", "proteinas"),
      ing("Arepa de maíz", 1, "unidad", "carbohidratos"),
      ing("Tomate", 0.5, "unidad", "frutas_verduras"),
      ing("Cebolla larga", 0.25, "unidad", "frutas_verduras"),
    ],
  },
  {
    id: "des_avena_proteina_banano",
    name: "Avena con banano y proteína",
    description: "Avena cocida con banano, canela y una medida de proteína.",
    slot: "desayuno", kcal: 410, protein_g: 32, carbs_g: 52, fat_g: 8, prep_minutes: 8,
    tools: ["stove"], diet: "vegetarian", allergens: ["lactose"], proteins: ["protein_powder", "dairy"],
    budget: "medium", craving: "sweet", tags: ["dulce", "rápido"],
    ingredients: [
      ing("Avena en hojuelas", 60, "g", "carbohidratos"),
      ing("Banano", 1, "unidad", "frutas_verduras"),
      ing("Proteína en polvo", 1, "unidad", "despensa"),
      ing("Leche o bebida vegetal", 200, "ml", "lacteos"),
    ],
  },
  {
    id: "des_yogur_griego_fruta_granola",
    name: "Yogur griego con fruta y granola",
    description: "Yogur griego natural con fruta picada y granola.",
    slot: "desayuno", kcal: 380, protein_g: 24, carbs_g: 44, fat_g: 10, prep_minutes: 4,
    tools: ["none"], diet: "vegetarian", allergens: ["lactose", "nuts"], proteins: ["dairy"],
    budget: "medium", craving: "sweet", tags: ["sin cocción", "dulce"],
    ingredients: [
      ing("Yogur griego natural", 200, "g", "lacteos"),
      ing("Fresas o papaya", 1, "taza", "frutas_verduras"),
      ing("Granola", 30, "g", "despensa"),
    ],
  },
  {
    id: "des_tostada_aguacate_huevo",
    name: "Tostada integral con aguacate y huevo",
    description: "Pan integral tostado con aguacate y huevo a la plancha.",
    slot: "desayuno", kcal: 420, protein_g: 20, carbs_g: 34, fat_g: 22, prep_minutes: 10,
    tools: ["stove"], diet: "vegetarian", allergens: ["eggs", "gluten"], proteins: ["eggs"],
    budget: "medium", craving: "salty", tags: ["saludable"],
    ingredients: [
      ing("Pan integral", 2, "unidad", "carbohidratos"),
      ing("Aguacate", 0.5, "unidad", "grasas"),
      ing("Huevos", 2, "unidad", "proteinas"),
    ],
  },
  {
    id: "des_batido_proteina_mani",
    name: "Batido de proteína, avena y maní",
    description: "Batido rápido con proteína, avena, banano y mantequilla de maní.",
    slot: "desayuno", kcal: 440, protein_g: 34, carbs_g: 45, fat_g: 14, prep_minutes: 5,
    tools: ["blender"], diet: "vegan", allergens: ["nuts"], proteins: ["protein_powder"],
    budget: "medium", craving: "sweet", tags: ["rápido", "para llevar"],
    ingredients: [
      ing("Proteína en polvo (vegetal)", 1, "unidad", "despensa"),
      ing("Avena en hojuelas", 40, "g", "carbohidratos"),
      ing("Banano", 1, "unidad", "frutas_verduras"),
      ing("Mantequilla de maní", 1, "cda", "grasas"),
      ing("Bebida vegetal", 250, "ml", "lacteos"),
    ],
  },
];

// =============================================================
// ALMUERZOS
// =============================================================
const ALMUERZOS: MealItem[] = [
  {
    id: "alm_bandeja_liviana_pollo",
    name: "Bandeja liviana de pollo",
    description: "Pechuga a la plancha, arroz, fríjol y ensalada fresca.",
    slot: "almuerzo", kcal: 620, protein_g: 45, carbs_g: 62, fat_g: 16, prep_minutes: 25,
    tools: ["stove"], diet: "omnivore", allergens: [], proteins: ["chicken", "legumes"],
    budget: "low", craving: "salty", tags: ["colombiano", "económico"],
    ingredients: [
      ing("Pechuga de pollo", 150, "g", "proteinas"),
      ing("Arroz blanco", 0.75, "taza", "carbohidratos"),
      ing("Fríjol cocido", 0.5, "taza", "proteinas"),
      ing("Ensalada (tomate, lechuga)", 1, "taza", "frutas_verduras"),
    ],
  },
  {
    id: "alm_corrientazo_res",
    name: "Corrientazo inteligente de res",
    description: "Res magra guisada, arroz, ensalada y aguacate. Sin gaseosa.",
    slot: "almuerzo", kcal: 640, protein_g: 42, carbs_g: 58, fat_g: 20, prep_minutes: 30,
    tools: ["stove"], diet: "omnivore", allergens: [], proteins: ["beef"],
    budget: "medium", craving: "salty", tags: ["colombiano", "modo restaurante"],
    ingredients: [
      ing("Res magra (posta/sobrebarriga)", 140, "g", "proteinas"),
      ing("Arroz blanco", 0.75, "taza", "carbohidratos"),
      ing("Aguacate", 0.5, "unidad", "grasas"),
      ing("Ensalada", 1, "taza", "frutas_verduras"),
    ],
  },
  {
    id: "alm_bowl_atun_arroz",
    name: "Bowl de atún con arroz y aguacate",
    description: "Atún, arroz, aguacate, maíz y verduras.",
    slot: "almuerzo", kcal: 580, protein_g: 40, carbs_g: 55, fat_g: 18, prep_minutes: 12,
    tools: ["none"], diet: "omnivore", allergens: ["seafood"], proteins: ["fish"],
    budget: "low", craving: "salty", tags: ["sin cocción", "rápido"],
    ingredients: [
      ing("Atún en lata (en agua)", 1.5, "unidad", "proteinas"),
      ing("Arroz cocido", 0.75, "taza", "carbohidratos"),
      ing("Aguacate", 0.5, "unidad", "grasas"),
      ing("Maíz y verduras", 0.5, "taza", "frutas_verduras"),
    ],
  },
  {
    id: "alm_lentejas_arroz_huevo",
    name: "Lentejas con arroz y huevo",
    description: "Lentejas guisadas, arroz y huevo cocido. Vegetariano.",
    slot: "almuerzo", kcal: 560, protein_g: 28, carbs_g: 72, fat_g: 14, prep_minutes: 25,
    tools: ["stove"], diet: "vegetarian", allergens: ["eggs"], proteins: ["legumes", "eggs"],
    budget: "low", craving: "salty", tags: ["económico", "vegetariano"],
    ingredients: [
      ing("Lentejas cocidas", 1, "taza", "proteinas"),
      ing("Arroz blanco", 0.75, "taza", "carbohidratos"),
      ing("Huevo", 1, "unidad", "proteinas"),
      ing("Zanahoria y cebolla", 0.5, "taza", "frutas_verduras"),
    ],
  },
  {
    id: "alm_bowl_vegano_garbanzos",
    name: "Bowl vegano de garbanzos y quinua",
    description: "Garbanzos, quinua, verduras asadas y aguacate.",
    slot: "almuerzo", kcal: 590, protein_g: 24, carbs_g: 74, fat_g: 20, prep_minutes: 22,
    tools: ["stove"], diet: "vegan", allergens: [], proteins: ["legumes"],
    budget: "medium", craving: "salty", tags: ["vegano", "saludable"],
    ingredients: [
      ing("Garbanzos cocidos", 1, "taza", "proteinas"),
      ing("Quinua cocida", 0.75, "taza", "carbohidratos"),
      ing("Verduras variadas", 1.5, "taza", "frutas_verduras"),
      ing("Aguacate", 0.5, "unidad", "grasas"),
    ],
  },
  {
    id: "alm_pasta_integral_pollo",
    name: "Pasta integral con pollo y verduras",
    description: "Pasta integral, pollo desmechado y salsa de verduras.",
    slot: "almuerzo", kcal: 630, protein_g: 43, carbs_g: 68, fat_g: 15, prep_minutes: 25,
    tools: ["stove"], diet: "omnivore", allergens: ["gluten"], proteins: ["chicken"],
    budget: "medium", craving: "salty", tags: ["reconfortante"],
    ingredients: [
      ing("Pasta integral", 90, "g", "carbohidratos"),
      ing("Pechuga de pollo", 140, "g", "proteinas"),
      ing("Salsa de tomate natural", 0.5, "taza", "frutas_verduras"),
      ing("Verduras (calabacín, pimentón)", 1, "taza", "frutas_verduras"),
    ],
  },
];

// =============================================================
// CENAS
// =============================================================
const CENAS: MealItem[] = [
  {
    id: "cen_pollo_horno_verduras",
    name: "Pollo al horno con verduras",
    description: "Pechuga al horno con verduras asadas y una porción de yuca.",
    slot: "cena", kcal: 520, protein_g: 44, carbs_g: 38, fat_g: 18, prep_minutes: 30,
    tools: ["oven"], diet: "omnivore", allergens: [], proteins: ["chicken"],
    budget: "low", craving: "salty", tags: ["colombiano"],
    ingredients: [
      ing("Pechuga de pollo", 150, "g", "proteinas"),
      ing("Yuca", 120, "g", "carbohidratos"),
      ing("Verduras para asar", 1.5, "taza", "frutas_verduras"),
      ing("Aceite de oliva", 1, "cda", "grasas"),
    ],
  },
  {
    id: "cen_tilapia_ensalada_yuca",
    name: "Tilapia con ensalada y yuca",
    description: "Filete de tilapia a la plancha, ensalada y yuca cocida.",
    slot: "cena", kcal: 500, protein_g: 42, carbs_g: 40, fat_g: 16, prep_minutes: 20,
    tools: ["stove"], diet: "omnivore", allergens: ["seafood"], proteins: ["fish"],
    budget: "medium", craving: "salty", tags: ["ligero"],
    ingredients: [
      ing("Filete de tilapia", 160, "g", "proteinas"),
      ing("Yuca", 120, "g", "carbohidratos"),
      ing("Ensalada verde", 1.5, "taza", "frutas_verduras"),
      ing("Aceite de oliva", 1, "cda", "grasas"),
    ],
  },
  {
    id: "cen_tortilla_huevo_arepa",
    name: "Tortilla de huevo con verduras y arepa",
    description: "Tortilla de huevo con espinaca y tomate, arepa pequeña.",
    slot: "cena", kcal: 460, protein_g: 26, carbs_g: 34, fat_g: 22, prep_minutes: 12,
    tools: ["stove"], diet: "vegetarian", allergens: ["eggs"], proteins: ["eggs"],
    budget: "low", craving: "salty", tags: ["económico", "vegetariano"],
    ingredients: [
      ing("Huevos", 3, "unidad", "proteinas"),
      ing("Espinaca y tomate", 1, "taza", "frutas_verduras"),
      ing("Arepa de maíz", 1, "unidad", "carbohidratos"),
    ],
  },
  {
    id: "cen_carne_salteada_verduras",
    name: "Carne magra salteada con verduras",
    description: "Res magra salteada con brócoli, pimentón y arroz.",
    slot: "cena", kcal: 540, protein_g: 42, carbs_g: 44, fat_g: 18, prep_minutes: 20,
    tools: ["stove"], diet: "omnivore", allergens: [], proteins: ["beef"],
    budget: "medium", craving: "salty", tags: ["salteado"],
    ingredients: [
      ing("Res magra", 140, "g", "proteinas"),
      ing("Arroz blanco", 0.5, "taza", "carbohidratos"),
      ing("Brócoli y pimentón", 1.5, "taza", "frutas_verduras"),
    ],
  },
  {
    id: "cen_tofu_salteado_arroz",
    name: "Tofu salteado con verduras y arroz",
    description: "Tofu firme salteado con verduras y arroz. Vegano.",
    slot: "cena", kcal: 490, protein_g: 26, carbs_g: 52, fat_g: 18, prep_minutes: 18,
    tools: ["stove"], diet: "vegan", allergens: [], proteins: ["legumes"],
    budget: "medium", craving: "salty", tags: ["vegano"],
    ingredients: [
      ing("Tofu firme", 180, "g", "proteinas"),
      ing("Arroz integral", 0.6, "taza", "carbohidratos"),
      ing("Verduras salteadas", 1.5, "taza", "frutas_verduras"),
      ing("Aceite de oliva", 1, "cda", "grasas"),
    ],
  },
];

// =============================================================
// SNACKS
// =============================================================
const SNACKS: MealItem[] = [
  {
    id: "sn_yogur_fruta",
    name: "Yogur griego con fruta",
    slot: "snack", kcal: 200, protein_g: 18, carbs_g: 22, fat_g: 4, prep_minutes: 2,
    tools: ["none"], diet: "vegetarian", allergens: ["lactose"], proteins: ["dairy"],
    budget: "medium", craving: "sweet", tags: ["sin cocción", "dulce"],
    ingredients: [
      ing("Yogur griego natural", 150, "g", "lacteos"),
      ing("Fruta de temporada", 0.5, "taza", "frutas_verduras"),
    ],
  },
  {
    id: "sn_frutos_secos",
    name: "Puñado de frutos secos",
    slot: "snack", kcal: 210, protein_g: 7, carbs_g: 10, fat_g: 17, prep_minutes: 1,
    tools: ["none"], diet: "vegan", allergens: ["nuts"], proteins: [],
    budget: "medium", craving: "salty", tags: ["sin cocción", "para llevar"],
    ingredients: [ing("Almendras o maní", 30, "g", "grasas")],
  },
  {
    id: "sn_huevos_duros",
    name: "Huevos duros",
    slot: "snack", kcal: 160, protein_g: 13, carbs_g: 2, fat_g: 11, prep_minutes: 10,
    tools: ["stove"], diet: "vegetarian", allergens: ["eggs"], proteins: ["eggs"],
    budget: "low", craving: "salty", tags: ["económico", "proteico"],
    ingredients: [ing("Huevos", 2, "unidad", "proteinas")],
  },
  {
    id: "sn_batido_proteina",
    name: "Batido de proteína",
    slot: "snack", kcal: 180, protein_g: 25, carbs_g: 8, fat_g: 3, prep_minutes: 2,
    tools: ["blender"], diet: "vegan", allergens: [], proteins: ["protein_powder"],
    budget: "medium", craving: "sweet", tags: ["rápido", "proteico"],
    ingredients: [
      ing("Proteína en polvo", 1, "unidad", "despensa"),
      ing("Agua o bebida vegetal", 250, "ml", "lacteos"),
    ],
  },
  {
    id: "sn_fruta_queso",
    name: "Fruta con queso campesino",
    slot: "snack", kcal: 190, protein_g: 12, carbs_g: 20, fat_g: 8, prep_minutes: 2,
    tools: ["none"], diet: "vegetarian", allergens: ["lactose"], proteins: ["dairy"],
    budget: "low", craving: "sweet", tags: ["sin cocción"],
    ingredients: [
      ing("Queso campesino", 60, "g", "lacteos"),
      ing("Manzana o pera", 1, "unidad", "frutas_verduras"),
    ],
  },
];

export const MEAL_LIBRARY: MealItem[] = [
  ...DESAYUNOS, ...ALMUERZOS, ...CENAS, ...SNACKS,
];

/**
 * TANDA 1 — cierra los huecos MEDIDOS del catálogo. Una persona vegana con presupuesto
 * bajo tenía CERO opciones en las cuatro comidas: el motor le relajaba los filtros y le
 * servía carne o comida que no podía pagar — no por un error del código, sino porque no
 * había nada que ofrecerle.
 *
 * TANDA 2 — alta densidad proteica. Se midió el TECHO de proteína del catálogo (la suma de
 * la mejor opción de cada comida) contra el objetivo del motor, y NINGÚN perfil llegaba: el
 * vegano se quedaba en el 45%, pero el omnívoro con presupuesto alto tampoco pasaba del 67%.
 * El motor cuadraba las calorías y **fallaba la proteína en silencio** — y en un déficit la
 * proteína es justo lo que protege el músculo. El hueco no estaba en el almuerzo (40–46 g,
 * bien): estaba en el desayuno y sobre todo en el snack, que era casi puro carbohidrato.
 *
 * Viven en archivos aparte a propósito: cada tanda tiene su propia fecha de firma médica.
 * Cuando el médico ratifique, se anota ahí y se sube la versión del artefacto `plan_templates`.
 */
const TANDA_1_POR_SLOT = (slot: SlotType) => TANDA_1.filter((m) => m.slot === slot);
const TANDA_2_POR_SLOT = (slot: SlotType) => TANDA_2.filter((m) => m.slot === slot);

export const MEALS_BY_SLOT: Record<SlotType, MealItem[]> = {
  desayuno: [...DESAYUNOS, ...TANDA_1_POR_SLOT("desayuno"), ...TANDA_2_POR_SLOT("desayuno")],
  almuerzo: [...ALMUERZOS, ...TANDA_1_POR_SLOT("almuerzo"), ...TANDA_2_POR_SLOT("almuerzo")],
  cena: [...CENAS, ...TANDA_1_POR_SLOT("cena"), ...TANDA_2_POR_SLOT("cena")],
  snack: [...SNACKS, ...TANDA_1_POR_SLOT("snack"), ...TANDA_2_POR_SLOT("snack")],
};

// =============================================================
// BIBLIOTECA DE EJERCICIOS
// =============================================================
export type Pattern =
  | "empuje" | "traccion" | "rodilla_dominante" | "cadera_dominante" | "core" | "cardio";
export type Place = "gym" | "home" | "park" | "mixed";
export type EquipmentLevel = "equipped" | "bodyweight";

export type Exercise = {
  id: string;
  name: string;
  pattern: Pattern;
  /** Nivel mínimo de equipamiento que requiere. */
  level: EquipmentLevel;
  /** Nota breve de técnica (educativa, no prescriptiva). */
  cue: string;
  /** Palabras clave para excluir por lesión/avoid (rodilla, hombro, lumbar…). */
  loads?: string[];
};

export const EXERCISE_LIBRARY: Exercise[] = [
  // Empuje
  { id: "press_pecho_mancuerna", name: "Press de pecho con mancuernas", pattern: "empuje", level: "equipped", cue: "Baja controlado, codos ~45°.", loads: ["hombro", "pecho"] },
  { id: "press_militar_mancuerna", name: "Press militar con mancuernas", pattern: "empuje", level: "equipped", cue: "No arquees la espalda; core firme.", loads: ["hombro"] },
  { id: "flexiones", name: "Flexiones de pecho", pattern: "empuje", level: "bodyweight", cue: "Cuerpo en línea, baja el pecho al piso.", loads: ["hombro", "muñeca"] },
  { id: "fondos_silla", name: "Fondos en silla (tríceps)", pattern: "empuje", level: "bodyweight", cue: "Codos hacia atrás, hombros abajo.", loads: ["hombro"] },
  // Tracción
  { id: "remo_mancuerna", name: "Remo con mancuerna", pattern: "traccion", level: "equipped", cue: "Tira con el codo, espalda neutra.", loads: ["lumbar"] },
  { id: "jalon_banda", name: "Jalón con banda", pattern: "traccion", level: "bodyweight", cue: "Aprieta escápulas al final.", loads: [] },
  { id: "remo_invertido", name: "Remo invertido (mesa/barra baja)", pattern: "traccion", level: "bodyweight", cue: "Cuerpo recto, tira el pecho a la barra.", loads: ["lumbar"] },
  { id: "curl_biceps_banda", name: "Curl de bíceps con banda o mancuerna", pattern: "traccion", level: "bodyweight", cue: "Sin balanceo, codos fijos.", loads: [] },
  // Rodilla dominante
  { id: "sentadilla_goblet", name: "Sentadilla goblet", pattern: "rodilla_dominante", level: "equipped", cue: "Pecho arriba, rodillas siguen los pies.", loads: ["rodilla"] },
  { id: "sentadilla_peso_corporal", name: "Sentadilla con peso corporal", pattern: "rodilla_dominante", level: "bodyweight", cue: "Baja hasta muslos paralelos si puedes.", loads: ["rodilla"] },
  { id: "zancadas", name: "Zancadas alternas", pattern: "rodilla_dominante", level: "bodyweight", cue: "Rodilla trasera baja suave, torso erguido.", loads: ["rodilla"] },
  { id: "step_up", name: "Step-up a banco", pattern: "rodilla_dominante", level: "bodyweight", cue: "Empuja con el talón del pie de arriba.", loads: ["rodilla"] },
  // Cadera dominante
  { id: "peso_muerto_rumano_mancuerna", name: "Peso muerto rumano con mancuernas", pattern: "cadera_dominante", level: "equipped", cue: "Cadera atrás, espalda neutra, siente isquios.", loads: ["lumbar"] },
  { id: "hip_thrust", name: "Hip thrust (piso o banco)", pattern: "cadera_dominante", level: "bodyweight", cue: "Aprieta glúteo arriba, costillas abajo.", loads: [] },
  { id: "puente_gluteo", name: "Puente de glúteo", pattern: "cadera_dominante", level: "bodyweight", cue: "Sube la cadera sin arquear lumbar.", loads: [] },
  { id: "buenos_dias_banda", name: "Buenos días con banda", pattern: "cadera_dominante", level: "bodyweight", cue: "Bisagra de cadera, rodillas semiflexionadas.", loads: ["lumbar"] },
  // Core
  { id: "plancha", name: "Plancha", pattern: "core", level: "bodyweight", cue: "Glúteos y abdomen firmes, no hundas la cadera.", loads: ["lumbar", "hombro"] },
  { id: "dead_bug", name: "Dead bug", pattern: "core", level: "bodyweight", cue: "Lumbar pegada al piso todo el rango.", loads: [] },
  { id: "abdominales_bici", name: "Abdominales en bicicleta", pattern: "core", level: "bodyweight", cue: "Movimiento lento y controlado.", loads: [] },
  // Cardio / NEAT
  { id: "caminata_rapida", name: "Caminata rápida", pattern: "cardio", level: "bodyweight", cue: "Ritmo que te deja hablar con esfuerzo.", loads: [] },
  { id: "intervalos_bajo_impacto", name: "Intervalos de bajo impacto", pattern: "cardio", level: "bodyweight", cue: "30s fuerte / 60s suave. Sin dolor articular.", loads: ["rodilla"] },
];
