/**
 * RESUMEN SEMANAL PARA EL MÉDICO: lo que pasó en el grupo y en el check-in.
 *
 * Lo arma un "resumidor". Hoy solo existe `reglas` (palabras clave, determinista, sin red).
 * Un resumidor con IA queda detrás de la misma interfaz y se activa solo con un proveedor
 * con acuerdo de tratamiento de datos, que espera el sí del Dr. Lara.
 *
 * El resumen NO diagnostica, NO ajusta el plan y NO crea alarmas: las "posibles alarmas"
 * son frases del paciente para que el médico las lea. Las alarmas reales las dispara la
 * base desde el check-in (lib/alarmas.ts).
 */
import { ALARMA } from "../alarmas";

export type MensajeGrupo = { author_role: "paciente" | "entrenador" | "medico" | "otro"; body: string | null; received_at: string };

export type CheckinSemana = {
  adherence_training: number | null;
  adherence_nutrition: number | null;
  energy: number | null;
  sleep: number | null;
  hunger: number | null;
  mood: number | null;
  alarm_codes: string[];
  notes: string | null;
};

export type EntradaResumen = { weekOf: string; mensajes: MensajeGrupo[]; checkin: CheckinSemana | null };

export type Tema = { tema: string; menciones: number; ejemplos: string[] };

export type ResumenSemanal = {
  weekOf: string;
  generador: string;
  conCheckin: boolean;
  adherencia: { entrenamiento: number | null; nutricion: number | null };
  escalas: { energia: number | null; sueno: number | null; hambre: number | null; animo: number | null };
  alarmasDelCheckin: string[];
  mensajesPaciente: number;
  mensajesEquipo: number;
  temas: Tema[];
  posiblesAlarmas: { codigo: string; frase: string }[];
  /** Hay una posible alarma urgente o una frase de autolesión: leer hoy, no el viernes. */
  revisarHoy: boolean;
  sinActividad: boolean;
  aviso: string;
};

export interface Resumidor {
  readonly nombre: string;
  resumir(e: EntradaResumen): Promise<ResumenSemanal>;
}

export const AVISO_RESUMEN = "Resumen automático por reglas. No diagnostica ni ajusta el plan: lo decide el médico.";

const TEMAS: { tema: string; re: RegExp }[] = [
  { tema: "Meal prep y cocina", re: /meal ?prep|prepar|cocin|recipiente|tupper|almuerzo listo/i },
  { tema: "No pudo cumplir", re: /no pude|no alcanc|me salt[eé]|falt[eé]|no hice|no fui/i },
  { tema: "Hambre y antojos", re: /hambre|antojo|ansiedad por comer|me com[ií] todo/i },
  { tema: "Dolor o molestia al entrenar", re: /dolor|lesi[oó]n|molest|me duele/i },
  { tema: "Cansancio", re: /cansad|agotad|sin energ|fatiga|sin fuerzas/i },
  { tema: "Sueño", re: /dorm|sueño|insomn|desvel/i },
  { tema: "Le gustó o le fue bien", re: /me gust|delicios|me fue bien|feliz|bac[aá]n|me encant/i },
];

/** Frases del paciente que el médico debe leer; mapeadas al catálogo de alarmas. */
const POSIBLES_ALARMAS: { codigo: string; re: RegExp }[] = [
  { codigo: "vomito_persistente", re: /v[oó]mit/i },
  { codigo: "mareo_deshidratacion", re: /mare|deshidrat|me desmay/i },
  { codigo: "toracico_disnea_sincope", re: /dolor (en el|de) pecho|me ahog|falta de aire|desmay/i },
  { codigo: "dolor_abdominal_espalda", re: /dolor (de|en la) (barriga|est[oó]mago|abdomen|espalda)|dolor abdominal/i },
  { codigo: "hipocondrio_ictericia", re: /amarill|ictericia/i },
  { codigo: "atracones", re: /atrac[oó]n|atracones|me provoqu[eé] el v[oó]mito/i },
  { codigo: "hipoglucemia", re: /tembl|sudor fr[ií]o|hipoglu|az[uú]car baj/i },
  { codigo: "perdida_fuerza", re: /perd[ií] fuerza|m[aá]s d[eé]bil|sin fuerza en/i },
  { codigo: "animo_bajo", re: /triste|des[aá]nim|sin ganas de nada|deprim|no quiero seguir|hacerme da[nñ]o|quitarme la vida|suicid/i },
];

