/**
 * MODELO DE COMPRA — cómo se vende de verdad la comida en Colombia.
 *
 * ⚠️ Las equivalencias en gramos son APROXIMACIONES pendientes de ratificación por el
 * médico/nutricionista. No son un acto médico —son logística de mercado— pero afectan
 * las porciones reales, así que se validan igual.
 *
 * ────────────────────────────────────────────────────────────────────────────────
 * EL PROBLEMA QUE RESUELVE
 *
 * Cocinar y comprar hablan idiomas distintos, y la lista de compras estaba escrita en
 * el idioma de la cocina:
 *
 *   ❌ "Arroz cocido: 7 tazas"        → en la tienda se compra arroz CRUDO, en bolsa.
 *   ❌ "Pechuga de pollo: 2.440 g"    → se vende en bandejas de 500 g o 1 kg.
 *   ❌ "Aceite de oliva: 9 cucharadas"→ nadie compra 9 cucharadas. Tienes una botella.
 *   ❌ "Verduras para asar: 12,5 tazas" → eso no es un producto. No se puede comprar.
 *
 * Una lista así no se puede llevar al supermercado. Y una lista que no se puede usar
 * es peor que no dar lista: promete ayuda y entrega trabajo.
 *
 * ────────────────────────────────────────────────────────────────────────────────
 * LAS TRES REGLAS
 *
 * 1. **CRUDO vs COCIDO.** Se compra crudo, se cocina cocido. Una taza de arroz cocido
 *    son ~55 g de arroz crudo; una taza de fríjol cocido, ~60 g de fríjol seco. Ignorar
 *    esto haría comprar TRES VECES el arroz necesario.
 *
 * 2. **PRESENTACIÓN COMERCIAL.** No se compran 2.440 g de pollo: se compran 3 bandejas
 *    de 500 g (1,5 kg) o lo que pida la báscula de la carnicería. Se redondea SIEMPRE
 *    HACIA ARRIBA a la presentación: que sobre es un problema trivial; que falte a mitad
 *    de semana rompe el plan y la confianza.
 *
 * 3. **DESPENSA vs COMPRA SEMANAL.** El aceite, la sal y las especias no se compran cada
 *    semana. Meterlos en la lista semanal la infla y la vuelve increíble — y una lista
 *    de 30 renglones no la usa nadie. Van aparte, como recordatorio mensual.
 */

import type { ShoppingCategory } from "./types";

export type PurchaseInfo = {
  /** Nombre tal como se pide en el supermercado o la carnicería. */
  display: string;
  /** Cuántos gramos (o ml) reales equivale UNA unidad de receta. */
  gramsPerRecipeUnit: number;
  /** Presentación comercial en la que se vende. `null` = se pide a granel/por peso. */
  packGrams: number | null;
  /** Cómo se llama la presentación ("bandeja de 500 g", "bolsa de 1 kg"). */
  packLabel: string | null;
  /**
   * Despensa: no se compra cada semana. Aceite, sal, especias, proteína en polvo.
   * Va en una sección aparte de la lista.
   */
  pantry: boolean;
  category: ShoppingCategory;
  /** Líquido: se mide en ml / L, no en g / kg. */
  liquid?: boolean;
  /** Nota para el cliente. */
  note?: string;
};

/**
 * Catálogo de compra, indexado por el nombre EXACTO del ingrediente en library.ts.
 * Si un ingrediente no está aquí, `purchaseFor()` devuelve un fallback honesto en vez
 * de inventarse una presentación — preferimos decir "no sé cómo se vende esto" a poner
 * un número falso que el cliente descubra en el pasillo del supermercado.
 */
