/**
 * CONTENIDO DEL SITIO PÚBLICO: un solo lugar para textos, carta de servicios y membresías.
 *
 * Reglas (CLAUDE.md y protocolos):
 *  - Nada de contenido, fotos, nombres de planes ni el look de Remedy Place. De su sitio se
 *    tomó SOLO estructura: cómo se ordena la home, la carta con "por valoración", las tres
 *    puertas de entrada a la reserva, la membresía por niveles con un comparador de filas
 *    fijas y el concierge (ver docs/sitio_publico.md).
 *  - No se mencionan medicamentos (ni GLP-1 ni marcas): la publicidad de medicamentos es zona
 *    INVIMA (*requiere validación externa*). El sitio habla de consulta médica, no de fármacos.
 *  - EQUIPOS: MAESTRO_decisiones_2026-12-11 + sesión con los arquitectos (9-dic). Crio y sauna (modelo
 *    por elegir; SIN tinas de frío); cama de magnetoterapia con paneles de luz roja; láser terapéutico
 *    (M8); hiperbárica; sueros en salas privadas; composición corporal y VO2 máx; estética médica:
 *    CO2 fraccionado, radiofrecuencia con microagujas y Trinity, que se promociona SOLO como
 *    "Liftoning" (no depilación). Thermage y el láser de picosegundos salieron. Rodillo, botas y
 *    péptidos NO se publican mientras no se decidan. En el sitio, nombres genéricos, no marcas.
 *  - Lo que es INDICACIÓN CLÍNICA (hiperbárica, sueros, estética médica) no se reserva directo:
 *    "por valoración" (TAS-P01 §1: perfil indicación / bienestar / no apto). Nunca aparece
 *    como incluido ni libre en una membresía.
 *  - Nunca se prometen kilos, plazos ni resultados. No hay testimonios.
 *  - PRECIOS, DURACIONES, CRÉDITOS Y PERMANENCIA: `null` = por definir. No se inventan; se
 *    llenan aquí cuando TAS los defina, y el sitio deja de decir "por definir" solo.
 */

export const FECHAS = {
  telemedicina: "febrero de 2027",
  sede: "entre junio y julio de 2027",
} as const;

// ───────────────────────────── Carta de servicios ─────────────────────────────

export type Categoria = "medicina" | "recuperacion" | "indicacion" | "app";
/**
 * agendar: se reserva directo (telemedicina).
 * lista_espera: es de la sede y la sede aún no abre.
 * por_valoracion: requiere indicación médica; no se reserva directo.
 * incluido: viene con la membresía.
 */
export type Reserva = "agendar" | "lista_espera" | "por_valoracion" | "incluido";

export type Servicio = {
  id: string;
  nombre: string;
  categoria: Categoria;
  resumen: string;
  modalidad: "telemedicina" | "sede" | "telemedicina_y_sede";
  reserva: Reserva;
  /** Minutos. null = por definir. */
  duracionMin: number | null;
  /** COP, precio "desde". null = por definir. */
  precioDesde: number | null;
};

export const CATEGORIAS: { id: Categoria; nombre: string; bajada: string }[] = [
  { id: "medicina", nombre: "Medicina", bajada: "Por telemedicina desde el primer día. En la sede cuando abra." },
  { id: "recuperacion", nombre: "Recuperación", bajada: "En la sede. Lo que es bienestar para ti lo define tu valoración." },
  { id: "indicacion", nombre: "Por indicación médica", bajada: "No se reserva directo: se solicita después de tu valoración, si tu médico lo indica." },
  { id: "app", nombre: "La app", bajada: "Tu plan y tu seguimiento entre visitas." },
];

