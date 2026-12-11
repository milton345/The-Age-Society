/**
 * CIRCUNFERENCIA DE CINTURA — umbrales derivados de la MEJOR evidencia disponible
 * para NUESTRA población, no de la guía más cercana.
 *
 * ⚠️ BORRADOR pendiente de firma médica (artefacto `waist_thresholds`).
 *
 * ════════════════════════════════════════════════════════════════════════════════
 * DE DÓNDE SALEN ESTOS NÚMEROS — Y POR QUÉ NO SON NI LOS GRINGOS NI LOS DE LA GUÍA
 *
 * **Fuente primaria: estudio PURE Colombia (2023).**
 * Frontiers in Cardiovascular Medicine · doi:10.3389/fcvm.2023.1204885
 *
 *   · 6.580 colombianos · seguimiento prospectivo de **12 años**
 *   · Desenlaces DUROS: muerte cardiovascular, infarto, ACV, falla cardiaca,
 *     y diabetes incidente (635 eventos · 5,25 por 1.000 personas-año)
 *   · Puntos de corte óptimos (índice de Youden): **89 cm hombres · 86 cm mujeres**
 *   · Riesgo asociado: **HR 1,76 (hombres) · HR 1,41 (mujeres)**
 *
 * ────────────────────────────────────────────────────────────────────────────────
 * LAS TRES ALTERNATIVAS QUE DESCARTAMOS, Y POR QUÉ
 *
 * ❌ **Los umbrales estadounidenses (NCEP ATP III: ♂102 · ♀88 cm).**
 *    Derivados en población blanca norteamericana. **Sub-detectan el riesgo en
 *    latinos**, que acumulan grasa visceral a circunferencias menores. Usarlos aquí
 *    haría el producto PEOR para nuestros usuarios. No es una cuestión de patriotismo:
 *    es que el dato no aplica.
 *
 * ❌ **Los umbrales de la IDF para Latinoamérica (♂90 · ♀80 cm).**
 *    La propia IDF admite que son **prestados de población ASIÁTICA** "hasta que haya
 *    datos específicos". Esa recomendación tiene **más de 15 años**. Ya hay datos
 *    específicos — este archivo los usa.
 *
 * ❌ **Los de la GPC 52 del MinSalud (2016).**
 *    Basados en estudios TRANSVERSALES contra tomografía (Aschner et al.). Buenos para
 *    su época, pero PURE es **prospectivo, a 12 años, y con desenlaces clínicos duros**,
 *    no con un sustituto radiológico. Cuando hay cohorte con eventos, la cohorte gana.
 *
 * ════════════════════════════════════════════════════════════════════════════════
 * 🔴 LA DECISIÓN QUE EL MÉDICO DEBE TOMAR — está viva, no la tomo yo
 *
 * PURE optimiza el índice de Youden: **equilibra** sensibilidad y especificidad
 * (sensibilidad ~0,56 en ambos sexos — **modesta**).
 *
 * Pero nosotros no estamos diagnosticando: estamos **cribando para mandar a revisión
 * humana**. En un cribado, el coste de un falso negativo (no ver a una mujer en riesgo)
 * es MUY superior al de un falso positivo (una revisión de más).
 *
 * → Por eso el umbral femenino admite discusión:
 *   · **86 cm** (PURE, este archivo): el mejor predictor de eventos.
 *   · **80 cm** (IDF): más sensible, detecta a más mujeres, genera más revisiones.
 *
 * **Ambas son defendibles. La elección es clínica y es suya.** Está en
 * `03_LEGAL_CLINICAL/umbrales_cintura_decision.md` con casillas para marcar.
 *
 * ════════════════════════════════════════════════════════════════════════════════
 * POR QUÉ MEDIR LA CINTURA ES LA MEJOR MEJORA DE PRODUCTO DE TODA LA REVISIÓN
 *
 * 1. **Se mide en casa con una cinta de 3.000 pesos.** Sin laboratorio, sin
 *    bioimpedancia, sin médico. Es lo único de todo el aparato clínico que el usuario
 *    puede hacer solo.
 *
 * 2. **Predice eventos duros mejor que el IMC.** Una persona con IMC normal y cintura
 *    alta ES un caso. Nuestro pre-filtro, que solo mira el IMC, no la veía.
 *
 * 3. 🔴 **Resuelve buena parte del fallo del ciclo menstrual.** La báscula sube con la
 *    retención hídrica premenstrual y el motor podía leerlo como balance energético
 *    positivo — y recortarle calorías a una mujer que no lo necesita. **La cintura no
 *    retiene agua como la báscula.**
 *
 * 4. **Le da al usuario una victoria cuando la báscula no se mueve** — que es justo el
 *    momento en que la gente abandona.
 *
 * **Esto NO es un diagnóstico.** Es una señal de riesgo que dispara revisión humana.
 */