export const PURCHASE_CATALOG: Record<string, PurchaseInfo> = {
  // ---------- PROTEÍNAS ----------
  "Pechuga de pollo": {
    display: "Pechuga de pollo (fresca o congelada)",
    gramsPerRecipeUnit: 1, packGrams: 500, packLabel: "bandeja de 500 g",
    pantry: false, category: "proteinas",
  },
  "Res magra": {
    display: "Carne de res magra — posta o sobrebarriga",
    gramsPerRecipeUnit: 1, packGrams: 500, packLabel: "bandeja de 500 g",
    pantry: false, category: "proteinas",
  },
  "Res magra (posta/sobrebarriga)": {
    display: "Carne de res magra — posta o sobrebarriga",
    gramsPerRecipeUnit: 1, packGrams: 500, packLabel: "bandeja de 500 g",
    pantry: false, category: "proteinas",
  },
  "Filete de tilapia": {
    display: "Filete de tilapia (fresco o congelado)",
    gramsPerRecipeUnit: 1, packGrams: 500, packLabel: "bandeja de 500 g",
    pantry: false, category: "proteinas",
  },
  "Tofu firme": {
    display: "Tofu firme",
    gramsPerRecipeUnit: 1, packGrams: 350, packLabel: "bloque de 350 g",
    pantry: false, category: "proteinas",
  },
  // La palanca proteica de la dieta vegana económica: ~50 g de proteína por 100 g EN SECO,
  // a una fracción del precio de la carne. Se pide seca: hidratada pesa el triple.
  "Carne de soya texturizada": {
    display: "Carne de soya texturizada (soya en trozos, seca)",
    gramsPerRecipeUnit: 1, packGrams: 200, packLabel: "bolsa de 200 g",
    pantry: false, category: "proteinas",
    note: "Se compra SECA. Al hidratarla triplica su peso — no compres de más.",
  },
  "Bebida de soya": {
    display: "Bebida de soya (sin azúcar)",
    gramsPerRecipeUnit: 1, packGrams: 1000, packLabel: "caja de 1 L",
    pantry: false, category: "proteinas", liquid: true,
    note: "Sin azúcar añadida. Tiene ~3 g de proteína por 100 ml; la de almendra casi nada.",
  },
  "Huevos": {
    display: "Huevos",
    gramsPerRecipeUnit: 55, packGrams: 55 * 12, packLabel: "panal de 12",
    pantry: false, category: "proteinas",
  },
  "Huevo": {
    display: "Huevos",
    gramsPerRecipeUnit: 55, packGrams: 55 * 12, packLabel: "panal de 12",
    pantry: false, category: "proteinas",
  },
  "Atún en lata (en agua)": {
    display: "Atún en lata, en agua",
    gramsPerRecipeUnit: 160, packGrams: 160, packLabel: "lata",
    pantry: false, category: "proteinas",
  },
  "Queso campesino": {
    display: "Queso campesino",
    gramsPerRecipeUnit: 1, packGrams: 500, packLabel: "bloque de 500 g",
    pantry: false, category: "proteinas",
  },
  "Yogur griego natural": {
    display: "Yogur griego natural (sin azúcar)",
    gramsPerRecipeUnit: 1, packGrams: 500, packLabel: "envase de 500 g",
    pantry: false, category: "proteinas",
  },
  "Proteína en polvo": {
    display: "Proteína en polvo (whey o vegetal)",
    gramsPerRecipeUnit: 30, packGrams: 1000, packLabel: "tarro de 1 kg",
    pantry: true, category: "proteinas", note: "Un tarro rinde ~1 mes. No se compra cada semana.",
  },
  "Proteína en polvo (vegetal)": {
    display: "Proteína en polvo vegetal",
    gramsPerRecipeUnit: 30, packGrams: 1000, packLabel: "tarro de 1 kg",
    pantry: true, category: "proteinas", note: "Un tarro rinde ~1 mes.",
  },

  // ---------- CARBOHIDRATOS (¡se compran CRUDOS!) ----------
  "Arroz blanco": {
    display: "Arroz blanco",
    gramsPerRecipeUnit: 55, packGrams: 500, packLabel: "bolsa de 500 g",
    pantry: false, category: "carbohidratos",
    note: "Se compra CRUDO: 1 taza cocida ≈ 55 g de arroz crudo.",
  },
  "Arroz cocido": {
    display: "Arroz blanco",
    gramsPerRecipeUnit: 55, packGrams: 500, packLabel: "bolsa de 500 g",
    pantry: false, category: "carbohidratos",
    note: "Se compra CRUDO: 1 taza cocida ≈ 55 g de arroz crudo.",
  },
  "Arroz integral": {
    display: "Arroz integral",
    gramsPerRecipeUnit: 55, packGrams: 500, packLabel: "bolsa de 500 g",
    pantry: false, category: "carbohidratos",
    note: "Se compra CRUDO.",
  },
  "Quinua cocida": {
    display: "Quinua",
    gramsPerRecipeUnit: 50, packGrams: 500, packLabel: "bolsa de 500 g",
    pantry: false, category: "carbohidratos", note: "Se compra CRUDA.",
  },
  "Fríjol cocido": {
    display: "Fríjol seco (o enlatado)",
    gramsPerRecipeUnit: 60, packGrams: 500, packLabel: "bolsa de 500 g",
    pantry: false, category: "carbohidratos",
    note: "Se compra SECO: 1 taza cocida ≈ 60 g secos. Una bolsa rinde varias semanas.",
  },
  "Lentejas cocidas": {
    display: "Lentejas secas",
    gramsPerRecipeUnit: 60, packGrams: 500, packLabel: "bolsa de 500 g",
    pantry: false, category: "carbohidratos", note: "Se compran SECAS.",
  },
  "Garbanzos cocidos": {
    display: "Garbanzos secos (o enlatados)",
    gramsPerRecipeUnit: 60, packGrams: 500, packLabel: "bolsa de 500 g",
    pantry: false, category: "carbohidratos", note: "Se compran SECOS.",
  },
  "Pasta integral": {
    display: "Pasta integral",
    gramsPerRecipeUnit: 1, packGrams: 500, packLabel: "paquete de 500 g",
    pantry: false, category: "carbohidratos",
  },
  "Avena en hojuelas": {
    display: "Avena en hojuelas",
    gramsPerRecipeUnit: 1, packGrams: 500, packLabel: "bolsa de 500 g",
    pantry: true, category: "carbohidratos", note: "Rinde varias semanas.",
  },
  "Granola": {
    display: "Granola sin azúcar añadida",
    gramsPerRecipeUnit: 1, packGrams: 400, packLabel: "bolsa de 400 g",
    pantry: true, category: "carbohidratos",
  },
  "Arepa de maíz": {
    display: "Arepas de maíz",
    gramsPerRecipeUnit: 70, packGrams: 70 * 5, packLabel: "paquete de 5",
    pantry: false, category: "carbohidratos",
  },
  "Pan integral": {
    display: "Pan integral (tajado)",
    gramsPerRecipeUnit: 30, packGrams: 30 * 20, packLabel: "paquete de ~20 tajadas",
    pantry: false, category: "carbohidratos",
  },
  "Galletas integrales": {
    display: "Galletas integrales (tipo salada integral)",
    gramsPerRecipeUnit: 12, packGrams: 12 * 24, packLabel: "paquete",
    pantry: false, category: "carbohidratos",
  },
  "Yuca": {
    display: "Yuca",
    gramsPerRecipeUnit: 1, packGrams: null, packLabel: null,
    pantry: false, category: "carbohidratos", note: "Se pide por peso.",
  },
  "Papa": {
    display: "Papa",
    gramsPerRecipeUnit: 1, packGrams: null, packLabel: null,
    pantry: false, category: "carbohidratos", note: "Se pide por peso.",
  },

  // ---------- FRUTAS Y VERDURAS ----------
  "Tomate": { display: "Tomate", gramsPerRecipeUnit: 120, packGrams: null, packLabel: null, pantry: false, category: "frutas_verduras" },
  "Cebolla larga": { display: "Cebolla larga", gramsPerRecipeUnit: 60, packGrams: null, packLabel: null, pantry: false, category: "frutas_verduras" },
  "Aguacate": { display: "Aguacate", gramsPerRecipeUnit: 200, packGrams: null, packLabel: null, pantry: false, category: "frutas_verduras" },
  "Banano": { display: "Banano", gramsPerRecipeUnit: 120, packGrams: null, packLabel: null, pantry: false, category: "frutas_verduras" },
  "Manzana o pera": { display: "Manzana o pera", gramsPerRecipeUnit: 180, packGrams: null, packLabel: null, pantry: false, category: "frutas_verduras" },
  "Limón": { display: "Limón", gramsPerRecipeUnit: 60, packGrams: null, packLabel: null, pantry: true, category: "frutas_verduras" },

  // Las "tazas de verdura" se convierten a gramos y se piden por peso. El nombre genérico
  // se sustituye por productos CONCRETOS: "verduras para asar" no se puede comprar.
  "Ensalada": { display: "Lechuga, tomate y cebolla (para ensalada)", gramsPerRecipeUnit: 70, packGrams: null, packLabel: null, pantry: false, category: "frutas_verduras" },
  "Ensalada verde": { display: "Lechuga y pepino", gramsPerRecipeUnit: 70, packGrams: null, packLabel: null, pantry: false, category: "frutas_verduras" },
  "Ensalada (tomate, lechuga)": { display: "Lechuga y tomate", gramsPerRecipeUnit: 70, packGrams: null, packLabel: null, pantry: false, category: "frutas_verduras" },
  "Espinaca y tomate": { display: "Espinaca y tomate", gramsPerRecipeUnit: 80, packGrams: null, packLabel: null, pantry: false, category: "frutas_verduras" },
  "Brócoli y pimentón": { display: "Brócoli y pimentón", gramsPerRecipeUnit: 90, packGrams: null, packLabel: null, pantry: false, category: "frutas_verduras" },
  "Verduras (calabacín, pimentón)": { display: "Calabacín, pimentón, cebolla y zanahoria", gramsPerRecipeUnit: 90, packGrams: null, packLabel: null, pantry: false, category: "frutas_verduras" },
  "Verduras salteadas": { display: "Calabacín, pimentón, cebolla y zanahoria", gramsPerRecipeUnit: 90, packGrams: null, packLabel: null, pantry: false, category: "frutas_verduras" },
  "Verduras para asar": { display: "Calabacín, pimentón, cebolla y zanahoria", gramsPerRecipeUnit: 90, packGrams: null, packLabel: null, pantry: false, category: "frutas_verduras" },
  "Verduras variadas": { display: "Calabacín, pimentón, cebolla y zanahoria", gramsPerRecipeUnit: 90, packGrams: null, packLabel: null, pantry: false, category: "frutas_verduras" },
  "Zanahoria y cebolla": { display: "Zanahoria y cebolla", gramsPerRecipeUnit: 80, packGrams: null, packLabel: null, pantry: false, category: "frutas_verduras" },
  "Maíz y verduras": { display: "Maíz tierno y pimentón", gramsPerRecipeUnit: 90, packGrams: null, packLabel: null, pantry: false, category: "frutas_verduras" },
  "Fresas o papaya": { display: "Fresas o papaya", gramsPerRecipeUnit: 150, packGrams: null, packLabel: null, pantry: false, category: "frutas_verduras" },
  "Fruta de temporada": { display: "Fruta de temporada (papaya, mango o piña)", gramsPerRecipeUnit: 150, packGrams: null, packLabel: null, pantry: false, category: "frutas_verduras" },
  "Salsa de tomate natural": { display: "Salsa de tomate natural (sin azúcar)", gramsPerRecipeUnit: 240, packGrams: 400, packLabel: "frasco de 400 g", pantry: false, category: "frutas_verduras" },

  // ---------- DESPENSA ----------
  "Aceite de oliva": {
    display: "Aceite de oliva",
    gramsPerRecipeUnit: 14, packGrams: 500, packLabel: "botella de 500 ml",
    pantry: true, liquid: true, category: "otros", note: "Una botella rinde más de un mes.",
  },
  "Mantequilla de maní": {
    display: "Mantequilla de maní (sin azúcar)",
    gramsPerRecipeUnit: 16, packGrams: 500, packLabel: "frasco de 500 g",
    pantry: true, category: "otros",
  },
  "Almendras o maní": {
    display: "Almendras o maní (sin sal)",
    gramsPerRecipeUnit: 1, packGrams: 250, packLabel: "bolsa de 250 g",
    pantry: true, category: "otros",
  },
  "Leche o bebida vegetal": {
    display: "Leche o bebida vegetal",
    gramsPerRecipeUnit: 1, packGrams: 1000, packLabel: "caja de 1 L",
    pantry: false, liquid: true, category: "otros",
  },
  "Bebida vegetal": {
    display: "Bebida vegetal (almendra o soya)",
    gramsPerRecipeUnit: 1, packGrams: 1000, packLabel: "caja de 1 L",
    pantry: false, liquid: true, category: "otros",
  },
  "Agua o bebida vegetal": {
    display: "Agua o bebida vegetal",
    gramsPerRecipeUnit: 1, packGrams: 1000, packLabel: "caja de 1 L",
    pantry: true, liquid: true, category: "otros",
  },
};

