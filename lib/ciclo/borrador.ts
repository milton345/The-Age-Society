/**
 * BORRADOR DE LA SEMANA SIGUIENTE (viernes), a partir del plan firmado, la preconsulta y
 * los check-ins. Es el motor de siempre (ajuste por tendencia + generador): calcula y
 * propone. El médico lo lee junto al resumen y la nota del entrenador, y firma.
 *
 * Puro: sin Supabase. Si el motor bloquea (señal clínica), no hay borrador: el caso va a
 * revisión médica, igual que en el plan de la consulta.
 */
import { computeAdjustment, type CheckinRecord } from "../motor/plans/adjust";
import { generateDraftPlan } from "../motor/plans/generator";
import type { PersistedFlag } from "../motor/plans/red_flags";
import type { WeeklyPlan } from "../motor/plans/types";
import type { Answers } from "../motor/questionnaires/types";

export type CheckinFila = {
  week_of: string;
  weight_kg: number | null;
  adherence_training: number | null;
  adherence_nutrition: number | null;
  energy: number | null;
  notes: string | null;
  created_at: string;
};

export type EntradaBorrador = {
  respuestas: Answers;
  banderas: PersistedFlag[];
  semanaAnterior: number | null;
  checkins: CheckinFila[];
};

export type Borrador =
  | { bloqueado: true; razones: string[] }
  | { bloqueado: false; semana: number; weeklyPlan: WeeklyPlan; contenido: string; motorDraft: Record<string, unknown>; revisar: string[] };

/** De la fila de la base al formato del motor: del MÁS RECIENTE al más antiguo, semana 1 = el más viejo. */
export function aCheckinsMotor(filas: CheckinFila[]): CheckinRecord[] {
  const ord = [...filas].sort((a, b) => b.week_of.localeCompare(a.week_of) || b.created_at.localeCompare(a.created_at));
  return ord.map((c, i) => ({
    week_number: ord.length - i,
    adherence_nutrition: c.adherence_nutrition,
    adherence_training: c.adherence_training,
    energy: c.energy,
    weight_kg: c.weight_kg,
    details: c.notes ? { hardest: c.notes } : null,
    created_at: c.created_at,
  }));
}

export function borradorSemanal(e: EntradaBorrador): Borrador {
  const semana = (e.semanaAnterior ?? 0) + 1;
  const ajuste = computeAdjustment(e.respuestas, aCheckinsMotor(e.checkins));
  const d = generateDraftPlan(e.respuestas, semana, e.banderas, ajuste);
  if (d.blocked || !d.plan) return { bloqueado: true, razones: d.review_reasons };
  const plan: WeeklyPlan = {
    ...d.plan,
    adjustments_note: ajuste.changes.length ? ajuste.changes.join(" ") : d.plan.adjustments_note,
  };
  return {
    bloqueado: false,
    semana,
    weeklyPlan: plan,
    contenido: d.content_md.split("── NOTAS PARA REVISIÓN INTERNA")[0].trim(),
    motorDraft: { template: d.template_id, targets: d.targets, review: d.review_reasons, ajuste: { cambios: ajuste.changes, kcalFactor: ajuste.kcalFactor } },
    revisar: [...d.review_reasons, ...ajuste.reviewReasons],
  };
}
