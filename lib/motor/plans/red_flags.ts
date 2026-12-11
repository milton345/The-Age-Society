/**
 * ESTRATIFICACIÓN DE RED FLAGS — qué bloquea y qué solo advierte.
 *
 * ⚠️ BORRADOR TÉCNICO pendiente de RATIFICACIÓN MÉDICA. Esta tabla es una decisión
 * clínica, no de ingeniería: el médico in-house debe aprobarla o corregirla antes
 * del primer usuario real (ver 03_LEGAL_CLINICAL/paquete_aprobacion_medica.md).
 *
 * Dos niveles, con consecuencias distintas:
 *
 *  - BLOQUEANTE  → el plan NO se autogenera. El caso sale del motor y entra a ruta
 *    médica. El admin recibe un placeholder "CASO A REVISIÓN MÉDICA", nunca un plan.
 *    Criterio: la condición puede hacer que un déficit calórico o el ejercicio sean
 *    inseguros, o exige un acto médico (diagnóstico, ajuste de fármaco, laboratorio).
 *
 *  - DE ATENCIÓN → el plan SÍ se autogenera, pero queda marcado `needs_review` con la
 *    señal explícita para que el humano la lea antes de publicar. Criterio: es un
 *    factor relevante para el acompañamiento (sueño, ánimo, lesión), pero no hace
 *    inseguro un plan educativo de hábitos.
 *
 * REGLA DE SEGURIDAD: lo desconocido bloquea. Si aparece una pregunta con `flag`
 * que no esté en esta tabla, `tierFor` devuelve "blocking" por defecto — preferimos
 * frenar de más a dejar pasar una señal clínica sin clasificar.
 */

import { isApproved } from "../clinical_approval";

export type FlagTier = "blocking" | "advisory";

/** Una red flag ya persistida en `questionnaire_responses.red_flags`. */
export type PersistedFlag = {
  /** id de la pregunta que la disparó (p. ej. "conditions", "chest_pain"). */
  question_id: string;
  /** Texto de la pregunta. */
  label: string;
  /** Respuesta que disparó la bandera (etiqueta legible). */
  answer: string;
  /** Instrumento del que viene ('clinical', 'nutrition', 'basic' legado, …). */
  source: string;
};

const TIERS: Record<string, FlagTier> = {
  // ---------- BLOQUEANTES: ruta médica, sin plan automático ----------
  /** Diabetes t1/t2, cardiopatía/HTA no controlada, enf. renal/hepática, TCA. */
  conditions: "blocking",
  /** Embarazo, lactancia o búsqueda de embarazo: requerimientos propios, fuera del motor. */
  pregnant: "blocking",
  /** Dolor de pecho o disnea al esfuerzo: descartar causa cardiaca ANTES de indicar ejercicio. */
  chest_pain: "blocking",
  /** Atracones semanales/diarios: señal de TCA. Un déficit puede empeorar el cuadro. */
  binge: "blocking",
  /**
   * 🔴 CRIBADO SCOFF POSITIVO (≥2 de 5). Bandera DERIVADA: no sale de una respuesta, sale
   * de sumar cinco. Bloquea el motor y manda el caso a un humano.
   *
   * BLOQUEAR NO ES EXCLUIR. La persona no queda fuera del programa: queda fuera del
   * AUTOMATISMO. Es literalmente lo que promete la landing («una alerta clínica no te
   * excluye — significa que un humano la lee»), y es lo contrario de lo que hace un
   * producto de pérdida de peso que no criba: darle una estructura para restringir a
   * quien menos la necesita. Ver lib/questionnaires/scoff.ts.
   */
  scoff: "blocking",
  /**
   * 🔴 GLP-1 EN CURSO. Bloqueante POR DEFECTO — y lo sigue siendo hasta que el médico
   * firme `glp1_track`. Ver `tierFor`: esta entrada es el piso, no la última palabra.
   *
   * Desde v2 del intake, esta pregunta se le hace a TODO EL MUNDO (módulo `clinical`), no
   * solo a Premium. Antes vivía en `premium_advanced`: una usuaria del Básico en
   * semaglutida no era preguntada y recibía un déficit apilado sobre el fármaco.
   */
  glp1_history: "blocking",
  /**
   * 🔴 CONTRADICCIÓN EN LA DECLARACIÓN DE GLP-1: marca el fármaco en su medicación pero
   * dice que nunca lo ha usado. Bandera derivada. Ante la duda no elegimos la respuesta
   * cómoda: bloqueamos y preguntamos. Ver `glp1CrossCheck` en questionnaires/modules.ts.
   */
  glp1_undeclared: "blocking",
  /**
   * Cirugía bariátrica o abdominal mayor: requerimientos nutricionales propios (proteína,
   * micronutrientes, volumen por toma). Un plan genérico de déficit no le sirve y puede
   * hacerle daño. Desde v2 se pregunta de frente y a todo el mundo (`bariatric_surgery`).
   */
  bariatric_surgery: "blocking",
  /** Legado: la cirugía bariátrica venía como opción de la historia de peso de Premium.
   *  Se mantiene para que las respuestas YA PERSISTIDAS con esa bandera sigan bloqueando. */
  weight_attempts: "blocking",
  /**
   * 🔴 MEDICACIÓN DE ALTO RIESGO: insulina, sulfonilureas, corticoides sistémicos,
   * diuréticos, inyectables GLP-1. Todas comparten una cosa: bajo un déficit calórico, la
   * DOSIS puede quedar mal — y ajustar una dosis es un acto médico que este sistema no
   * hace, no puede hacer y no va a hacer. El caso sale del motor.
   */
  meds_high_risk: "blocking",
  /**
   * HIPOGLUCEMIA. Bloquea salvo el caso aislado — ver `tierFor`. Un déficit con ventanas
   * largas sin comer es justo lo que precipita un episodio.
   */
  hypoglycemia: "blocking",
  /** Edad fuera de 18–69: menores de edad NUNCA por motor; >69 exige criterio médico. */
  age: "blocking",

  // ---------- DE ATENCIÓN: genera plan, pero exige lectura humana ----------
  /** Sueño <4h: afecta adherencia y recuperación; se aborda como hábito, no bloquea. */
  sleep_hours: "advisory",
  /** Ánimo bajo persistente: NO bloquea el plan, pero exige contacto humano y ofrecer apoyo. */
  symptoms: "advisory",
  /** Apnea del sueño (dx o sospecha): relevante para el acompañamiento; sugerir valoración. */
  sleep_apnea_dx: "advisory",
  /** Antipsicóticos/estabilizadores: afectan peso y apetito. Contexto para el humano, no
   *  hacen inseguro un plan de hábitos. */
  meds_other: "advisory",
  /** Dolor que limita: el entrenamiento se omite por guardrail aparte; la nutrición sigue. */
  current_pain: "advisory",

  // ---------- NO ESTÁN AQUÍ, Y ES A PROPÓSITO ----------
  // `injuries`: es texto libre y NUNCA produjo una bandera — estaba en esta tabla y el
  // código no la disparaba jamás. Se la maneja donde sí funciona: `trainingBlockReason()`
  // en plans/generator.ts omite el entrenamiento y deja la nutrición. Una tabla con
  // entradas muertas miente sobre lo que el sistema vigila; preferimos que no mienta.
};

