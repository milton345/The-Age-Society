/**
 * CONTENIDO DEL SITIO PÚBLICO — un solo lugar para textos, servicios y membresías.
 *
 * Reglas (CLAUDE.md y protocolos):
 *  - Nada de contenido, fotos ni nombres de Remedy Place. Se tomó inspiración solo en la
 *    estructura (cómo se organiza un club de bienestar con membresías).
 *  - No se mencionan medicamentos (ni GLP-1 ni marcas): publicidad de medicamentos es zona
 *    INVIMA (*requiere validación externa*). El sitio habla de consulta médica, no de fármacos.
 *  - Lo que es INDICACIÓN CLÍNICA (sueros, hiperbárica, Thermage) se marca "con valoración
 *    médica" (TAS-P01 §1: perfil indicación / bienestar / no apto).
 *  - Nunca se prometen kilos, plazos ni resultados.
 *  - PRECIOS: `null` = por confirmar. No se inventan. Se llenan aquí cuando TAS los defina.
 */

export type Acceso = "bienestar" | "con_valoracion";

export type Servicio = {
  id: string;
  nombre: string;
  pilar: "medicina" | "recuperacion" | "estetica" | "app";
  resumen: string;
  acceso: Acceso | "medico";
  disponible: "telemedicina_feb_2027" | "sede_2027";
};

export const FECHAS = {
  telemedicina: "febrero de 2027",
  sede: "entre junio y agosto de 2027",
} as const;

export const SERVICIOS: Servicio[] = [
  { id: "valoracion", pilar: "medicina", nombre: "Consulta de valoración", resumen: "Historia completa, examen, estratificación de riesgo y un plan firmado por tu médico.", acceso: "medico", disponible: "telemedicina_feb_2027" },
  { id: "laboratorios", pilar: "medicina", nombre: "Laboratorios por objetivo", resumen: "Se piden los exámenes cuyo resultado cambia lo que vamos a hacer. Cada resultado llega con la lectura de tu médico.", acceso: "medico", disponible: "telemedicina_feb_2027" },
  { id: "edad_biologica", pilar: "medicina", nombre: "Edad biológica", resumen: "Una estimación con una fórmula publicada sobre tus laboratorios, siempre acompañada de la lectura médica. No es un diagnóstico.", acceso: "medico", disponible: "telemedicina_feb_2027" },
  { id: "controles", pilar: "medicina", nombre: "Controles y seguimiento", resumen: "Consultas de control con la frecuencia que fije tu plan, por telemedicina o en la sede.", acceso: "medico", disponible: "telemedicina_feb_2027" },
  { id: "contraste", pilar: "recuperacion", nombre: "Terapia de contraste", resumen: "Calor y frío en secuencia.", acceso: "bienestar", disponible: "sede_2027" },
  { id: "crio", pilar: "recuperacion", nombre: "Crioterapia", resumen: "Exposición breve y controlada al frío.", acceso: "bienestar", disponible: "sede_2027" },
  { id: "luz_roja", pilar: "recuperacion", nombre: "Luz roja", resumen: "Sesiones de luz roja e infrarroja cercana.", acceso: "bienestar", disponible: "sede_2027" },
  { id: "masaje", pilar: "recuperacion", nombre: "Masaje y compresión", resumen: "Masaje terapéutico y compresión.", acceso: "bienestar", disponible: "sede_2027" },
  { id: "hiperbarica", pilar: "recuperacion", nombre: "Cámara hiperbárica", resumen: "Solo con indicación de tu médico después de la valoración.", acceso: "con_valoracion", disponible: "sede_2027" },
  { id: "sueros", pilar: "recuperacion", nombre: "Sueros", resumen: "Solo con indicación y valoración previa de tu médico.", acceso: "con_valoracion", disponible: "sede_2027" },
  { id: "thermage", pilar: "estetica", nombre: "Thermage FLX", resumen: "Nuestra única terapia estética. Requiere valoración médica previa.", acceso: "con_valoracion", disponible: "sede_2027" },
  { id: "app", pilar: "app", nombre: "La app", resumen: "Tu plan firmado, tu check-in semanal, tus resultados con la lectura del médico y un canal de alerta que alguien atiende.", acceso: "medico", disponible: "telemedicina_feb_2027" },
];

