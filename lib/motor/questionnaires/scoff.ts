/**
 * SCOFF — cribado de trastorno de la conducta alimentaria (TCA).
 *
 * ⚠️ BORRADOR TÉCNICO pendiente de RATIFICACIÓN MÉDICA. El instrumento, el punto de corte
 * y la consecuencia son decisiones clínicas, no de ingeniería.
 *
 * ─── QUÉ ES Y QUÉ NO ES ────────────────────────────────────────────────────────────────
 * SCOFF es un CRIBADO, no un diagnóstico. Un resultado positivo NO dice que la persona
 * tenga un TCA: dice que su caso no puede pasar por un motor automático de déficit
 * calórico sin que un humano lo lea antes.
 *
 * El motor no diagnostica. Esta función devuelve un número y una bandera; el diagnóstico,
 * si lo hay, lo hace un profesional.
 *
 * ─── POR QUÉ ESTÁ AQUÍ ─────────────────────────────────────────────────────────────────
 * Un programa de pérdida de peso es exactamente el lugar donde una persona con un TCA
 * activo busca permiso. Sin cribado, el producto puede reclutarla y darle una estructura
 * para restringir. Ese es el daño más grave que este sistema puede hacer, y es barato de
 * prevenir: cinco preguntas.
 *
 * ─── INSTRUMENTO ───────────────────────────────────────────────────────────────────────
 * Versión española validada (García-Campayo et al., 2005 — PMID 16185998), derivada del
 * SCOFF original (Morgan, Reid & Lacey, 1999). Cinco ítems dicotómicos.
 *
 * PUNTO DE CORTE: ≥2 respuestas afirmativas. Es el corte del instrumento original y el
 * usado en la validación española. 🔴 El médico firmante debe ratificarlo o corregirlo.
 *
 * ─── CONSECUENCIA (y lo que NO es) ─────────────────────────────────────────────────────
 * ≥2 positivos ⇒ bandera BLOQUEANTE: el motor no autogenera plan, el caso sale a revisión
 * humana. **No es una exclusión automática del programa.** Es coherente con la promesa
 * pública: «una alerta clínica no te excluye — significa que un humano la lee».
 * El protocolo de qué se le dice a esa persona vive en
 * 03_LEGAL_CLINICAL/protocolo_escalamiento_red_flags.md, y también se firma.
 */

import type { Answers, Question, RedFlag } from "./types";

/** Punto de corte del instrumento. Pendiente de ratificación médica. */
export const SCOFF_CUTOFF = 2;

/** Ids de los cinco ítems, en orden. El acrónimo (Sick-Control-One stone-Fat-Food). */
export const SCOFF_ITEM_IDS = [
  "scoff_sick",
  "scoff_control",
  "scoff_stone",
  "scoff_fat",
  "scoff_food",
] as const;

/** Id de la bandera DERIVADA (no es una pregunta: es el resultado del cribado). */
export const SCOFF_FLAG_ID = "scoff";

const YES_NO = [
  { value: "no", label: "No" },
  // Ojo: NINGÚN ítem lleva `flag: true`. Una sola respuesta afirmativa NO es una bandera.
  // La bandera es el AGREGADO (≥2), y la calcula `scoffFlag()`. Marcar los ítems uno por
  // uno rompería el instrumento: convertiría un cribado de 5 preguntas en 5 alarmas.
  { value: "yes", label: "Sí" },
];

/**
 * Los cinco ítems, redactados según la validación española.
 * Sección propia y hint explícito: la persona tiene derecho a saber por qué se le pregunta.
 */
export const SCOFF_QUESTIONS: Question[] = [
  {
    id: "scoff_sick",
    section: "Relación con la comida",
    text: "¿Se provoca el vómito porque se siente demasiado lleno/a?",
    type: "single",
    required: true,
    options: YES_NO,
    hint: "Estas cinco preguntas son un cribado estándar. No son un diagnóstico y no te excluyen del programa: si alguna se activa, un profesional revisa tu caso antes de darte un plan.",
  },
  {
    id: "scoff_control",
    section: "Relación con la comida",
    text: "¿Le preocupa haber perdido el control sobre la cantidad que come?",
    type: "single",
    required: true,
    options: YES_NO,
  },
  {
    id: "scoff_stone",
    section: "Relación con la comida",
    text: "¿Ha perdido recientemente más de 6 kg en un periodo de tres meses?",
    type: "single",
    required: true,
    options: YES_NO,
  },
  {
    id: "scoff_fat",
    section: "Relación con la comida",
    text: "¿Cree que está gordo/a aunque otras personas digan que está demasiado delgado/a?",
    type: "single",
    required: true,
    options: YES_NO,
  },
  {
    id: "scoff_food",
    section: "Relación con la comida",
    text: "¿Diría que la comida domina su vida?",
    type: "single",
    required: true,
    options: YES_NO,
  },
];

/** Número de respuestas afirmativas (0–5). Los ítems sin responder cuentan como "no". */
export function scoffScore(answers: Answers): number {
  let score = 0;
  for (const id of SCOFF_ITEM_IDS) {
    if (String(answers[id] ?? "") === "yes") score++;
  }
  return score;
}

/** ¿El cribado es positivo? (≥ punto de corte). */
export function scoffPositive(answers: Answers): boolean {
  return scoffScore(answers) >= SCOFF_CUTOFF;
}

/**
 * Bandera derivada del cribado. Devuelve `null` si es negativo.
 * El `question_id` es `scoff` (agregado), no el de un ítem: el admin ve el resultado del
 * instrumento, no cinco alarmas sueltas.
 */
export function scoffFlag(answers: Answers): RedFlag | null {
  const score = scoffScore(answers);
  if (score < SCOFF_CUTOFF) return null;
  return {
    question_id: SCOFF_FLAG_ID,
    label: "Cribado SCOFF de conducta alimentaria",
    answer: `${score} de 5 respuestas afirmativas (punto de corte: ${SCOFF_CUTOFF}) — requiere revisión humana, NO es un diagnóstico ni una exclusión`,
  };
}