/**
 * Nivel de una bandera. Lo NO clasificado bloquea (regla conservadora).
 *
 * ────────────────────────────────────────────────────────────────────────────────
 * 🔴 LA ÚNICA EXCEPCIÓN: GLP-1, Y LA ABRE EL MÉDICO, NO EL INGENIERO.
 *
 * Hoy, una persona que responde "Actualmente" a GLP-1 queda BLOQUEADA: no recibe plan
 * automático y su caso sale a ruta médica. Esa es la postura segura por defecto, y es
 * la que rige mientras `glp1_track` no esté firmado.
 *
 * Cuando el médico firme `glp1_track` en `lib/clinical_approval.ts`, esta bandera pasa a
 * DE ATENCIÓN: el motor sí genera plan — pero un plan que **no apila déficit calórico
 * sobre el fármaco**, sube la proteína un 15% y vuelve el entrenamiento de fuerza no
 * negociable (ver `lib/engine/glp1.ts` y `lib/engine/nutrition.ts`). El plan sigue
 * marcado `needs_review`: nadie lo publica sin que un humano lo lea.
 *
 * **Firmar `glp1_track` cambia a quién atiende el motor.** Está escrito aquí, en una sola
 * línea, a propósito: para que quien firme sepa exactamente qué está abriendo. Y para que
 * si algún día hay que cerrarlo, se cierre quitando una firma — no reescribiendo el motor.
 *
 * El motor no prescribe, no dosifica y no opina sobre el fármaco. Solo acompaña a quien ya
 * lo está tomando, y protege lo que el fármaco pone en riesgo: el músculo.
 */
export function tierFor(questionId: string, answer?: string): FlagTier {
  if (questionId === "glp1_history") {
    return isApproved("glp1_track") ? "advisory" : "blocking";
  }
  /**
   * 🟡 HIPOGLUCEMIA AISLADA — la única bandera cuyo nivel depende de la RESPUESTA.
   *
   * "Con frecuencia" o "confirmada por un médico" → ruta médica, sin discusión.
   * "Alguna vez, de forma aislada" → no mandamos a un médico a media Colombia por un bajón
   * de azúcar aislado; sería ruido y no protege a nadie. Lo que hacemos es más útil: el
   * motor LIMITA el déficit al 10% (ver `hypoglycemia_history` en engine/nutrition.ts) y el
   * plan queda marcado para lectura humana. Se atenúa la causa, no se dispara la alarma.
   *
   * 🔴 Este matiz es una decisión clínica. El médico firmante lo ratifica o lo cambia.
   */
  if (questionId === "hypoglycemia" && answer) {
    if (isolatedHypoglycemia(answer)) return "advisory";
    return "blocking";
  }
  return TIERS[questionId] ?? "blocking";
}

/** ¿La respuesta de hipoglucemia es el caso aislado? Robusto al texto guardado (label o value). */
export function isolatedHypoglycemia(answer: string): boolean {
  const a = answer.toLowerCase();
  return a === "occasional" || a.includes("aislada");
}

/** Separa las banderas persistidas en bloqueantes y de atención. */
export function splitFlags(flags: PersistedFlag[]): {
  blocking: PersistedFlag[];
  advisory: PersistedFlag[];
} {
  const blocking: PersistedFlag[] = [];
  const advisory: PersistedFlag[] = [];
  for (const f of flags) {
    (tierFor(f.question_id, f.answer) === "blocking" ? blocking : advisory).push(f);
  }
  return { blocking, advisory };
}

/** Texto legible de una bandera, para el admin y la traza. */
export function describeFlag(f: PersistedFlag): string {
  return `[${f.source}] ${f.label} → ${f.answer}`;
}