export const SERVICIOS: Servicio[] = [
  { id: "valoracion", categoria: "medicina", nombre: "Consulta de valoración", resumen: "Historia completa, examen, estratificación de riesgo y un plan firmado por tu médico.", modalidad: "telemedicina_y_sede", reserva: "agendar", duracionMin: null, precioDesde: null },
  { id: "laboratorios", categoria: "medicina", nombre: "Laboratorios por objetivo", resumen: "Se piden los exámenes cuyo resultado cambia lo que vamos a hacer. Cada resultado llega con la lectura de tu médico.", modalidad: "telemedicina_y_sede", reserva: "por_valoracion", duracionMin: null, precioDesde: null },
  { id: "edad_biologica", categoria: "medicina", nombre: "Edad biológica", resumen: "Una estimación con una fórmula publicada sobre tus laboratorios, siempre acompañada de la lectura médica. No es un diagnóstico.", modalidad: "telemedicina_y_sede", reserva: "por_valoracion", duracionMin: null, precioDesde: null },
  { id: "medicion", categoria: "medicina", nombre: "Medición funcional", resumen: "Composición corporal con escáner 3D y VO2 máx con análisis de gases, en la sede.", modalidad: "sede", reserva: "por_valoracion", duracionMin: null, precioDesde: null },
  { id: "controles", categoria: "medicina", nombre: "Controles y seguimiento", resumen: "Consultas de control con la frecuencia que fije tu plan, por telemedicina o en la sede.", modalidad: "telemedicina_y_sede", reserva: "agendar", duracionMin: null, precioDesde: null },
  { id: "crio", categoria: "recuperacion", nombre: "Crioterapia", resumen: "Exposición breve y controlada al frío.", modalidad: "sede", reserva: "lista_espera", duracionMin: null, precioDesde: null },
  { id: "sauna", categoria: "recuperacion", nombre: "Sauna", resumen: "Calor, en sauna privada.", modalidad: "sede", reserva: "lista_espera", duracionMin: null, precioDesde: null },
  { id: "luz_roja", categoria: "recuperacion", nombre: "Luz roja y magnetoterapia", resumen: "Sala de vitalidad: cama de magnetoterapia con paneles de luz roja.", modalidad: "sede", reserva: "lista_espera", duracionMin: null, precioDesde: null },
  { id: "masaje", categoria: "recuperacion", nombre: "Masaje", resumen: "Masaje terapéutico.", modalidad: "sede", reserva: "lista_espera", duracionMin: null, precioDesde: null },
  { id: "hiperbarica", categoria: "indicacion", nombre: "Cámara hiperbárica", resumen: "Solo con indicación de tu médico después de la valoración.", modalidad: "sede", reserva: "por_valoracion", duracionMin: null, precioDesde: null },
  { id: "sueros", categoria: "indicacion", nombre: "Sueros", resumen: "Solo con indicación y valoración previa de tu médico. En salas privadas.", modalidad: "sede", reserva: "por_valoracion", duracionMin: null, precioDesde: null },
  { id: "laser_terapeutico", categoria: "indicacion", nombre: "Láser terapéutico", resumen: "En la sala de movimiento. Solo con indicación de tu médico.", modalidad: "sede", reserva: "por_valoracion", duracionMin: null, precioDesde: null },
  { id: "estetica", categoria: "indicacion", nombre: "Estética médica", resumen: "Láser CO2 fraccionado, radiofrecuencia con microagujas y Liftoning. Requiere valoración médica previa.", modalidad: "sede", reserva: "por_valoracion", duracionMin: null, precioDesde: null },
  { id: "app", categoria: "app", nombre: "La app", resumen: "Tu plan firmado, tu check-in semanal, tus resultados con la lectura del médico y un canal de alerta que alguien atiende.", modalidad: "telemedicina_y_sede", reserva: "incluido", duracionMin: null, precioDesde: null },
];

export const MODALIDAD: Record<Servicio["modalidad"], string> = {
  telemedicina: "Telemedicina",
  sede: "Sede",
  telemedicina_y_sede: "Telemedicina y sede",
};

/** A dónde lleva cada tipo de reserva. Todo lo clínico pasa primero por la valoración. */
export const CTA_RESERVA: Record<Reserva, { etiqueta: string; boton: string; href: string }> = {
  agendar: { etiqueta: "Se agenda en línea", boton: "Agendar", href: "/agenda" },
  lista_espera: { etiqueta: `Abre ${FECHAS.sede}`, boton: "Lista de espera", href: "/entrar?modo=registro" },
  por_valoracion: { etiqueta: "Por valoración", boton: "Empieza por la valoración", href: "/agenda" },
  incluido: { etiqueta: "Incluida en la membresía", boton: "Ver membresías", href: "/membresias" },
};

// ───────────────────────────── Reserva: tres puertas ─────────────────────────────

export const CONCIERGE_MENSAJE = "Hola, quiero información sobre The Age Society.";

export const PUERTAS = [
  {
    id: "valoracion",
    etiqueta: "Recomendado para empezar",
    titulo: "Agenda tu valoración",
    texto: "Consulta médica completa por telemedicina. De ahí salen tus laboratorios y, con sus resultados, tu plan firmado.",
    boton: "Crear cuenta y agendar",
    href: "/entrar?modo=registro",
  },
  {
    id: "carta",
    etiqueta: "Ya sé lo que quiero",
    titulo: "Mira la carta",
    texto: "Todo lo que hacemos, dónde se hace y qué requiere indicación médica.",
    boton: "Ver la carta",
    href: "/servicios",
  },
  {
    id: "hablar",
    etiqueta: "No estoy seguro",
    titulo: "Hablemos",
    texto: "Te orientamos sobre cómo empezar. Por este canal no compartas datos de salud: eso va en tu espacio privado.",
    boton: "Escríbenos",
    /** Sin número de concierge configurado, lleva a las preguntas frecuentes. */
    href: "/preguntas",
  },
] as const;

