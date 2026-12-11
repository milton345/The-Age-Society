/**
 * PRECONSULTA — TAS-P01 §3.
 *
 * Flujo = intake v3 del motor (módulos profile, nutrition, training, clinical,
 * premium_advanced, SIN tocar sus preguntas: cambiarlas invalidaría `intake_modules`)
 * + un módulo TAS (`tas_motivo`) con lo que P01 pide y el intake de Elevia no tenía:
 * motivo de consulta, metas, carcinoma medular de tiroides/MEN2, pancreatitis previa y
 * presión arterial en casa.
 *
 * `resumenPreconsulta` corre en el SERVIDOR sobre las respuestas guardadas (el paciente
 * no puede mandar un resumen falsificado). No diagnostica: ordena señales para el médico.
 */
import { MODULES, PREMIUM_FLOW } from "./motor/questionnaires/modules";
import { evaluateRedFlags, pruneHiddenAnswers, type Answers, type Question, type Questionnaire } from "./motor/questionnaires/types";
import { scoffPositive, scoffScore } from "./motor/questionnaires/scoff";
import { splitFlags, type PersistedFlag } from "./motor/plans/red_flags";
import { findriscFromAnswers } from "./motor/engine/findrisc";
import { assessWaist } from "./motor/engine/waist";
import { bmiOf } from "./motor/engine/protein";
import { isApproved } from "./motor/clinical_approval";
import type { Sex } from "./motor/engine/nutrition";

export const PRECONSULTA_VERSION = "intake-v3+tas_motivo-0.1";

/** Umbral de P01 §2 para pasar a presencial. 🔴 Pregunta abierta P01-§7.1. */
export const PA_PRESENCIAL = { sistolica: 160, diastolica: 100 } as const;

export const MOTIVOS = [
  { value: "peso", label: "Peso y composición corporal" },
  { value: "longevidad", label: "Longevidad / chequeo preventivo" },
  { value: "energia", label: "Energía, sueño y estrés" },
  { value: "hormonal", label: "Hormonal" },
  { value: "piel", label: "Piel (Thermage)" },
  { value: "rendimiento", label: "Rendimiento físico" },
] as const;

const TAS_QUESTIONS: Question[] = [
  { id: "motivos", section: "Motivo de consulta", text: "¿Qué te trae a The Age Society?", type: "multi", required: true, options: MOTIVOS.map((m) => ({ ...m })) },
  { id: "metas", section: "Motivo de consulta", text: "En tus palabras: ¿qué quieres lograr?", type: "text", required: true, placeholder: "Lo leerá tu médico antes de la consulta." },
  { id: "intentos_previos", section: "Motivo de consulta", text: "¿Qué has intentado antes?", type: "text", placeholder: "Opcional" },
  {
    id: "men2", section: "Antecedentes", type: "single", required: true,
    text: "¿Tú o un familiar directo han tenido carcinoma medular de tiroides o síndrome MEN2?",
    hint: "Si no sabes, marca 'No sé': tu médico lo revisará contigo.",
    options: [
      { value: "no", label: "No" },
      { value: "personal", label: "Sí, yo", flag: true },
      { value: "familiar", label: "Sí, un familiar directo", flag: true },
      { value: "no_se", label: "No sé", flag: true },
    ],
  },
  {
    id: "pancreatitis", section: "Antecedentes", type: "single", required: true,
    text: "¿Has tenido pancreatitis alguna vez?",
    options: [
      { value: "no", label: "No" },
      { value: "si", label: "Sí", flag: true },
      { value: "no_se", label: "No sé", flag: true },
    ],
  },
  {
    id: "pa_casa", section: "Presión arterial", type: "text", required: false,
    text: "Si tienes tensiómetro de brazo: promedio de 3 tomas en reposo (ej.: 124/80).",
    placeholder: "Opcional. Formato sistólica/diastólica",
    hint: "Siéntate 5 minutos, brazo apoyado a la altura del corazón, 3 tomas separadas por 1 minuto.",
  },
];

/** Módulo TAS. Se registra bajo TAS-P01 en el gate (no es un artefacto del motor). */
export const TAS_MOTIVO = {
  key: "tas_motivo",
  version: 1,
  title: "Motivo de consulta y antecedentes",
  clinicalApproval: "pending_medical_review",
  questions: TAS_QUESTIONS,
} as unknown as Questionnaire;

export type PasoPreconsulta = { key: string; questionnaire: Questionnaire };

export const FLUJO_PRECONSULTA: PasoPreconsulta[] = [
  ...PREMIUM_FLOW.map((k) => ({ key: k as string, questionnaire: MODULES[k] })),
  { key: "tas_motivo", questionnaire: TAS_MOTIVO },
];

export type RespuestasPorModulo = Record<string, Answers>;

