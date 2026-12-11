/**
 * SEÑALES DE ALARMA DEL CHECK-IN — TAS-P02 §4 (+ Protocolo GLP-1 §6 y escalamiento v2).
 *
 * El catálogo vive AQUÍ y en la base (tabla `alarm_catalog`, migración plan_checkin);
 * scripts/test_alarmas.ts exige que sean idénticos. La base dispara el evento con un
 * trigger al insertar el check-in: el paciente no puede "olvidar" mandar la alerta.
 *
 * No diagnostica: ordena la respuesta. Lo urgente le dice al paciente QUÉ HACER YA
 * (urgencias / 123) y avisa al médico con SLA medible.
 */
export type Nivel = "urgente" | "prioritario";

export type Alarma = { codigo: string; texto: string; nivel: Nivel; slaHoras: number; accionPaciente: string };

const URGENCIAS = "Acude a urgencias ahora o llama al 123. Tu médico ya fue avisado.";

export const CATALOGO_ALARMAS: Alarma[] = [
  { codigo: "dolor_abdominal_espalda", texto: "Dolor abdominal intenso que se irradia a la espalda", nivel: "urgente", slaHoras: 4, accionPaciente: URGENCIAS },
  { codigo: "vomito_persistente", texto: "Vómito persistente o no puedo hidratarme", nivel: "urgente", slaHoras: 4, accionPaciente: URGENCIAS },
  { codigo: "hipocondrio_ictericia", texto: "Dolor bajo las costillas a la derecha o piel/ojos amarillos", nivel: "urgente", slaHoras: 4, accionPaciente: URGENCIAS },
  { codigo: "toracico_disnea_sincope", texto: "Dolor en el pecho, falta de aire o desmayo", nivel: "urgente", slaHoras: 4, accionPaciente: URGENCIAS },
  // P02 §4: "Contacto el mismo día" — SLA 4 h hábiles igual que urgente (🔴 ver Q7).
  { codigo: "atracones", texto: "Atracones frecuentes (episodios de pérdida de control al comer)", nivel: "urgente", slaHoras: 4, accionPaciente: "Tu médico te contactará hoy. Si sientes que no puedes con esto solo/a, llama al 123 o a la línea 106." },
  { codigo: "hipoglucemia", texto: "Bajones de azúcar (sudor frío, temblor, mareo que mejora al comer)", nivel: "prioritario", slaHoras: 48, accionPaciente: "Tu médico te contactará en máximo 48 horas. Si el síntoma es intenso o te desmayas, llama al 123." },
  { codigo: "mareo_deshidratacion", texto: "Mareo, debilidad o sensación de deshidratación", nivel: "prioritario", slaHoras: 48, accionPaciente: "Hidrátate con agua y electrolitos. Tu médico te contactará en máximo 48 horas." },
  { codigo: "perdida_fuerza", texto: "Siento que estoy perdiendo fuerza o masa muscular rápido", nivel: "prioritario", slaHoras: 48, accionPaciente: "Lo revisamos en tu próximo control (proteína, dosis y ritmo). Tu médico te contactará." },
  { codigo: "animo_bajo", texto: "Ánimo bajo persistente", nivel: "prioritario", slaHoras: 48, accionPaciente: "Una persona del equipo te contactará. Si tienes pensamientos de hacerte daño, llama ya a la línea 106 o al 123." },
];

export const ALARMA = new Map(CATALOGO_ALARMAS.map((a) => [a.codigo, a]));

/** Síntomas GLP-1 de la lista cerrada (no son alarma por sí mismos; sí se registran). */
export const SINTOMAS_GLP1 = ["nausea", "vomito", "estrenimiento", "dolor_abdominal", "mareo"] as const;

export type Disparo = { alarma: Alarma };

/** Alarmas disparadas por un check-in. Códigos desconocidos se IGNORAN aquí pero la base los rechaza. */
export function evaluarCheckin(codigos: string[]): { urgentes: Alarma[]; prioritarias: Alarma[] } {
  const hits = [...new Set(codigos)].map((c) => ALARMA.get(c)).filter((a): a is Alarma => !!a);
  return { urgentes: hits.filter((a) => a.nivel === "urgente"), prioritarias: hits.filter((a) => a.nivel === "prioritario") };
}

/** ¿Venció el SLA de una alerta sin acuse? */
export function slaVencido(detectadaIso: string, slaHoras: number, acuseIso: string | null, ahora = new Date()): boolean {
  const limite = new Date(detectadaIso).getTime() + slaHoras * 3600 * 1000;
  const fin = acuseIso ? new Date(acuseIso).getTime() : ahora.getTime();
  return fin > limite;
}