/** El paso a paso real de la app (etapa 1): registro → consentimientos → preconsulta → cita → pago. */
export const PASOS_RESERVA = [
  { n: "01", titulo: "Crea tu cuenta", texto: "Con tu correo. Tu espacio es privado." },
  { n: "02", titulo: "Autoriza", texto: "Tratamiento de datos de salud y telemedicina, en lenguaje claro." },
  { n: "03", titulo: "Preconsulta", texto: "Unas preguntas para que tu médico llegue preparado." },
  { n: "04", titulo: "Elige hora y paga", texto: "Pago en línea. Recibes un aviso cuando haya algo nuevo en tu espacio." },
];

// ───────────────────────────── Membresías ─────────────────────────────

export type PlanId = "valoracion" | "medicina" | "club" | "club_plus";

export type Plan = {
  id: PlanId;
  /** Nombre provisional: TAS y Nomádica lo definen. */
  nombre: string;
  bajada: string;
  /** COP por mes (o pago único si `unico`). null = por definir. */
  precio: number | null;
  unico?: boolean;
  /** Cuándo empieza a estar disponible. */
  desde: string;
  /** Antes de abrir la sede, los planes de sede son lista de espera. */
  listaEspera?: boolean;
  incluye: string[];
  destacado?: boolean;
};

/** Tres formas de estar: no hace falta membresía para empezar. */
export const FORMAS = [
  { n: "01", titulo: "Valoración, sin membresía", texto: "Pagas la consulta y sales con laboratorios, lectura médica y un plan firmado." },
  { n: "02", titulo: "Membresía Medicina", texto: "Seguimiento médico continuo por telemedicina, con la app." },
  { n: "03", titulo: "Club", texto: "Medicina más la sede: recuperación dentro de tu plan. Lista de espera hasta la apertura." },
];

/**
 * PROPUESTA DE ESTRUCTURA (por validar con TAS): una entrada médica y niveles encima.
 * Los niveles de sede se diferencian por créditos mensuales y tarifa en lo que requiere
 * indicación médica. Nada de cantidades ni precios inventados.
 */
export const PLANES: Plan[] = [
  {
    id: "valoracion",
    nombre: "Valoración",
    bajada: "La puerta de entrada. No necesitas membresía.",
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
    nombre: "Medicina",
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
    nombre: "Club",
    bajada: "Medicina más la sede.",
    precio: null,
    desde: FECHAS.sede,
    listaEspera: true,
    incluye: [
      "Todo lo de Medicina",
      "Sauna y crio en la sede, dentro de tu plan",
      "Créditos mensuales de luz roja y masaje",
      "Medición funcional en la sede: composición corporal y VO2 máx",
    ],
  },
  {
    id: "club_plus",
    nombre: "Club Plus",
    bajada: "Más tiempo en la sede.",
    precio: null,
    desde: FECHAS.sede,
    listaEspera: true,
    incluye: [
      "Todo lo de Club",
      "Más créditos mensuales de luz roja y masaje",
      "Mejor tarifa en lo que requiere indicación médica",
    ],
  },
];

/** true = incluido · false = no aplica · null = por definir · texto = condición. */
export type Celda = boolean | null | string;

export const FILAS_COMPARADOR: { fila: string; indicacion?: boolean; v: Record<PlanId, Celda> }[] = [
  { fila: "Valoración médica inicial", v: { valoracion: true, medicina: "Requisito", club: "Requisito", club_plus: "Requisito" } },
  { fila: "Plan firmado por tu médico, en la app", v: { valoracion: true, medicina: true, club: true, club_plus: true } },
  { fila: "Lectura médica de tus laboratorios", v: { valoracion: true, medicina: true, club: true, club_plus: true } },
  { fila: "Controles médicos por telemedicina", v: { valoracion: false, medicina: "Según tu plan", club: "Según tu plan", club_plus: "Según tu plan" } },
  { fila: "Check-in semanal y señales de alarma", v: { valoracion: false, medicina: true, club: true, club_plus: true } },
  { fila: "Sauna y crio en la sede", v: { valoracion: false, medicina: false, club: "Dentro de tu plan", club_plus: "Dentro de tu plan" } },
  { fila: "Créditos mensuales de luz roja y masaje", v: { valoracion: false, medicina: false, club: null, club_plus: null } },
  { fila: "Medición funcional presencial", v: { valoracion: false, medicina: false, club: true, club_plus: true } },
  { fila: "Hiperbárica, sueros, láser terapéutico y estética médica", indicacion: true, v: { valoracion: false, medicina: false, club: "Solo con indicación", club_plus: "Solo con indicación" } },
  { fila: "Tarifa de miembro en lo que requiere indicación", indicacion: true, v: { valoracion: false, medicina: false, club: null, club_plus: null } },
  { fila: "Permanencia mínima", v: { valoracion: false, medicina: null, club: null, club_plus: null } },
];