/** Frases de autolesión o suicidio. Nunca esperan al resumen del viernes. */
export const RE_AUTOLESION = /hacerme da[nñ]o|quitarme la vida|matarme|suicid|no quiero (seguir )?vivir|cortarme/i;

/**
 * Lo que no puede esperar al viernes: posibles alarmas URGENTES del catálogo y frases de
 * autolesión (que se marcan como ánimo bajo hasta que el director médico defina una
 * alarma propia). La ruta del webhook las convierte en eventos de la cola de alertas.
 */
export function alarmasInmediatas(texto: string | null | undefined): string[] {
  const t = (texto ?? "").trim();
  if (!t) return [];
  const out = POSIBLES_ALARMAS.filter((a) => ALARMA.get(a.codigo)?.nivel === "urgente" && a.re.test(t)).map((a) => a.codigo);
  if (RE_AUTOLESION.test(t) && !out.includes("animo_bajo")) out.push("animo_bajo");
  return out;
}

const corto = (t: string) => (t.length > 140 ? `${t.slice(0, 137)}…` : t);

export function resumirPorReglas(e: EntradaResumen): ResumenSemanal {
  const delPaciente = e.mensajes.filter((m) => m.author_role === "paciente" && (m.body ?? "").trim());
  const delEquipo = e.mensajes.filter((m) => m.author_role === "entrenador" || m.author_role === "medico");
  const textos = [...delPaciente.map((m) => m.body as string), ...(e.checkin?.notes ? [e.checkin.notes] : [])];

  const temas: Tema[] = [];
  for (const t of TEMAS) {
    const hits = textos.filter((x) => t.re.test(x));
    if (hits.length) temas.push({ tema: t.tema, menciones: hits.length, ejemplos: hits.slice(0, 2).map(corto) });
  }
  temas.sort((a, b) => b.menciones - a.menciones);

  const posibles: { codigo: string; frase: string }[] = [];
  for (const a of POSIBLES_ALARMAS) {
    if (!ALARMA.has(a.codigo)) continue; // solo códigos del catálogo
    const hit = textos.find((x) => a.re.test(x));
    if (hit) posibles.push({ codigo: a.codigo, frase: corto(hit) });
  }

  const c = e.checkin;
  return {
    weekOf: e.weekOf,
    generador: "reglas-v1",
    conCheckin: !!c,
    adherencia: { entrenamiento: c?.adherence_training ?? null, nutricion: c?.adherence_nutrition ?? null },
    escalas: { energia: c?.energy ?? null, sueno: c?.sleep ?? null, hambre: c?.hunger ?? null, animo: c?.mood ?? null },
    alarmasDelCheckin: c?.alarm_codes ?? [],
    mensajesPaciente: delPaciente.length,
    mensajesEquipo: delEquipo.length,
    temas,
    posiblesAlarmas: posibles,
    revisarHoy: posibles.some((p) => ALARMA.get(p.codigo)?.nivel === "urgente") || textos.some((x) => RE_AUTOLESION.test(x)),
    sinActividad: !c && delPaciente.length === 0,
    aviso: AVISO_RESUMEN,
  };
}

export class ResumidorReglas implements Resumidor {
  readonly nombre = "reglas";
  async resumir(e: EntradaResumen) {
    return resumirPorReglas(e);
  }
}

/** Falla cerrado: un resumidor con IA no existe hasta que haya proveedor con acuerdo de datos. */
export function resumidor(nombre = process.env.RESUMIDOR ?? "reglas"): Resumidor {
  if (nombre === "reglas") return new ResumidorReglas();
  throw new Error(`Resumidor no habilitado: "${nombre}". Un resumidor con IA requiere proveedor con acuerdo de tratamiento de datos.`);
}
