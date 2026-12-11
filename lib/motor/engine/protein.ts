/**
 * BASE DE CÁLCULO DE LA PROTEÍNA — sobre qué peso, y con qué coeficiente.
 *
 * ⚠️ BORRADOR pendiente de firma médica. Artefacto `protein_basis` en lib/clinical_approval.ts.
 * Mientras no esté firmado, `/admin/salud` dice NO-GO. Esto NO es un acto médico: son
 * objetivos educativos que un médico revisa antes de que lleguen a una persona.
 *
 * ════════════════════════════════════════════════════════════════════════════════
 * EL PROBLEMA QUE ARREGLA
 *
 * El motor calculaba la proteína sobre el **peso actual**: 2,0 g/kg en pérdida de grasa.
 * En un producto de obesidad eso le pedía **240 g de proteína a una persona de 120 kg** —
 * más de un kilo de pechuga al día. Ninguna dieta realista llega, el catálogo se quedaba
 * en el 71% del objetivo, y el plan se marcaba para revisión humana **siempre**: cuando
 * todo se marca, nada se marca.
 *
 * El error de fondo: **la proteína la consume el tejido magro, no la grasa.** Dos personas
 * de 120 kg con composiciones distintas no necesitan la misma proteína. Escalar sobre el
 * peso total asume, implícitamente, que todo el peso es tejido metabólicamente activo.
 *
 * ════════════════════════════════════════════════════════════════════════════════
 * LA EVIDENCIA (resumida; el detalle con citas está en
 * 03_LEGAL_CLINICAL/auditoria_proteina.md)
 *
 * 1. **La necesidad la determina la masa libre de grasa (FFM).** En personas con
 *    sobrepeso y obesidad, expresar el requerimiento por kg de peso total produce
 *    diferencias clínicamente relevantes frente a expresarlo por kg de FFM en el 78–100%
 *    de los casos (Clinical Nutrition ESPEN, 2022). Como medir la FFM exige bioimpedancia
 *    o DEXA —que no tenemos—, la práctica clínica usa el **peso ajustado**.
 *
 * 2. **Peso ajustado (ABW).** Fórmula estándar en nutrición clínica:
 *        ABW = PI + 0,25 × (peso actual − PI)
 *    Es decir: se cuenta el peso ideal completo, más **una cuarta parte del exceso** —
 *    porque el exceso de peso sí trae algo de masa magra, pero solo una fracción.
 *    (Weijs, "Protein requirement in obesity"; guía clínica de Joslin para obesidad/T2D.)
 *
 * 3. **El coeficiente depende del entrenamiento.** El meta-análisis de Morton (2018,
 *    49 estudios, 1.863 sujetos) sitúa la meseta de ganancia de masa magra en
 *    **1,62 g/kg/día** (IC 95%: 1,03–2,20), y el efecto es **mayor en personas ya
 *    entrenadas**. En déficit calórico, 1,6 y 2,4 g/kg protegen la masa magra por igual:
 *    **por encima de ~1,6–2,0 g/kg no hay beneficio adicional demostrado** para alguien
 *    que empieza. Por eso quien nunca ha entrenado no necesita el extremo alto del rango:
 *    necesita **poder cumplirlo**.
 *
 * 4. 🔴 **Enfermedad renal: la proteína alta está CONTRAINDICADA.** En enfermedad renal
 *    crónica la pauta es restringir (~0,6–0,8 g/kg), no aumentar. Aquí el motor **baja**
 *    el objetivo y manda el caso a revisión humana. Es la única regla de este archivo
 *    que no admite optimización.
 *
 * ════════════════════════════════════════════════════════════════════════════════
 * LO QUE ESTE ARCHIVO **NO** CAMBIA — Y POR QUÉ
 *
 * **Las calorías siguen calculándose sobre el PESO ACTUAL.** Milton pidió aplicarles el
 * mismo peso ideal que a la proteína. **No se debe, y no se hizo.**
 *
 * Mifflin-St Jeor está desarrollada y validada **con peso actual**, y la Academy of
 * Nutrition and Dietetics la recomienda explícitamente **con peso actual en personas con
 * sobrepeso y obesidad** — es la ecuación predictiva más precisa de las disponibles para
 * esa población (revisión sistemática de Frankenfield). Un cuerpo de 120 kg **gasta** de
 * verdad más energía que uno de 75 kg: tiene más masa magra en términos absolutos y más
 * coste de movimiento.
 *
 * Si calculáramos las calorías sobre el peso ideal, subestimaríamos el gasto de forma
 * sistemática y le impondríamos a la persona con más grasa **el déficit más agresivo** —
 * justo al revés de lo que hay que hacer. El resultado sería pérdida de masa magra,
 * hambre, y abandono. **La asimetría es real:** la proteína escala con el tejido magro;
 * la energía, con el cuerpo entero.
 *
 * Es la diferencia entre "¿cuánto tejido tengo que alimentar?" (proteína → masa magra) y
 * "¿cuánta energía mueve este cuerpo?" (calorías → cuerpo real).
 */