// ───────────────────────────── Home y páginas ─────────────────────────────

export const PASOS = [
  { n: "01", titulo: "Valoración", texto: "Una consulta médica completa, por telemedicina o en la sede." },
  { n: "02", titulo: "Laboratorios", texto: "Los exámenes que cambian decisiones, con lectura de tu médico." },
  { n: "03", titulo: "Plan firmado", texto: "Nutrición, entrenamiento y recuperación. Lo firma tu médico, no un algoritmo." },
  { n: "04", titulo: "Seguimiento", texto: "Check-in semanal en la app y controles según tu plan." },
];

/** Lo que pasa después de la consulta (lo que casi ningún club de bienestar muestra). */
export const DESPUES = [
  { t: "Tu plan", d: "Nutrición, entrenamiento y recuperación, firmado por tu médico." },
  { t: "Check-in semanal", d: "Dos minutos: peso, fuerza, adherencia, cómo te sientes." },
  { t: "Señales de alarma", d: "Si algo no está bien, la app te dice qué hacer y tu médico lo ve." },
  { t: "Resultados", d: "Tus laboratorios y tu edad biológica, siempre con la lectura médica." },
];

/** En qué nos apoyamos. Solo afirmaciones que el producto cumple por diseño. */
export const RESPALDO = [
  { t: "Médicos con registro", d: "Te atienden médicos inscritos en el ReTHUS. Cada nota, orden, plan y lectura lleva su nombre, su registro y la fecha." },
  { t: "Protocolos escritos", d: "Trabajamos con protocolos clínicos escritos y con versión. Si un criterio cambia, lo aprueba el director médico." },
  { t: "Fórmulas publicadas", d: "Las estimaciones, como la edad biológica, usan fórmulas publicadas y siempre llegan con la lectura de tu médico." },
  { t: "Sin suposiciones", d: "Si falta un dato importante, esperamos a tenerlo antes de avanzar." },
];

export const DIRECCION_MEDICA = { nombre: "Dr. Milton Lara", rol: "Director médico" } as const;

/** Primera visita a la sede: el orden y lo que incluye lo define el plan firmado. */
export const PRIMERA_VISITA = [
  { n: "01", titulo: "Recibimiento", texto: "Revisamos contigo tu plan y lo que tu médico indicó." },
  { n: "02", titulo: "Sauna", texto: "Calor, en una sauna privada." },
  { n: "03", titulo: "Crioterapia", texto: "Frío breve y controlado." },
  { n: "04", titulo: "Luz roja", texto: "Para cerrar, en la sala de vitalidad." },
];

export const PREGUNTAS: { p: string; r: string }[] = [
  { p: "¿Necesito membresía para empezar?", r: "No. Puedes pagar solo la valoración. Si después quieres seguimiento continuo, eliges una membresía." },
  { p: "¿Necesito una valoración antes de usar la sede?", r: "Sí. La valoración define qué servicios son de bienestar para ti, cuáles requieren indicación médica y cuáles no te convienen." },
  { p: "¿Puedo empezar antes de que abra la sede?", r: `Sí. La consulta y el seguimiento por telemedicina empiezan en ${FECHAS.telemedicina}. La sede en Medellín abre ${FECHAS.sede}.` },
  { p: "¿La app me dice qué medicamento tomar?", r: "No. La app organiza tu plan y tu seguimiento. Las decisiones médicas las toma y firma tu médico." },
  { p: "¿Qué pasa con mis datos?", r: "Tus datos de salud solo los ven tú y tu médico. Nunca enviamos información clínica por WhatsApp ni por correo: solo un aviso para que entres a la app." },
  { p: "¿Atienden urgencias?", r: "No. Ante una urgencia, llama al 123 o acude al servicio de urgencias más cercano." },
];

// ───────────────────────────── Utilidades de presentación ─────────────────────────────

export function textoDuracion(min: number | null): string | null {
  return min === null ? null : `${min} min`;
}