import type { Sex } from "./nutrition";

// ════════════════════════════════════════════════════════════════════════════════
// UMBRALES — PURE Colombia (2023). 6.580 colombianos, 12 años, desenlaces duros.
// Cambiar cualquiera exige volver a firmar `waist_thresholds`.
// ════════════════════════════════════════════════════════════════════════════════

/**
 * Riesgo cardiometabólico elevado. Punto de corte óptimo de PURE Colombia para predecir
 * MACE + diabetes incidente a 12 años.
 *   Hombres 89 cm → HR 1,76 · Mujeres 86 cm → HR 1,41
 */
export const CINTURA_RIESGO_ELEVADO: Record<"m" | "f", number> = { m: 89, f: 86 };

/**
 * Umbral de ATENCIÓN — más sensible, por debajo del de riesgo. No dispara revisión
 * médica: dispara educación y seguimiento.
 *
 * En mujeres es el histórico de la IDF (80 cm). Sabemos que es prestado de población
 * asiática y que sobre-marca — pero en un CRIBADO, marcar de más cuesta una conversación;
 * marcar de menos cuesta una persona.
 */
export const CINTURA_ATENCION: Record<"m" | "f", number> = { m: 85, f: 80 };

/**
 * Rango plausible. Fuera de esto, el dato está mal medido o mal escrito —
 * y un dato mal medido es peor que ningún dato, porque se cree.
 */
export const CINTURA_MIN_CM = 50;
export const CINTURA_MAX_CM = 200;

/** Cambio semanal que, de ser real, sería fisiológicamente imposible → error de medición. */
export const CAMBIO_SEMANAL_IMPLAUSIBLE_CM = 5;

export type WaistRisk = "normal" | "atencion" | "riesgo_elevado" | "no_reportada";

export type WaistAssessment = {
  cm: number | null;
  risk: WaistRisk;
  /** Umbral que aplica a esta persona (para explicárselo). */
  threshold_cm: number | null;
  /** Explicación en castellano, para el plan y para el médico. */
  message: string;
  /** Señales para el humano que revisa. */
  review_reasons: string[];
};

/** Sexo no declarado → se usa el umbral MÁS ESTRICTO. Lo desconocido nunca relaja el filtro. */
function umbrales(sex: Sex): { atencion: number; riesgo: number } {
  if (sex === "m") return { atencion: CINTURA_ATENCION.m, riesgo: CINTURA_RIESGO_ELEVADO.m };
  // "f" y "na" → umbral femenino, el más bajo. Lo desconocido nunca relaja un filtro.
  return { atencion: CINTURA_ATENCION.f, riesgo: CINTURA_RIESGO_ELEVADO.f };
}