import type { GoalKey, Sex } from "./nutrition";

// ════════════════════════════════════════════════════════════════════════════════
// PARÁMETROS — todos con nombre, todos revisables por el médico de un vistazo.
// Cambiar cualquiera de estos números exige volver a firmar `protein_basis`.
// ════════════════════════════════════════════════════════════════════════════════

/**
 * IMC a partir del cual se usa peso ajustado en vez de peso actual.
 * 30 = definición de obesidad (OMS). Es el umbral que usa la literatura de la que sale
 * la fórmula del peso ajustado; por debajo, el peso actual sobreestima poco.
 */
export const BMI_UMBRAL_AJUSTE = 30;

/** IMC de referencia para el peso ideal. 22,5 = punto medio del rango normal (18,5–24,9). */
export const IMC_IDEAL = 22.5;

/** Fracción del exceso de peso que SÍ cuenta como tejido a alimentar. */
export const FRACCION_EXCESO = 0.25;

/** Techo absoluto: por encima de esto no hay beneficio demostrado, solo dificultad. */
export const G_POR_KG_TECHO = 2.2;

/** Piso: por debajo de esto, en déficit, no se protege la masa magra. */
export const G_POR_KG_PISO = 1.2;

/** 🔴 Enfermedad renal: se RESTRINGE. No se optimiza. */
export const G_POR_KG_RENAL = 0.8;

/** Si la proteína se come más de esta fracción de las kcal, algo va mal → revisión. */
export const MAX_FRACCION_KCAL = 0.4;

/**
 * Coeficiente (g por kg de la base) según objetivo y experiencia entrenando.
 *
 * La columna "sin experiencia" no es una versión "peor": es la que la persona **puede
 * cumplir**. Un objetivo de proteína que nadie alcanza no protege ningún músculo.
 */
export type TrainingLevel = "sin_experiencia" | "principiante" | "entrenado";

export const G_POR_KG: Record<GoalKey, Record<TrainingLevel, number>> = {
  //                       sin_exp  princip  entrenado
  fat_loss: { sin_experiencia: 1.6, principiante: 1.8, entrenado: 2.0 },
  recomp:   { sin_experiencia: 1.8, principiante: 2.0, entrenado: 2.2 },
  muscle:   { sin_experiencia: 1.6, principiante: 1.8, entrenado: 2.0 },
  energy:   { sin_experiencia: 1.2, principiante: 1.4, entrenado: 1.6 },
  health:   { sin_experiencia: 1.2, principiante: 1.4, entrenado: 1.6 },
};

// ════════════════════════════════════════════════════════════════════════════════

export type ProteinInput = {
  sex: Sex;
  age: number;
  height_cm: number;
  weight_kg: number;
  goal: GoalKey;
  /** Respuesta cruda del intake: "none" | "lt1" | "1-3" | "3+" */
  experience?: string;
  /** Condiciones declaradas en el intake. `kidney_liver` restringe la proteína. */
  conditions?: string[];
  /** kcal objetivo del día — para comprobar que la proteína cabe dentro. */
  target_kcal?: number;
};

export type BasisMethod = "peso_actual" | "peso_ajustado";
export type Cap = "renal" | "techo" | "piso" | null;

export type ProteinTarget = {
  protein_g: number;
  /** El peso sobre el que se calculó. */
  basis_kg: number;
  method: BasisMethod;
  g_per_kg: number;
  bmi: number;
  ideal_weight_kg: number;
  training_level: TrainingLevel;
  cap: Cap;
  /** Explicación en una frase, para el plan y para el médico. */
  rationale: string;
  review_reasons: string[];
};

const round1 = (x: number) => Math.round(x * 10) / 10;

/** Peso ideal a partir de la estatura, con IMC de referencia. Neutro en sexo a propósito. */
export function idealWeightKg(height_cm: number): number {
  const h = height_cm / 100;
  return round1(IMC_IDEAL * h * h);
}

/** Peso ajustado: peso ideal + una cuarta parte del exceso. */
export function adjustedWeightKg(weight_kg: number, height_cm: number): number {
  const ibw = idealWeightKg(height_cm);
  if (weight_kg <= ibw) return round1(weight_kg); // no se infla a quien pesa poco
  return round1(ibw + FRACCION_EXCESO * (weight_kg - ibw));
}

export function bmiOf(weight_kg: number, height_cm: number): number {
  const h = height_cm / 100;
  return round1(weight_kg / (h * h));
}

/** "none" → sin experiencia · "lt1" → principiante · "1-3" y "3+" → entrenado. */
export function trainingLevelOf(experience?: string): TrainingLevel {
  switch ((experience ?? "").trim()) {
    case "3+":
    case "1-3":
      return "entrenado";
    case "lt1":
      return "principiante";
    default:
      // "none", vacío o desconocido → lo conservador es NO exigir el extremo alto.
      // Lo desconocido nunca sube el objetivo.
      return "sin_experiencia";
  }
}

