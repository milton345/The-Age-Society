/**
 * TENDENCIA DE PESO — porque la báscula miente y el motor le estaba creyendo.
 *
 * ⚠️ BORRADOR pendiente de firma médica (artefacto `weight_trend`).
 *
 * ════════════════════════════════════════════════════════════════════════════════
 * EL BUG QUE ARREGLA
 *
 * `lib/plans/adjust.ts` decide si recortar o subir calorías comparando **dos puntos de
 * báscula**. Un punto de báscula NO es tu peso: es tu peso **más agua**.
 *
 * Lo que mueve la báscula de una semana a otra, en orden de magnitud:
 *
 *   1. **Agua.** Glucógeno (cada gramo retiene ~3 g de agua), sal, carbohidratos, calor,
 *      alcohol, estrés (cortisol), inflamación por entrenar duro.
 *   2. **Contenido intestinal.** Fibra, tránsito.
 *   3. 🔴 **Fase lútea del ciclo menstrual.** Retención hídrica de **1–2 kg**, sistemática,
 *      todos los meses, en la mitad de nuestros usuarios.
 *   4. …y en el último lugar, **la grasa**, que es lo único que queríamos medir.
 *
 * Un déficit de 500 kcal/día produce ~0,45 kg de grasa por semana. **El ruido de agua es
 * TRES O CUATRO VECES más grande que la señal.**
 *
 * → **Consecuencia real:** una mujer en fase lútea sube 1,5 kg de agua, el motor lo lee
 *   como "no estás perdiendo" o incluso "estás ganando", y **le recorta calorías a alguien
 *   que sí estaba perdiendo grasa.** La castiga por su fisiología. Y ella lo vive como
 *   fracaso.
 *
 * ════════════════════════════════════════════════════════════════════════════════
 * LO QUE HACEMOS
 *
 * **Una media móvil exponencial (EMA)** — la misma idea de *The Hacker's Diet* de John
 * Walker, que llevan usando las apps de peso serias (Libra, Happy Scale) desde hace años,
 * y que casi ningún producto "clínico" implementa.
 *
 *   tendencia(hoy) = α · peso(hoy) + (1 − α) · tendencia(anterior)
 *
 * Con α = 0,35: cada medición pesa un tercio, y el resto es historia. El agua entra y sale;
 * la grasa se queda. **La media la ve; la báscula no.**
 *
 * 🔴 **Y la regla que más importa: con MENOS DE 3 CHECK-INS NO SE AJUSTAN CALORÍAS.**
 * Hoy el motor ajusta desde la semana 2, con dos puntos. Con dos puntos no hay tendencia:
 * hay una raya entre dos números, y uno de ellos es agua.
 *
 * ════════════════════════════════════════════════════════════════════════════════
 * POR QUÉ ESTO ES MEJOR QUE MEDIR LA CINTURA (que se fue al Premium)
 *
 * No requiere que el usuario compre nada, aprenda nada, ni haga nada nuevo. **Usa el dato
 * que ya nos está dando** — y lo lee bien. Es gratis, es invisible, y arregla el fallo en
 * la raíz en vez de compensarlo con otra medida.
 */

export type WeightPoint = {
  week: number;
  kg: number;
};

/**
 * Factor de suavizado. 0,35 ≈ la medición de hoy pesa un tercio; el resto es historia.
 * Más bajo = más suave pero más lento en reaccionar a un cambio real.
 */
export const ALPHA = 0.35;

/** 🔴 Con menos de esto, NO se ajustan calorías por ritmo. No hay tendencia: hay ruido. */
export const MIN_PUNTOS_PARA_TENDENCIA = 3;

