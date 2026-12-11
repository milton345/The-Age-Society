/**
 * Fases del protocolo GLP-1 (TAS-P04 §3–§6) tal como las ve el PACIENTE.
 * La fase la fija el médico en el plan firmado; la app solo la muestra.
 * Nada de dosis, molécula ni plazos: eso es del médico y nunca se promete un resultado.
 */
export type FaseGlp1 = "fase0" | "inicio" | "seguimiento" | "descenso";

export const FASES_GLP1: Record<FaseGlp1, { titulo: string; queHacer: string[] }> = {
  fase0: {
    titulo: "Fase 0 · Preparación",
    queHacer: [
      "Entrena fuerza antes de empezar el medicamento: es tu protección muscular.",
      "Completa tu línea base: peso, cintura, composición, marcas de fuerza y laboratorios.",
      "Lee el protocolo GLP-1 y la guía de nutrición que te entregó tu médico.",
    ],
  },
  inicio: {
    titulo: "Fase 1 · Inicio y ajuste",
    queHacer: [
      "La dosis la decide solo tu médico. No la cambies por tu cuenta.",
      "Cumple tu meta de proteína y no te saltes la fuerza.",
      "Reporta en el check-in náusea, vómito, estreñimiento, dolor abdominal o mareo.",
    ],
  },
  seguimiento: {
    titulo: "Seguimiento · Los 5 pilares",
    queHacer: [
      "Peso cada semana en las mismas condiciones; cintura y fuerza cada 2–4 semanas.",
      "Proteína diaria y entrenamiento de fuerza: son lo que cuida tu músculo.",
      "Si tu fuerza cae, avísanos: se revisa proteína, dosis y ritmo.",
    ],
  },
  descenso: {
    titulo: "Descenso",
    queHacer: [
      "No se suspende de golpe: el descenso es por escalones que indica tu médico.",
      "La proteína y la fuerza no cambian durante el descenso.",
      "Es esperable que vuelva el apetito: los hábitos que construiste son tu sostén.",
    ],
  },
};
