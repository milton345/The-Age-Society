export type QuestionOption = { value: string; label: string; flag?: boolean };

/** Condición de visibilidad de una pregunta según otra respuesta. */
export type ShowIf = { questionId: string; values?: string[]; notValues?: string[] };

export type Question = {
  id: string;
  section: string;
  text: string;
  type: "single" | "multi" | "number" | "text";
  required?: boolean;
  options?: QuestionOption[];
  flagAbove?: number;
  flagBelow?: number;
  placeholder?: string;
  hint?: string;
  showIf?: ShowIf;
};

export type QuestionnaireKey =
  | "profile" | "nutrition" | "training" | "clinical" | "premium_advanced"
  | "basic" | "premium"; // legados (respuestas históricas)

export type RedFlag = { question_id: string; label: string; answer: string };

export type Answers = Record<string, string | string[] | number>;

export type Questionnaire = {
  key: QuestionnaireKey;
  version: number;
  title: string;
  clinicalApproval: "pending_medical_review" | "approved";
  questions: Question[];
  /**
   * 🔴 BANDERAS DERIVADAS — las que NO salen de una sola respuesta.
   *
   * El evaluador por defecto marca una bandera cuando una opción tiene `flag: true`. Eso
   * sirve para «¿tienes dolor de pecho?» y no sirve para un instrumento con punto de corte:
   * SCOFF se lee sumando cinco respuestas, no una. Marcar cada ítem por separado
   * convertiría un cribado en cinco alarmas y perdería justo la señal que importa.
   *
   * Aquí vive esa lógica, tipada y auditable. Los ids que puede emitir se declaran en
   * `derivedFlagIds` para que el guardado los reconozca como banderas legítimas del módulo
   * aunque no correspondan a ninguna pregunta.
   */
  deriveFlags?: (answers: Answers) => RedFlag[];
  /** Ids de bandera que `deriveFlags` puede emitir (no son ids de pregunta). */
  derivedFlagIds?: string[];
};

/** Valores de opción que son mutuamente excluyentes con el resto (p. ej. "Ninguna"). */
export const EXCLUSIVE_OPTION_VALUES = new Set(["none", "nothing", "never"]);

/** ¿La pregunta es visible dadas las respuestas actuales? */
export function isVisible(q: Question, answers: Answers): boolean {
  if (!q.showIf) return true;
  const raw = answers[q.showIf.questionId];
  const selected = Array.isArray(raw)
    ? raw.map(String)
    : [raw === undefined || raw === null ? "" : String(raw)];
  if (q.showIf.values) return q.showIf.values.some((v) => selected.includes(v));
  if (q.showIf.notValues) return !q.showIf.notValues.some((v) => selected.includes(v));
  return true;
}

/** Elimina respuestas de preguntas ocultas (evita datos huérfanos/contradictorios). */
export function pruneHiddenAnswers(q: Questionnaire, answers: Answers): Answers {
  const byId = new Map(q.questions.map((question) => [question.id, question]));
  const clean: Answers = {};
  for (const [id, value] of Object.entries(answers)) {
    const question = byId.get(id);
    if (!question) continue;
    if (!isVisible(question, answers)) continue;
    clean[id] = value;
  }
  return clean;
}

/**
 * Evaluación declarativa de red flags. Se ejecuta SIEMPRE en servidor.
 * Incluye las banderas derivadas del instrumento (`deriveFlags`), si las hay.
 */
export function evaluateRedFlags(q: Questionnaire, answers: Answers): RedFlag[] {
  const flags: RedFlag[] = [];
  for (const question of q.questions) {
    if (!isVisible(question, answers)) continue;
    const raw = answers[question.id];
    if (raw === undefined || raw === null || raw === "") continue;

    if (question.type === "number") {
      const n = Number(raw);
      if (
        (question.flagAbove !== undefined && n > question.flagAbove) ||
        (question.flagBelow !== undefined && n < question.flagBelow)
      ) {
        flags.push({ question_id: question.id, label: question.text, answer: String(n) });
      }
      continue;
    }

    const selected = Array.isArray(raw) ? raw.map(String) : [String(raw)];
    const flagged = (question.options ?? []).filter(
      (o) => o.flag && selected.includes(o.value)
    );
    for (const o of flagged) {
      flags.push({ question_id: question.id, label: question.text, answer: o.label });
    }
  }

  // Banderas derivadas (SCOFF, cruce GLP-1). Van al final: se calculan sobre las
  // respuestas, no sobre las banderas.
  if (q.deriveFlags) flags.push(...q.deriveFlags(answers));

  return flags;
}
