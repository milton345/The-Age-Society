import type { PlantillaConsulta } from "./tipos";

/** TAS-P02 · Consulta de control — docs/protocolos/TAS-P02_consulta_control_seguimiento.md §5. */
export const P02: PlantillaConsulta = {
  id: "TAS-P02",
  version: "0.1",
  titulo: "Consulta de control y seguimiento",
  fuente: "docs/protocolos/TAS-P02_consulta_control_seguimiento.md",
  bloques: [
    { id: "5.1", titulo: "Resumen desde el último control", contenidoMinimo: "Tendencia de peso y cintura, fuerza, adherencia, alertas y cómo se cerraron, laboratorios nuevos", ayudaMotor: "Resumen automático",
      campos: [{ id: "resumen_revisado", etiqueta: "Revisé el resumen automático", tipo: "si_no", requerido: true }] },
    { id: "5.2", titulo: "Subjetivo", contenidoMinimo: "Cómo le fue, tolerancia y efectos adversos",
      campos: [{ id: "subjetivo", etiqueta: "Subjetivo", tipo: "texto_largo", requerido: true }] },
    { id: "5.3", titulo: "Objetivo", contenidoMinimo: "PA, peso, cintura y, en presencial, InBody y fuerza",
      campos: [
        { id: "pa_sistolica", etiqueta: "PA sistólica", tipo: "numero", unidad: "mmHg", requerido: true },
        { id: "pa_diastolica", etiqueta: "PA diastólica", tipo: "numero", unidad: "mmHg", requerido: true },
        { id: "peso_kg", etiqueta: "Peso", tipo: "numero", unidad: "kg", requerido: true },
        { id: "cintura_cm", etiqueta: "Cintura", tipo: "numero", unidad: "cm" },
        { id: "objetivo_otros", etiqueta: "InBody, fuerza y otros (presencial)", tipo: "texto" },
      ] },
    { id: "5.4", titulo: "Resultados", contenidoMinimo: "Lectura médica de los laboratorios. PhenoAge con lectura obligatoria si el panel está completo", ayudaMotor: "PhenoAge solo con los 9 biomarcadores; nunca se muestra al paciente sin lectura",
      campos: [{ id: "resultados", etiqueta: "Comentario sobre resultados (la lectura formal se firma en Resultados)", tipo: "texto_largo" }] },
    { id: "5.5", titulo: "Análisis y decisión", contenidoMinimo: "Continuar, ajustar o suspender; si toma GLP-1, ¿la dosis sigue siendo la mínima efectiva? (decisión exclusiva del médico); fase del programa",
      campos: [
        { id: "decision", etiqueta: "Decisión", tipo: "seleccion", opciones: ["continuar", "ajustar", "suspender"], requerido: true },
        { id: "analisis", etiqueta: "Análisis", tipo: "texto_largo", requerido: true },
        { id: "glp1_dosis_minima", etiqueta: "Si usa GLP-1: ¿dosis mínima efectiva? (decisión del médico)", tipo: "texto" },
        { id: "fase", etiqueta: "Fase del programa", tipo: "texto" },
      ] },
    { id: "5.6", titulo: "Plan actualizado", contenidoMinimo: "Plan actualizado y firmado; se publica en la app",
      campos: [{ id: "plan", etiqueta: "Plan actualizado", tipo: "texto_largo", requerido: true }] },
    { id: "5.7", titulo: "Próximo control", contenidoMinimo: "Próximo control y siguientes laboratorios",
      campos: [{ id: "proximo_control", etiqueta: "Próximo control y laboratorios", tipo: "texto", requerido: true }] },
  ],
  reglas: [
    "El motor sugiere; el médico decide. Ningún ajuste llega al paciente sin firma.",
    "A quien no cumplió no se le recorta. Con GLP-1 activo nunca hay déficit apilado.",
    "Si la báscula salta ≥1 kg en una semana, no se sugiere ajuste.",
  ],
};