/**
 * LA FUNCIÓN. Determinista, pura, sin dependencias. Se prueba sin base de datos.
 */
export function computeProteinTarget(input: ProteinInput): ProteinTarget {
  const review_reasons: string[] = [];
  const { weight_kg, height_cm, goal } = input;

  const bmi = bmiOf(weight_kg, height_cm);
  const ideal_weight_kg = idealWeightKg(height_cm);
  const level = trainingLevelOf(input.experience);

  // ── 1. ¿Sobre qué peso?
  const obeso = bmi >= BMI_UMBRAL_AJUSTE;
  const method: BasisMethod = obeso ? "peso_ajustado" : "peso_actual";
  const basis_kg = obeso ? adjustedWeightKg(weight_kg, height_cm) : round1(weight_kg);

  // ── 2. ¿Con qué coeficiente?
  let g_per_kg = G_POR_KG[goal]?.[level] ?? G_POR_KG.health[level];
  let cap: Cap = null;

  // ── 3. 🔴 Enfermedad renal: se restringe. Antes que cualquier otra consideración.
  const renal = (input.conditions ?? []).includes("kidney_liver");
  if (renal) {
    g_per_kg = G_POR_KG_RENAL;
    cap = "renal";
    review_reasons.push(
      "Enfermedad renal o hepática declarada: la proteína alta está CONTRAINDICADA. " +
        `El objetivo se restringió a ${G_POR_KG_RENAL} g/kg y el caso requiere revisión médica ` +
        "antes de entregar cualquier plan."
    );
  } else {
    if (g_per_kg > G_POR_KG_TECHO) { g_per_kg = G_POR_KG_TECHO; cap = "techo"; }
    if (g_per_kg < G_POR_KG_PISO) { g_per_kg = G_POR_KG_PISO; cap = "piso"; }
  }

  let protein_g = Math.round(g_per_kg * basis_kg);

  // ── 4. ¿Cabe dentro de las calorías del día?
  if (input.target_kcal && input.target_kcal > 0) {
    const fraccion = (protein_g * 4) / input.target_kcal;
    if (fraccion > MAX_FRACCION_KCAL) {
      const max_g = Math.floor((input.target_kcal * MAX_FRACCION_KCAL) / 4);
      review_reasons.push(
        `La proteína objetivo (${protein_g} g) ocuparía el ${Math.round(fraccion * 100)}% de las ` +
          `${input.target_kcal} kcal del día. Se recortó a ${max_g} g para dejar espacio a grasa y ` +
          "carbohidratos. Revisar si el objetivo calórico es demasiado bajo para esta persona."
      );
      protein_g = max_g;
    }
  }

  // ── 5. Señales para el humano que revisa.
  if (bmi >= 40) {
    review_reasons.push(
      `IMC ${bmi} (obesidad severa). El peso ajustado es una aproximación; a este IMC la ` +
        "composición corporal varía mucho. Caso candidato a medición real de masa magra."
    );
  }
  if (input.age >= 65 && !renal) {
    review_reasons.push(
      `Edad ${input.age}: en adultos mayores la sarcopenia sube el requerimiento de proteína ` +
        "(≥1,2 g/kg incluso sin déficit). Verificar que el objetivo no se quede corto."
    );
  }

  // ── 6. La explicación. En castellano, no en jerga.
  const rationale = renal
    ? `Proteína restringida a ${g_per_kg} g/kg por enfermedad renal o hepática declarada. ` +
      "Requiere validación médica: no se entrega plan sin ella."
    : obeso
      ? `Proteína calculada sobre PESO AJUSTADO (${basis_kg} kg), no sobre el peso actual ` +
        `(${round1(weight_kg)} kg). Peso ideal para ${height_cm} cm: ${ideal_weight_kg} kg; ` +
        `se suma una cuarta parte del exceso. IMC ${bmi} ≥ ${BMI_UMBRAL_AJUSTE}. ` +
        `Coeficiente ${g_per_kg} g/kg (${etiqueta(level)}). ` +
        "La proteína la consume el tejido magro, no la grasa."
      : `Proteína calculada sobre el peso actual (${basis_kg} kg, IMC ${bmi}). ` +
        `Coeficiente ${g_per_kg} g/kg (${etiqueta(level)}).`;

  return {
    protein_g,
    basis_kg,
    method,
    g_per_kg,
    bmi,
    ideal_weight_kg,
    training_level: level,
    cap,
    rationale,
    review_reasons,
  };
}

function etiqueta(l: TrainingLevel): string {
  return l === "entrenado"
    ? "entrena con estructura hace más de 1 año"
    : l === "principiante"
      ? "menos de 1 año entrenando"
      : "sin experiencia entrenando";
}