/**
 * Devuelve cómo se compra un ingrediente.
 * Si no está en el catálogo, se devuelve un fallback HONESTO: se conserva el nombre y la
 * cantidad tal cual, sin inventar una presentación comercial. Preferimos que la lista diga
 * "Ingrediente X — 250 g" a que diga "2 bandejas de 500 g" de algo que no se vende así.
 */
export function purchaseFor(name: string, unit: string, category: ShoppingCategory): PurchaseInfo {
  const hit = PURCHASE_CATALOG[name];
  if (hit) return hit;
  const gramsPerUnit = unit === "taza" ? 150 : unit === "cda" ? 14 : unit === "unidad" ? 100 : 1;
  return {
    display: name,
    gramsPerRecipeUnit: gramsPerUnit,
    packGrams: null,
    packLabel: null,
    pantry: false,
    category,
  };
}

/**
 * Formatea como lo diría una persona: 1500 → "1,5 kg"; 250 → "250 g".
 * Los líquidos van en ml / L: un aceite "de 500 g" delata que lo escribió una máquina.
 */
export function formatGrams(grams: number, liquid = false): string {
  const big = liquid ? "L" : "kg";
  const small = liquid ? "ml" : "g";
  if (grams >= 1000) {
    const v = grams / 1000;
    const s = v % 1 === 0 ? String(v) : v.toFixed(1).replace(".", ",");
    return `${s} ${big}`;
  }
  return `${Math.round(grams)} ${small}`;
}
