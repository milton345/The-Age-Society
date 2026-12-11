import type { Questionnaire } from "./types";
import { BASIC_QUESTIONNAIRE } from "./basic";

/**
 * Cuestionario avanzado Plan Premium v1 — BORRADOR TÉCNICO.
 * Requiere revisión y aprobación del médico in-house.
 * Incluye las preguntas del Básico + historia de salud ampliada.
 * Su resultado alimenta el briefing para revisión MÉDICA — nunca decisiones automáticas.
 */
export const PREMIUM_QUESTIONNAIRE: Questionnaire = {
  key: "premium",
  version: 1,
  title: "Evaluación avanzada — Aplicación al Programa Clínico",
  clinicalApproval: "pending_medical_review",
  questions: [
    ...BASIC_QUESTIONNAIRE.questions.filter((q) => q.id !== "notes"),

    // --- Historia de peso ---
    { id: "weight_max", section: "Historia de peso", text: "¿Cuál ha sido tu peso máximo en la adultez (kg)?", type: "number", required: true },
    { id: "weight_attempts", section: "Historia de peso", text: "¿Qué has intentado antes para gestionar tu peso?", type: "multi", required: true, options: [
      { value: "diets", label: "Dietas por mi cuenta" },
      { value: "nutritionist", label: "Nutricionista" },
      { value: "trainer", label: "Entrenador personal" },
      { value: "apps", label: "Apps de conteo de calorías" },
      { value: "meds", label: "Medicamentos para bajar de peso (con o sin fórmula)" },
      { value: "surgery", label: "Cirugía bariátrica", flag: true },
      { value: "nothing", label: "Nada estructurado" } ] },
    { id: "glp1_history", section: "Historia de peso", text: "¿Has usado medicamentos tipo GLP-1 (Ozempic, Saxenda, Wegovy, etc.)?", type: "single", required: true, options: [
      { value: "never", label: "Nunca" },
      { value: "past", label: "En el pasado" },
      { value: "current", label: "Actualmente", flag: true } ] },

    // --- Historia clínica ampliada ---
    { id: "surgeries", section: "Historia clínica", text: "¿Cirugías o hospitalizaciones relevantes?", type: "text", required: true, placeholder: "Escribe 'ninguna' si no aplica." },
    { id: "family_history", section: "Historia clínica", text: "¿Antecedentes familiares directos (padres/hermanos)?", type: "multi", required: true, options: [
      { value: "none", label: "Ninguno conocido" },
      { value: "t2d", label: "Diabetes tipo 2" },
      { value: "cardio", label: "Infarto o enfermedad cardiovascular temprana" },
      { value: "thyroid", label: "Enfermedad tiroidea" },
      { value: "cancer", label: "Cáncer" },
      { value: "obesity", label: "Obesidad" } ] },
    { id: "supplements", section: "Historia clínica", text: "¿Qué suplementos tomas actualmente?", type: "multi", required: true, options: [
      { value: "none", label: "Ninguno" },
      { value: "protein", label: "Proteína en polvo" },
      { value: "creatine", label: "Creatina" },
      { value: "omega3", label: "Omega 3" },
      { value: "vitd", label: "Vitamina D" },
      { value: "magnesium", label: "Magnesio" },
      { value: "multivitamin", label: "Multivitamínico" },
      { value: "herbal", label: "Naturales / hierbas" },
      { value: "other", label: "Otro(s)" } ] },
    { id: "supplements_other", section: "Historia clínica", text: "¿Cuáles otros suplementos?", type: "text", required: true,
      showIf: { questionId: "supplements", values: ["other"] },
      placeholder: "Ej.: ashwagandha, colágeno…" },
    { id: "labs_recent", section: "Historia clínica", text: "¿Cuándo fue tu último examen de sangre completo?", type: "single", required: true, options: [
      { value: "lt6m", label: "Hace menos de 6 meses" },
      { value: "6-24m", label: "Entre 6 meses y 2 años" },
      { value: "gt24m", label: "Hace más de 2 años" },
      { value: "never", label: "Nunca o no recuerdo" } ] },
    { id: "smoking", section: "Historia clínica", text: "¿Fumas o vapeas?", type: "single", required: true, options: [
      { value: "no", label: "No" },
      { value: "occasional", label: "Ocasionalmente" },
      { value: "daily", label: "A diario" } ] },

    // --- Síntomas actuales ---
    { id: "symptoms", section: "Cómo te sientes", text: "¿Presentas alguno de estos de forma persistente?", type: "multi", required: true, options: [
      { value: "none", label: "Ninguno" },
      { value: "fatigue", label: "Fatiga constante" },
      { value: "sleep_issues", label: "Mal sueño / insomnio" },
      { value: "snoring", label: "Ronquido fuerte o pausas al respirar dormido" },
      { value: "low_libido", label: "Libido baja" },
      { value: "hair_skin", label: "Caída de cabello / piel muy seca" },
      { value: "mood", label: "Ánimo bajo persistente", flag: true } ] },
    { id: "sleep_apnea_dx", section: "Cómo te sientes", text: "¿Te han diagnosticado apnea del sueño?", type: "single", required: true, options: [
      { value: "no", label: "No" },
      { value: "yes", label: "Sí" },
      { value: "suspect", label: "No, pero lo sospecho" } ] },

    // --- Expectativas y logística ---
    { id: "premium_goal", section: "Tu objetivo", text: "Describe qué quieres lograr con el programa clínico y por qué ahora.", type: "text", required: true, placeholder: "Tu respuesta orienta la revisión de tu médico." },
    { id: "commitment", section: "Tu objetivo", text: "El programa exige check-ins semanales y cambios sostenidos de hábitos. ¿Qué tan listo te sientes?", type: "single", required: true, options: [
      { value: "ready", label: "Totalmente listo" },
      { value: "mostly", label: "Bastante listo, con dudas normales" },
      { value: "unsure", label: "No estoy seguro" } ] },
    { id: "city_labs", section: "Tu objetivo", text: "¿En qué ciudad estás? (para coordinar toma de laboratorios a domicilio)", type: "text", required: true, placeholder: "Ej.: Bogotá" },
  ],
};