/** Valida un módulo: devuelve los ids de preguntas requeridas visibles sin responder. */
export function faltantes(q: Questionnaire, answers: Answers): string[] {
  const clean = pruneHiddenAnswers(q, answers);
  const out: string[] = [];
  for (const question of q.questions) {
    if (!question.required) continue;
    const visible = !question.showIf || pruneHiddenAnswers(q, { ...clean, [question.id]: "x" })[question.id] !== undefined;
    if (!visible) continue;
    const v = clean[question.id];
    if (v === undefined || v === "" || (Array.isArray(v) && v.length === 0)) out.push(question.id);
  }
  return out;
}

/** Parsea "128/82" → {s,d}. null si no es plausible. */
export function parsePA(raw: unknown): { s: number; d: number } | null {
  const m = String(raw ?? "").trim().match(/^(\d{2,3})\s*\/\s*(\d{2,3})$/);
  if (!m) return null;
  const s = Number(m[1]);
  const d = Number(m[2]);
  if (s < 70 || s > 260 || d < 40 || d > 160 || d >= s) return null;
  return { s, d };
}

export type ResumenPreconsulta = {
  version: string;
  motivos: string[];
  metas: string;
  bloqueantes: PersistedFlag[];
  atencion: PersistedFlag[];
  prioritaria: boolean;
  scoff: { puntaje: number; positivo: boolean };
  imc: number | null;
  cintura: { estado: string; detalle: string; umbralFirmado: boolean };
  findrisc:
    | { estado: "pendiente_firma" }
    | { estado: "incompleto"; faltan: string[] }
    | { estado: "calculado"; puntaje: number; banda: string };
  presion: { valor: string | null; pasaPresencial: boolean | null };
  glp1: string;
  contraindicacionesGlp1: string[];
};

/** Une las respuestas de todos los módulos (los ids no se repiten entre módulos). */
export function unirRespuestas(r: RespuestasPorModulo): Answers {
  return Object.assign({}, ...Object.values(r));
}

export function resumenPreconsulta(r: RespuestasPorModulo): ResumenPreconsulta {
  const flags: PersistedFlag[] = [];
  for (const paso of FLUJO_PRECONSULTA) {
    const ans = r[paso.key] ?? {};
    for (const f of evaluateRedFlags(paso.questionnaire, pruneHiddenAnswers(paso.questionnaire, ans))) {
      flags.push({ ...f, source: paso.key });
    }
  }
  const { blocking, advisory } = splitFlags(flags);
  const all = unirRespuestas(r);
  const sex = (["m", "f"].includes(String(all.sex)) ? String(all.sex) : "na") as Sex;
  const w = Number(all.weight_kg);
  const h = Number(all.height_cm);
  const imc = w > 0 && h > 0 ? Math.round(bmiOf(w, h) * 10) / 10 : null;

  const waist = assessWaist(all.waist_cm === undefined || all.waist_cm === "" ? null : Number(all.waist_cm), sex);

  let findrisc: ResumenPreconsulta["findrisc"];
  if (!isApproved("findrisc_score")) {
    // Lo dice el motor: sin firma, nadie ve un puntaje. Ver preguntas_director_medico Q1.
    findrisc = { estado: "pendiente_firma" };
  } else {
    const fr = findriscFromAnswers(all);
    findrisc = "result" in fr ? { estado: "calculado", puntaje: fr.result.score, banda: fr.result.band } : { estado: "incompleto", faltan: "missing" in fr ? fr.missing : [] };
  }

  const pa = parsePA(all.pa_casa);
  const contra: string[] = [];
  if (["personal", "familiar"].includes(String(all.men2))) contra.push("Antecedente de carcinoma medular de tiroides / MEN2");
  if (String(all.men2) === "no_se") contra.push("MEN2: desconocido (lo desconocido bloquea hasta que el médico lo descarte)");
  if (String(all.pancreatitis) === "si") contra.push("Pancreatitis previa");
  if (String(all.pancreatitis) === "no_se") contra.push("Pancreatitis: desconocido");
  if (String(all.pregnant) === "yes") contra.push("Embarazo, lactancia o búsqueda de embarazo");

  return {
    version: PRECONSULTA_VERSION,
    motivos: Array.isArray(all.motivos) ? all.motivos.map(String) : [],
    metas: String(all.metas ?? ""),
    bloqueantes: blocking,
    atencion: advisory,
    // P01 §3.4: una bandera bloqueante NO cancela la cita: la vuelve prioritaria.
    prioritaria: blocking.length > 0,
    scoff: { puntaje: scoffScore(all), positivo: scoffPositive(all) },
    imc,
    cintura: { estado: waist.risk, detalle: waist.message ?? "", umbralFirmado: isApproved("waist_thresholds") },
    findrisc,
    presion: { valor: pa ? `${pa.s}/${pa.d}` : null, pasaPresencial: pa ? pa.s >= PA_PRESENCIAL.sistolica || pa.d >= PA_PRESENCIAL.diastolica : null },
    glp1: String(all.glp1_history ?? "desconocido"),
    contraindicacionesGlp1: contra,
  };
}