/**
 * 🔴 EL UMBRAL QUE MÁS IMPORTA DE TODO ESTE ARCHIVO.
 *
 * Un déficit agresivo (750 kcal/día) produce ~0,7 kg de grasa por semana. Un salto de
 * báscula de 1 kg o más, de una semana a la siguiente, **no es grasa**: es agua.
 *
 * Y la regla que sale de ahí: **la semana en que la báscula salta, NO se ajustan calorías.**
 * Se espera. Porque actuar sobre ruido no es actuar: es hacer daño con confianza.
 */
export const SALTO_SEMANAL_SOSPECHOSO_KG = 1.0;

/** Peso plausible en un adulto. Fuera de esto, el dato se descarta. */
export const PESO_MIN_KG = 30;
export const PESO_MAX_KG = 300;

export type WeightTrend = {
  /** La tendencia suavizada de hoy. Esto es "tu peso". */
  trend_kg: number | null;
  /** La última lectura cruda de báscula. Esto NO es tu peso: es tu peso más agua. */
  scale_kg: number | null;
  /** Cuánto se desvía la báscula de la tendencia. Grande = agua, no grasa. */
  noise_kg: number | null;
  /**
   * Ritmo de cambio de la TENDENCIA (EMA), en % del peso por semana.
   * Estimador CONSERVADOR: la EMA va con retraso, así que subestima el ritmo real.
   * Es el correcto para decidir un RECORTE — errar por poco es errar del lado seguro.
   */
  rate_pct_per_week: number | null;
  /**
   * 🔴 Ritmo CRUDO sobre la ventana completa (primer peso → último peso), en %/semana.
   *
   * Estimador SENSIBLE, y existe por una razón concreta: la EMA amortigua tanto que
   * **apagaba la alarma de pérdida acelerada.** Alguien cayendo 1,6%/semana aparecía como
   * 1,0% en la tendencia, por debajo del umbral, y nadie se enteraba.
   *
   * En una ventana de varias semanas el agua se promedia; lo que queda es el cambio real.
   * Este es el número que se usa para DEVOLVER comida — nunca para quitarla.
   */
  rate_raw_pct_per_week: number | null;
  /** Salto crudo de báscula respecto a la semana anterior. Grande = agua. */
  last_jump_kg: number | null;
  /**
   * 🔴 false → NO se RECORTAN calorías. Es la salvaguarda principal.
   *
   * Ojo a la asimetría, que es deliberada: esto frena el RECORTE, no la ALARMA. Si la
   * tendencia dice que la persona se está desplomando, se le suben las calorías aunque la
   * semana sea ruidosa. No actuar también tiene un costo — y no es el mismo costo en las
   * dos direcciones. Quitarle comida a alguien por un dato falso hace daño; devolvérsela
   * por un dato dudoso, no.
   */
  usable_for_adjustment: boolean;
  /** Por qué no se puede ajustar, si es el caso. */
  hold_reason: "pocos_datos" | "semana_ruidosa" | null;
  points_used: number;
  /** Qué decirle a la persona. En castellano, sin jerga. */
  message: string;
  review_reasons: string[];
};

const round1 = (x: number) => Math.round(x * 10) / 10;
const round2 = (x: number) => Math.round(x * 100) / 100;

/**
 * Calcula la tendencia a partir de todos los check-ins con peso.
 * `points` puede venir en cualquier orden; se ordena por semana.
 */
