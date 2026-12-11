/**
 * SCORE ELEVIA — el número-ancla del producto (0–100).
 * Se calcula del check-in v2 semanal. No es un indicador médico: es una métrica
 * de adherencia y bienestar diseñada para que el usuario tenga un norte visible.
 *
 * Composición (pesos suman 100):
 *  - Adherencia nutrición  30
 *  - Adherencia entreno    25
 *  - Energía               15
 *  - Sueño                 15
 *  - Estrés (invertido)    10
 *  - Digestión              5
 * Cada componente se normaliza de escala 1–10 a 0–1 y se pondera.
 */

export type CheckinScales = {
  adherence_nutrition?: number;
  adherence_training?: number;
  energy?: number;
  sleep?: number;
  stress?: number; // 1 bien, 10 mal → se invierte
  digestion?: number;
};

const WEIGHTS = {
  adherence_nutrition: 30,
  adherence_training: 25,
  energy: 15,
  sleep: 15,
  stress: 10, // invertido
  digestion: 5,
} as const;

function norm(v: number | undefined, fallback = 5): number {
  const n = typeof v === "number" && !Number.isNaN(v) ? v : fallback;
  return Math.min(Math.max(n, 1), 10) / 10;
}

export function computeScore(c: CheckinScales): number {
  let total = 0;
  total += norm(c.adherence_nutrition) * WEIGHTS.adherence_nutrition;
  total += norm(c.adherence_training) * WEIGHTS.adherence_training;
  total += norm(c.energy) * WEIGHTS.energy;
  total += norm(c.sleep) * WEIGHTS.sleep;
  // Estrés invertido (1 = tranquilo, 10 = muy estresado). Antes era (1 - norm(stress)),
  // que con estrés=1 daba 0.9 y hacía que el Score NUNCA pudiera llegar a 100.
  total += norm(11 - (c.stress ?? 5)) * WEIGHTS.stress;
  total += norm(c.digestion) * WEIGHTS.digestion;
  return Math.round(Math.min(Math.max(total, 0), 100));
}

/** Banda cualitativa para el copy del dashboard. */
export function scoreBand(score: number): { label: string; tone: "green" | "gold" | "red" } {
  if (score >= 80) return { label: "Excelente semana", tone: "green" };
  if (score >= 60) return { label: "Buen ritmo", tone: "gold" };
  if (score >= 40) return { label: "Vamos ajustando", tone: "gold" };
  return { label: "Semana difícil — estamos contigo", tone: "red" };
}

/** Tendencia entre dos semanas (para la flecha ↑↓ del dashboard). */
export function scoreDelta(current: number, previous?: number): number | null {
  if (previous === undefined || previous === null) return null;
  return current - previous;
}
