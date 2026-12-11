import type { Questionnaire } from "./types";

/**
 * Cuestionario Plan Básico v1 — BORRADOR TÉCNICO.
 * Requiere revisión y aprobación del médico in-house antes de lanzamiento.
 * Las opciones con flag:true disparan revisión humana (red flag).
 */
export const BASIC_QUESTIONNAIRE: Questionnaire = {
  key: "basic",
  version: 1,
  title: "Evaluación inicial — Plan Básico",
  clinicalApproval: "pending_medical_review",
  questions: [
    // --- Datos básicos ---
    { id: "age", section: "Sobre ti", text: "¿Cuál es tu edad?", type: "number", required: true, flagBelow: 18, flagAbove: 69, hint: "El programa está diseñado para adultos de 18 a 69 años." },
    { id: "sex", section: "Sobre ti", text: "Sexo biológico", type: "single", required: true, options: [
      { value: "f", label: "Femenino" }, { value: "m", label: "Masculino" }, { value: "na", label: "Prefiero no decir" } ] },
    { id: "height_cm", section: "Sobre ti", text: "Estatura (cm)", type: "number", required: true },
    { id: "weight_kg", section: "Sobre ti", text: "Peso actual (kg)", type: "number", required: true },

    // --- Objetivos ---
    { id: "goal", section: "Objetivos", text: "¿Cuál es tu objetivo principal?", type: "single", required: true, options: [
      { value: "fat_loss", label: "Reducir grasa corporal" },
      { value: "recomp", label: "Recomposición (perder grasa y ganar músculo)" },
      { value: "energy", label: "Más energía y mejores hábitos" },
      { value: "health", label: "Mejorar mi salud metabólica general" } ] },
    { id: "motivation", section: "Objetivos", text: "¿Qué te motiva a empezar ahora?", type: "text", placeholder: "Cuéntanos en tus palabras…" },

    // --- Salud (tamizaje, no diagnóstico) ---
    { id: "conditions", section: "Salud", text: "¿Un médico te ha diagnosticado alguna de estas condiciones?", type: "multi", required: true, hint: "Esto NO es un diagnóstico: nos ayuda a saber si tu caso necesita revisión humana.", options: [
      { value: "none", label: "Ninguna" },
      { value: "hypothyroid", label: "Hipotiroidismo" },
      { value: "prediabetes", label: "Prediabetes / resistencia a la insulina" },
      { value: "t2d", label: "Diabetes tipo 2", flag: true },
      { value: "t1d", label: "Diabetes tipo 1", flag: true },
      { value: "cardio", label: "Enfermedad cardiaca o hipertensión no controlada", flag: true },
      { value: "kidney_liver", label: "Enfermedad renal o hepática", flag: true },
      { value: "ed_history", label: "Trastorno de la conducta alimentaria (actual o pasado)", flag: true },
      { value: "other", label: "Otra" } ] },
    { id: "pregnant", section: "Salud", text: "¿Estás embarazada, en lactancia o buscando embarazo?", type: "single", required: true,
      showIf: { questionId: "sex", notValues: ["m"] },
      options: [
        { value: "no", label: "No" },
        { value: "yes", label: "Sí", flag: true } ] },
    { id: "chest_pain", section: "Salud", text: "¿Sientes dolor en el pecho, mareo intenso o falta de aire inusual al hacer esfuerzo físico?", type: "single", required: true, options: [
      { value: "no", label: "No" },
      { value: "yes", label: "Sí", flag: true } ] },
    { id: "medications", section: "Salud", text: "¿Tomas medicamentos de forma regular? ¿Cuáles?", type: "text", required: true, placeholder: "Ej.: levotiroxina 50mcg. Escribe 'ninguno' si no aplica." },

    // --- Actividad física ---
    { id: "activity_level", section: "Actividad física", text: "¿Cómo describirías tu nivel de actividad actual?", type: "single", required: true, options: [
      { value: "sedentary", label: "Sedentario (poco o nada de ejercicio)" },
      { value: "light", label: "Ligero (1–2 veces por semana)" },
      { value: "moderate", label: "Moderado (3–4 veces por semana)" },
      { value: "high", label: "Alto (5+ veces por semana)" } ] },
    { id: "training_days", section: "Actividad física", text: "¿Cuántos días a la semana puedes entrenar de forma realista?", type: "single", required: true, options: [
      { value: "2", label: "2 días" }, { value: "3", label: "3 días" },
      { value: "4", label: "4 días" }, { value: "5", label: "5 o más días" } ] },
    { id: "equipment", section: "Actividad física", text: "¿Con qué cuentas para entrenar?", type: "single", required: true, options: [
      { value: "gym", label: "Gimnasio completo" },
      { value: "home_basic", label: "Casa con equipo básico (bandas/mancuernas)" },
      { value: "bodyweight", label: "Solo peso corporal" } ] },
    { id: "injuries", section: "Actividad física", text: "¿Tienes lesiones o limitaciones físicas que debamos considerar?", type: "text", placeholder: "Ej.: dolor lumbar, rodilla operada. Escribe 'ninguna' si no aplica." },

    // --- Alimentación ---
    { id: "diet_pattern", section: "Alimentación", text: "¿Cómo describirías tu alimentación actual?", type: "single", required: true, options: [
      { value: "irregular", label: "Desordenada / como lo que haya" },
      { value: "average", label: "Normal, sin estructura clara" },
      { value: "structured", label: "Relativamente estructurada" } ] },
    { id: "restrictions", section: "Alimentación", text: "¿Tienes restricciones o preferencias alimentarias?", type: "multi", options: [
      { value: "none", label: "Ninguna" },
      { value: "vegetarian", label: "Vegetariana" },
      { value: "vegan", label: "Vegana" },
      { value: "lactose", label: "Intolerancia a la lactosa" },
      { value: "gluten", label: "Sin gluten / celiaquía" },
      { value: "allergies", label: "Alergias alimentarias" } ] },
    { id: "meals_out", section: "Alimentación", text: "¿Cuántas veces por semana comes fuera de casa o pides domicilio?", type: "single", required: true, options: [
      { value: "0-2", label: "0 a 2" }, { value: "3-5", label: "3 a 5" }, { value: "6+", label: "6 o más" } ] },
    { id: "binge", section: "Alimentación", text: "¿Con qué frecuencia sientes episodios de pérdida de control al comer (atracones)?", type: "single", required: true, options: [
      { value: "never", label: "Nunca o casi nunca" },
      { value: "monthly", label: "Algunas veces al mes" },
      { value: "weekly", label: "Cada semana", flag: true },
      { value: "daily", label: "Casi a diario", flag: true } ] },

    // --- Hábitos y estilo de vida ---
    { id: "sleep_hours", section: "Estilo de vida", text: "¿Cuántas horas duermes en promedio por noche?", type: "number", required: true, flagBelow: 4 },
    { id: "stress", section: "Estilo de vida", text: "¿Cómo calificarías tu nivel de estrés habitual?", type: "single", required: true, options: [
      { value: "low", label: "Bajo" }, { value: "medium", label: "Medio" }, { value: "high", label: "Alto" } ] },
    { id: "alcohol", section: "Estilo de vida", text: "¿Consumo de alcohol?", type: "single", required: true, options: [
      { value: "none", label: "No consumo" },
      { value: "social", label: "Social (1–2 veces por semana)" },
      { value: "frequent", label: "Frecuente (3+ veces por semana)" } ] },
    { id: "notes", section: "Estilo de vida", text: "¿Algo más que debamos saber para diseñar tu plan?", type: "text", placeholder: "Opcional" },
  ],
};