export function computeWeightTrend(points: WeightPoint[]): WeightTrend {
  const review_reasons: string[] = [];

  // Descartar lo imposible antes de tocar nada. Un dato absurdo que el sistema toma por
  // bueno es peor que un hueco: el hueco se ve, el error no.
  const valid = points
    .filter((p) => Number.isFinite(p.kg) && p.kg >= PESO_MIN_KG && p.kg <= PESO_MAX_KG)
    .sort((a, b) => a.week - b.week);

  const descartados = points.length - valid.length;
  if (descartados > 0) {
    review_reasons.push(
      `${descartados} ${descartados === 1 ? "registro de peso" : "registros de peso"} fuera de ` +
        `rango (${PESO_MIN_KG}–${PESO_MAX_KG} kg): descartados, no se usaron para nada.`
    );
  }

  if (valid.length === 0) {
    return {
      trend_kg: null, scale_kg: null, noise_kg: null, rate_pct_per_week: null,
      rate_raw_pct_per_week: null,
      last_jump_kg: null, usable_for_adjustment: false, hold_reason: "pocos_datos",
      points_used: 0,
      message: "Todavía no tenemos pesos registrados.",
      review_reasons,
    };
  }

  // ── La media móvil exponencial.
  let trend = valid[0].kg;
  const serie: { week: number; trend: number }[] = [{ week: valid[0].week, trend }];
  for (let i = 1; i < valid.length; i++) {
    trend = ALPHA * valid[i].kg + (1 - ALPHA) * trend;
    serie.push({ week: valid[i].week, trend });
  }

  const scale_kg = round1(valid[valid.length - 1].kg);
  const trend_kg = round1(trend);
  const noise_kg = round1(scale_kg - trend_kg);
  const last_jump_kg =
    valid.length >= 2 ? round1(valid[valid.length - 1].kg - valid[valid.length - 2].kg) : null;

  // ── ¿Podemos ajustar? Dos puertas, y las dos tienen que estar abiertas.
  if (valid.length < MIN_PUNTOS_PARA_TENDENCIA) {
    return {
      trend_kg, scale_kg, noise_kg, rate_pct_per_week: null, rate_raw_pct_per_week: null,
      last_jump_kg,
      usable_for_adjustment: false, hold_reason: "pocos_datos",
      points_used: valid.length,
      message:
        `Llevas ${valid.length} ${valid.length === 1 ? "check-in" : "check-ins"}. ` +
        "Todavía no tocamos tus calorías: con tan pocos datos, lo que se ve en la báscula es " +
        "sobre todo agua, no grasa. Necesitamos al menos tres semanas para saber qué está " +
        "pasando de verdad.",
      review_reasons,
    };
  }

  // ── Ritmo, calculado sobre la TENDENCIA, no sobre la báscula.
  //
  // 🔴 SE CALCULA ANTES DE LA PUERTA, Y A PROPÓSITO. Antes se devolvía `null` en semana
  // ruidosa — y eso abría un hueco de seguridad silencioso: alguien que pierde 1,2 kg CADA
  // semana tiene TODAS las semanas marcadas como ruidosas, el ritmo nunca se calculaba, y
  // el motor no le subía las calorías JAMÁS. Se quedaba congelado viendo a una persona
  // desplomarse. El ruido semanal invalida un RECORTE; no invalida una alarma.
  const primera = serie[0];
  const ultima = serie[serie.length - 1];
  const semanas = ultima.week - primera.week;

  let rate_pct_per_week: number | null = null;
  if (semanas > 0 && primera.trend > 0) {
    rate_pct_per_week = round2(((primera.trend - ultima.trend) / primera.trend) * 100 / semanas);
  }

  // El crudo, sobre los pesos de verdad. Sin suavizar. Es el que dispara la alarma.
  const kgPrimero = valid[0].kg;
  const kgUltimo = valid[valid.length - 1].kg;
  let rate_raw_pct_per_week: number | null = null;
  if (semanas > 0 && kgPrimero > 0) {
    rate_raw_pct_per_week = round2(((kgPrimero - kgUltimo) / kgPrimero) * 100 / semanas);
  }

  // 🔴 LA SEGUNDA PUERTA: la semana en que la báscula salta, NO se RECORTA nada.
  //
  // No pretendemos "ver a través" del ruido: con cuatro puntos y un salto de 1,2 kg, NADIE
  // puede. Lo honesto no es adivinar mejor — es **no actuar sobre ruido**.
  //
  // Este es el caso de la fase lútea: la persona SÍ está perdiendo grasa, la báscula dice
  // que subió, y el motor —antes— le habría recortado calorías por su fisiología.
  if (last_jump_kg !== null && Math.abs(last_jump_kg) >= SALTO_SEMANAL_SOSPECHOSO_KG) {
    review_reasons.push(
      `Salto de báscula de ${last_jump_kg > 0 ? "+" : ""}${last_jump_kg} kg en una semana: ` +
        "fisiológicamente NO puede ser grasa (un déficit agresivo mueve ~0,7 kg/sem como mucho). " +
        "🔴 El motor NO ajustó calorías esta semana. Causas típicas: glucógeno, sal, " +
        "inflamación por entrenar, tránsito, o fase lútea del ciclo menstrual."
    );
    return {
      trend_kg, scale_kg, noise_kg, rate_pct_per_week, rate_raw_pct_per_week, last_jump_kg,
      usable_for_adjustment: false, hold_reason: "semana_ruidosa",
      points_used: valid.length,
      message:
        `Tu báscula ${last_jump_kg > 0 ? "subió" : "bajó"} ${Math.abs(last_jump_kg)} kg en una ` +
        `semana, pero tu tendencia va en ${trend_kg} kg. **Eso es agua, no grasa.** ` +
        "La grasa no se mueve tan rápido — ni para arriba ni para abajo.\n\n" +
        "Puede ser glucógeno, sal, inflamación por entrenar, el tránsito intestinal, o el punto " +
        "del ciclo en el que estés. **Esta semana no te tocamos las calorías.** No tendría " +
        "sentido cambiarte el plan por un dato que no es tuyo: es del agua.",
      review_reasons,
    };
  }

  // ── El mensaje. Lo importante: separar la báscula de la tendencia.
  const partes: string[] = [];

  if (Math.abs(noise_kg) >= SALTO_SEMANAL_SOSPECHOSO_KG) {
    // 🔴 Aquí está el corazón de todo esto.
    partes.push(
      `Tu báscula marca ${scale_kg} kg, pero tu tendencia real va en ${trend_kg} kg. ` +
        `Esa diferencia de ${Math.abs(noise_kg)} kg es **agua, no grasa**: glucógeno, sal, ` +
        "inflamación por entrenar, tránsito intestinal, o el punto del ciclo en el que estés. " +
        "Un déficit no puede mover la grasa tan rápido — ni para arriba ni para abajo."
    );
  } else {
    partes.push(`Tu tendencia va en ${trend_kg} kg (la báscula marcó ${scale_kg} kg).`);
  }

  if (rate_pct_per_week !== null) {
    if (rate_pct_per_week > 0.05) {
      partes.push(`Estás bajando ${Math.abs(rate_pct_per_week)} % de tu peso por semana.`);
    } else if (rate_pct_per_week < -0.05) {
      partes.push(
        `Tu tendencia está subiendo ${Math.abs(rate_pct_per_week)} % por semana. ` +
          "Eso sí es una señal — un dato aislado no lo era."
      );
    } else {
      partes.push("Tu tendencia está estable. No es un fracaso: es información.");
    }
  }

  return {
    trend_kg, scale_kg, noise_kg, rate_pct_per_week, rate_raw_pct_per_week, last_jump_kg,
    usable_for_adjustment: true, hold_reason: null,
    points_used: valid.length,
    message: partes.join(" "),
    review_reasons,
  };
}

/**
 * ¿Este salto de báscula es fisiológicamente posible como grasa?
 *
 * Un déficit agresivo (750 kcal/día) da ~0,7 kg de grasa por semana. Todo lo que exceda eso
 * de forma brusca **no es grasa** — y decirle a alguien que "ganó 2 kg" cuando ganó 2 litros
 * es la forma más rápida de que abandone.
 */
export function esSaltoDeAgua(deltaKg: number): boolean {
  return Math.abs(deltaKg) >= SALTO_SEMANAL_SOSPECHOSO_KG;
}