export function assessWaist(cm: number | null | undefined, sex: Sex): WaistAssessment {
  const review_reasons: string[] = [];

  if (cm === null || cm === undefined || !Number.isFinite(cm) || cm <= 0) {
    return {
      cm: null,
      risk: "no_reportada",
      threshold_cm: null,
      message:
        "No tenemos tu circunferencia de cintura. Es la medida que mejor refleja la grasa " +
        "abdominal, y la puedes tomar en casa con una cinta métrica.",
      review_reasons: [],
    };
  }

  if (cm < CINTURA_MIN_CM || cm > CINTURA_MAX_CM) {
    // No se acepta un dato imposible. Un número mal escrito que el sistema toma por bueno
    // es peor que un hueco: el hueco se ve, el error no.
    return {
      cm: null,
      risk: "no_reportada",
      threshold_cm: null,
      message:
        `La medida que ingresaste (${cm} cm) está fuera del rango plausible. ` +
        "Revísala: se mide en el punto medio entre la última costilla y el hueso de la cadera.",
      review_reasons: [`Circunferencia de cintura fuera de rango (${cm} cm): dato descartado.`],
    };
  }

  const { atencion, riesgo } = umbrales(sex);

  if (cm >= riesgo) {
    review_reasons.push(
      `Circunferencia de cintura ${cm} cm ≥ ${riesgo} cm: RIESGO CARDIOMETABÓLICO ELEVADO. ` +
        `Punto de corte de la cohorte PURE Colombia (6.580 colombianos, 12 años): asociado a ` +
        `${sex === "m" ? "HR 1,76" : "HR 1,41"} de eventos cardiovasculares mayores y diabetes ` +
        `incidente. 🔴 APLICA AUNQUE EL IMC SEA NORMAL — la cintura predice eventos mejor que el IMC.`
    );
    return {
      cm,
      risk: "riesgo_elevado",
      threshold_cm: riesgo,
      message:
        `Tu cintura mide ${cm} cm. En una cohorte de 6.580 colombianos seguidos 12 años, por ` +
        `encima de ${riesgo} cm el riesgo cardiovascular y de diabetes es mayor. ` +
        "Es una señal, no un diagnóstico: la revisa una persona.",
      review_reasons,
    };
  }

  if (cm >= atencion) {
    return {
      cm,
      risk: "atencion",
      threshold_cm: atencion,
      message:
        `Tu cintura mide ${cm} cm. Estás cerca del umbral de riesgo (${riesgo} cm). ` +
        "Es una de las medidas que más se mueve con el plan — y suele moverse antes que la báscula.",
      review_reasons,
    };
  }

  return {
    cm,
    risk: "normal",
    threshold_cm: atencion,
    message:
      `Tu cintura mide ${cm} cm, por debajo del umbral de atención (${atencion} cm). ` +
      "La seguimos midiendo porque es la señal de progreso más honesta que tienes.",
    review_reasons,
  };
}

// ════════════════════════════════════════════════════════════════════════════════
// PROGRESO — por qué esto le importa al usuario cada semana
// ════════════════════════════════════════════════════════════════════════════════

export type WaistProgress = {
  delta_cm: number | null;
  /** true si el dato es implausible → NO se usa para nada. */
  implausible: boolean;
  message: string;
};

/**
 * Compara la cintura de esta semana con la de la semana anterior.
 *
 * 🔴 EL PUNTO ENTERO DE ESTA FUNCIÓN: darle una victoria honesta a quien la báscula no le
 * está dando. Una mujer en fase lútea puede subir 1,5 kg de agua y bajar 1 cm de cintura
 * la misma semana. Si solo miramos la báscula, le decimos que fracasó. **Y no fracasó.**
 */
export function waistProgress(current_cm: number | null, previous_cm: number | null): WaistProgress {
  if (current_cm == null || previous_cm == null) {
    return { delta_cm: null, implausible: false, message: "" };
  }

  const delta = Math.round((current_cm - previous_cm) * 10) / 10;

  if (Math.abs(delta) > CAMBIO_SEMANAL_IMPLAUSIBLE_CM) {
    // Nadie pierde 6 cm de cintura en una semana. Es un error de medición, y tratarlo como
    // real sería mentirle a la persona en la dirección que más ilusión le hace.
    return {
      delta_cm: delta,
      implausible: true,
      message:
        `Tu cintura cambió ${delta > 0 ? "+" : ""}${delta} cm en una semana. Eso no es ` +
        "fisiológicamente posible: probablemente la mediste en un punto distinto. " +
        "Mídela siempre en el mismo sitio: punto medio entre la última costilla y la cadera, " +
        "de pie, soltando el aire.",
    };
  }

  if (delta <= -0.5) {
    return {
      delta_cm: delta,
      implausible: false,
      message: `Bajaste ${Math.abs(delta)} cm de cintura. Eso es grasa abdominal, no agua.`,
    };
  }
  if (delta >= 0.5) {
    return {
      delta_cm: delta,
      implausible: false,
      message: `Tu cintura subió ${delta} cm. Un dato aislado no es una tendencia — lo miramos la próxima semana.`,
    };
  }
  return {
    delta_cm: delta,
    implausible: false,
    message: "Tu cintura se mantuvo. En una semana, eso es normal.",
  };
}

/** Instrucción de medición estandarizada (punto medio costilla–cresta ilíaca, como en PURE). */
export const COMO_MEDIR_LA_CINTURA =
  "De pie, con los brazos a los lados. Pasa la cinta métrica de forma horizontal por el " +
  "punto medio entre la última costilla y el hueso de la cadera (no por el ombligo). " +
  "La cinta debe quedar ajustada, sin apretar la piel. Mide al final de una espiración " +
  "suave — sin meter la barriga.";