export type Plan = {
  id: string;
  /** Nombre provisional: TAS y Nomádica lo definen. */
  nombre: string;
  bajada: string;
  /** COP por mes (o pago único si `unico`). null = por confirmar. */
  precio: number | null;
  unico?: boolean;
  desde: string;
  incluye: string[];
  destacado?: boolean;
};

/**
 * PROPUESTA DE ESTRUCTURA (por validar con TAS): una entrada médica obligatoria y
 * membresías encima. Los beneficios se escriben en términos de lo que ya existe en los
 * protocolos y la app; nada de cantidades ni precios inventados.
 */
export const PLANES: Plan[] = [
  {
    id: "valoracion",
    nombre: "Valoración",
    bajada: "La puerta de entrada. Todo empieza aquí.",
    precio: null,
    unico: true,
    desde: FECHAS.telemedicina,
    incluye: [
      "Consulta de valoración inicial con médico",
      "Laboratorios del panel base de longevidad",
      "Lectura médica de resultados y edad biológica",
      "Tu perfil: qué es indicación clínica, qué es bienestar y qué no es para ti",
      "Plan firmado por tu médico en la app",
    ],
  },
  {
    id: "medicina",
    nombre: "Membresía Medicina",
    bajada: "Seguimiento médico continuo, por telemedicina.",
    precio: null,
    desde: FECHAS.telemedicina,
    incluye: [
      "Controles con la frecuencia que fije tu plan",
      "La app: plan, check-in semanal y resultados",
      "Señales de alarma revisadas por tu médico",
      "Ajustes del plan, siempre firmados",
    ],
    destacado: true,
  },
  {
    id: "club",
    nombre: "Membresía Club",
    bajada: "Medicina más la sede: recuperación cuando la necesites.",
    precio: null,
    desde: FECHAS.sede,
    incluye: [
      "Todo lo de Membresía Medicina",
      "Acceso a recuperación de bienestar en la sede (contraste, crio, luz roja, masaje)",
      "Servicios con indicación médica a tarifa de miembro (hiperbárica, sueros, Thermage)",
      "Medición funcional presencial: composición corporal y fuerza",
    ],
  },
];

export const PASOS = [
  { n: "01", titulo: "Valoración", texto: "Una consulta médica completa, por telemedicina o en la sede." },
  { n: "02", titulo: "Laboratorios", texto: "Los exámenes que cambian decisiones, con lectura de tu médico." },
  { n: "03", titulo: "Plan firmado", texto: "Nutrición, entrenamiento y recuperación. Lo firma tu médico, no un algoritmo." },
  { n: "04", titulo: "Seguimiento", texto: "Check-in semanal en la app y controles según tu plan." },
];

export const PREGUNTAS: { p: string; r: string }[] = [
  { p: "¿Necesito una valoración antes de usar la sede?", r: "Sí. La valoración define qué servicios son de bienestar para ti, cuáles requieren indicación médica y cuáles no te convienen." },
  { p: "¿Puedo empezar antes de que abra la sede?", r: `Sí. La consulta y el seguimiento por telemedicina empiezan en ${FECHAS.telemedicina}. La sede en Medellín abre ${FECHAS.sede}.` },
  { p: "¿La app me dice qué medicamento tomar?", r: "No. La app organiza tu plan y tu seguimiento. Las decisiones médicas las toma y firma tu médico." },
  { p: "¿Qué pasa con mis datos?", r: "Tus datos de salud solo los ven tú y tu médico. Nunca enviamos información clínica por WhatsApp ni por correo: solo un aviso para que entres a la app." },
  { p: "¿Atienden urgencias?", r: "No. Ante una urgencia, llama al 123 o acude al servicio de urgencias más cercano." },
];
