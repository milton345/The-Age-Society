import { BASIC_QUESTIONNAIRE } from "./basic";
import { PREMIUM_QUESTIONNAIRE } from "./premium";
import { MODULES } from "./modules";
import type { Answers, Questionnaire } from "./types";

const BY_KEY: Record<string, Questionnaire> = {
  basic: BASIC_QUESTIONNAIRE,   // legado
  premium: PREMIUM_QUESTIONNAIRE, // legado
  ...MODULES,
};

export type FormattedAnswer = {
  section: string;
  question: string;
  answer: string;
  flagged: boolean;
};

/** Convierte {question_id: value} en texto legible usando la definición del instrumento. */
export function formatAnswers(questionnaireKey: string, answers: Answers): FormattedAnswer[] {
  const q = BY_KEY[questionnaireKey];
  if (!q) {
    return Object.entries(answers).map(([id, v]) => ({
      section: "—",
      question: id,
      answer: Array.isArray(v) ? v.join(", ") : String(v),
      flagged: false,
    }));
  }

  const out: FormattedAnswer[] = [];
  for (const question of q.questions) {
    const raw = answers[question.id];
    if (raw === undefined || raw === null || raw === "") continue;

    let answer: string;
    let flagged = false;

    if (question.options) {
      const selected = Array.isArray(raw) ? raw.map(String) : [String(raw)];
      const labels = selected.map((v) => {
        const opt = question.options!.find((o) => o.value === v);
        if (opt?.flag) flagged = true;
        return opt?.label ?? v;
      });
      answer = labels.join(", ");
    } else if (question.type === "number") {
      const n = Number(raw);
      answer = String(n);
      if (
        (question.flagAbove !== undefined && n > question.flagAbove) ||
        (question.flagBelow !== undefined && n < question.flagBelow)
      ) {
        flagged = true;
      }
    } else {
      answer = String(raw);
    }

    out.push({ section: question.section, question: question.text, answer, flagged });
  }
  return out;
}
