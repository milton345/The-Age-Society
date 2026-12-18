/**
 * SIMULACIÓN DE 4 SEMANAS (entrega 5) — el ciclo completo con datos sintéticos y sin red.
 *
 * Un paciente sintético: firma su plan, autoriza WhatsApp, recibe sus PDF el sábado,
 * contesta el cuestionario del jueves, escribe en el grupo, el médico revisa el resumen
 * del viernes y firma el borrador del motor. En la semana 3 escribe algo urgente; en la
 * semana 4 revoca la autorización. La base real ya está probada en rls_test.sql: aquí se
 * prueba que las piezas de la app encajan y respetan las mismas reglas.
 */
import { borradorSemanal, type CheckinFila } from "../lib/ciclo/borrador";
import { claveCuestionario, textoCuestionario } from "../lib/ciclo/cuestionario";
import { alarmasInmediatas, resumirPorReglas, type MensajeGrupo } from "../lib/ciclo/resumen";
import { lunesDe, lunesSiguiente, proximoSabado8am } from "../lib/ciclo/semana";
import { despachar, type Pendiente, type Repositorio } from "../lib/whatsapp/despacho";
import { CanalPrueba } from "../lib/whatsapp/prueba";
import { pdfEjercicio, pdfNutricion } from "../lib/planes_pdf";
import type { WeeklyPlan } from "../lib/motor/plans/types";
import type { Answers } from "../lib/motor/questionnaires/types";
import { puedeEncolar, RE_TEMA_CLINICO, type TipoEnvio } from "../lib/whatsapp_seguimiento";
import { check, done, section } from "./_assert";

const BASE: Answers = {
  age: "38", sex: "female", height_cm: "165", weight_kg: "78", city: "Medellín",
  goal: "fat_loss", meals_per_day: "3", breakfast: "yes", fasting: "no", meals_out: "0-2",
  fav_foods: "arepa", disliked_foods: "ninguno", cravings: "sweet", variety_pref: "variety",
  proteins_pref: ["chicken", "eggs", "fish"], carbs_pref: ["rice"], fats_pref: ["avocado"],
  allergies: ["none"], restrictions: ["none"],
  budget: "medium", cook_time: "mid", cook_skill: "medium",
  tools: ["stove", "airfryer", "microwave"],
  binge: "never", experience: "some", injuries: "ninguna", current_pain: "no",
  place: "gym", equipment: ["full_gym"], days_per_week: "3", session_time: "45",
  training_goal: "fat", enjoy: ["weights"], avoid_exercises: "ninguno", free_weights: "comfortable",
  sleep_hours: "7", conditions: ["none"], symptoms: ["none"],
  weight_attempts: "none", glp1_history: "never", pregnant: "no", chest_pain: "no",
};

// ── Mundo en memoria: aplica las MISMAS reglas que la base (autorización, plan firmado). ──
type Fila = Pendiente & { status: "pendiente" | "enviado" | "cancelado" | "error"; send_after: string; dedupe?: string };
const mundo = {
  autorizado: true,
  outbox: [] as Fila[],
  docs: new Map<string, { semana: number; firmado: boolean; tipo: "nutricion" | "ejercicio"; sha: string }>(),
  alertas: [] as string[],
  n: 0,
};
function encolar(kind: TipoEnvio, sendAfter: string, opts: { doc?: string; body?: string; dedupe?: string }): boolean {
  const firmado = opts.doc ? mundo.docs.get(opts.doc)?.firmado === true : undefined;
  if (!puedeEncolar({ tipo: kind, autorizacionVigente: mundo.autorizado, planFirmado: firmado, texto: opts.body }).ok) return false;
  if (opts.dedupe && mundo.outbox.some((f) => f.dedupe === opts.dedupe)) return false;
  mundo.outbox.push({ id: `o${++mundo.n}`, patient_id: "p1", kind, plan_document_id: opts.doc ?? null, body: opts.body ?? null, status: "pendiente", send_after: sendAfter, dedupe: opts.dedupe });
  return true;
}
function revocar() {
  mundo.autorizado = false;
  for (const f of mundo.outbox) if (f.status === "pendiente") f.status = "cancelado";
}
function repo(): Repositorio {
  return {
    pendientes: async (lim, ahora) => mundo.outbox.filter((f) => f.status === "pendiente" && f.send_after <= ahora.toISOString()).slice(0, lim),
    destino: async () => (mundo.autorizado ? { tipo: "grupo", grupoId: "G-SINT" } : null),
    pdf: async (id) => { const d = mundo.docs.get(id); return d ? { url: `https://firmado/${id}`, semana: d.semana, nombreArchivo: `${d.tipo}.pdf` } : null; },
    marcarEnviado: async (id) => {
      if (!mundo.autorizado) return { ok: false, error: "La autorización se revocó" };
      const f = mundo.outbox.find((x) => x.id === id)!; f.status = "enviado"; return { ok: true };
    },
    marcarError: async (id) => { mundo.outbox.find((x) => x.id === id)!.status = "error"; },
  };
}
/** Firmar un plan: genera los dos PDF y los encola para la hora de entrega. */
function firmar(plan: WeeklyPlan, entrega: string, firmadoEn: string) {
  const f = { medico: "Dra. Sintética Uno", rethus: "RETHUS-SINT-001", firmadoEn };
  for (const pdf of [pdfNutricion({ plan, nombre: "Lucía", firma: f }), pdfEjercicio({ plan, nombre: "Lucía", firma: f })]) {
    const id = `${pdf.tipo}-s${plan.week}`;
    mundo.docs.set(id, { semana: plan.week, firmado: true, tipo: pdf.tipo, sha: pdf.sha256 });
    const limpio = pdf.lineas.every((l) => !RE_TEMA_CLINICO.test(l));
    check(`semana ${plan.week}: PDF de ${pdf.tipo} sin temas clínicos`, limpio);
    encolar(pdf.tipo === "nutricion" ? "plan_nutricion_pdf" : "plan_ejercicio_pdf", entrega, { doc: id });
  }
}

async function main() {
  const canal = new CanalPrueba();
  const checkins: CheckinFila[] = [];
  const pesos = [77.6, 77.1, 76.9, 76.4];
  const mensajes: MensajeGrupo[][] = [
    [{ author_role: "paciente", body: "Hice el meal prep del domingo, me gustó el pollo", received_at: "" }],
    [{ author_role: "paciente", body: "No pude ir al gym el miércoles, mucho trabajo", received_at: "" }, { author_role: "entrenador", body: "Tranquila, hacemos la corta", received_at: "" }],
    [{ author_role: "paciente", body: "Anoche vomité dos veces después de cenar", received_at: "" }],
    [{ author_role: "paciente", body: "Bien esta semana", received_at: "" }],
  ];

  section("Semana 0. Consulta: el médico firma el plan de la semana 1");
  const s0 = borradorSemanal({ respuestas: BASE, banderas: [], semanaAnterior: null, checkins: [] });
  check("el motor da el plan de la semana 1", "semana" in s0 && s0.semana === 1);
  if (!("weeklyPlan" in s0)) return done();
  const consulta = new Date("2026-12-28T15:00:00Z"); // lunes
  firmar(s0.weeklyPlan, consulta.toISOString(), consulta.toISOString());
  await despachar(repo(), canal, { ahora: consulta });
  check("con autorización, los dos PDF de la semana 1 salen al firmar en consulta", canal.enviados.filter((e) => e.tipo === "documento").length === 2);

  let semanaPlan = 1;
  // Lunes 28-dic-2026; cada vuelta avanza una semana.
  for (let i = 0; i < 4; i++) {
    const lunes = new Date(Date.parse("2026-12-28T15:00:00Z") + i * 7 * 86400000);
    const jueves = new Date(lunes.getTime() + 3 * 86400000 + 8 * 3600000); // jue 23:00 UTC = 6 p. m. Bogotá
    const viernes = new Date(lunes.getTime() + 4 * 86400000);
    const semana = lunesDe(lunes);
    section(`Semana ${i + 1} (${semana})`);

    if (i === 3) {
      revocar();
      check("semana 4: el paciente revoca; lo pendiente se cancela", mundo.outbox.every((f) => f.status !== "pendiente"));
    }

    // Jueves: cuestionario, uno por semana.
    const antes = canal.enviados.length;
    const ok1 = encolar("cuestionario", jueves.toISOString(), { body: textoCuestionario("https://staging.example"), dedupe: claveCuestionario("p1", semana) });
    const ok2 = encolar("cuestionario", jueves.toISOString(), { body: textoCuestionario("https://staging.example"), dedupe: claveCuestionario("p1", semana) });
    check(i < 3 ? "cuestionario encolado una sola vez" : "sin autorización, no se encola el cuestionario", i < 3 ? ok1 && !ok2 : !ok1 && !ok2);
    await despachar(repo(), canal, { ahora: jueves });
    check(i < 3 ? "el cuestionario sale el jueves" : "nada sale por WhatsApp después de revocar", (canal.enviados.length - antes) === (i < 3 ? 1 : 0));

    // El paciente hace su check-in en la app y escribe en el grupo.
    checkins.push({ week_of: semana, weight_kg: pesos[i], adherence_training: i === 1 ? 5 : 8, adherence_nutrition: 8, energy: 7, notes: null, created_at: jueves.toISOString() });
    for (const m of mensajes[i]) for (const c of alarmasInmediatas(m.author_role === "paciente" ? m.body : null)) mundo.alertas.push(`${semana}:${c}`);

    // Viernes: resumen para el médico y borrador de la semana siguiente.
    const r = resumirPorReglas({ weekOf: semana, mensajes: mensajes[i], checkin: { ...checkins[checkins.length - 1], sleep: 7, hunger: 5, mood: 7, alarm_codes: [] } });
    check("el resumen trae el check-in", r.conCheckin);
    if (i === 2) {
      check("semana 3: el vómito del grupo llegó a la cola de alertas sin esperar al viernes", mundo.alertas.includes(`${semana}:vomito_persistente`));
      check("semana 3: el resumen pide leer hoy", r.revisarHoy);
    } else {
      check("sin alarmas, no pide leer hoy", !r.revisarHoy);
    }
    const b = borradorSemanal({ respuestas: BASE, banderas: [], semanaAnterior: semanaPlan, checkins });
    check("el motor propone la semana siguiente", !b.bloqueado);
    if (!("weeklyPlan" in b)) continue;
    check(`es la semana ${semanaPlan + 1}`, b.semana === semanaPlan + 1);
    check("cubre la semana del lunes siguiente", lunesSiguiente(viernes) === lunesDe(new Date(lunes.getTime() + 7 * 86400000)));

    // Borrador sin firmar: su PDF NO puede salir.
    mundo.docs.set(`borrador-s${b.semana}`, { semana: b.semana, firmado: false, tipo: "nutricion", sha: "" });
    check("un PDF de un plan sin firma no se encola", !encolar("plan_nutricion_pdf", viernes.toISOString(), { doc: `borrador-s${b.semana}` }));

    // El médico firma el viernes; los PDF salen el sábado 8 a. m.
    const sabado = proximoSabado8am(viernes);
    const antesSab = canal.enviados.length;
    firmar(b.weeklyPlan, sabado, viernes.toISOString());
    await despachar(repo(), canal, { ahora: viernes });
    check("firmado el viernes, todavía no sale", canal.enviados.length === antesSab);
    await despachar(repo(), canal, { ahora: new Date(sabado) });
    check(i < 3 ? "el sábado a las 8 a. m. salen los dos PDF" : "revocado: los PDF quedan solo en la app", (canal.enviados.length - antesSab) === (i < 3 ? 2 : 0));
    semanaPlan = b.semana;
  }

  section("Cierre");
  const docsEnviados = canal.enviados.filter((e) => e.tipo === "documento");
  check("en total: 2 PDF de consulta + 2 por cada una de las 3 semanas con autorización", docsEnviados.length === 8, docsEnviados.length);
  check("3 cuestionarios (la semana 4 ya había revocado)", canal.enviados.filter((e) => e.tipo === "texto").length === 3);
  check("todo fue al grupo, nada a otro destino", canal.enviados.every((e) => e.destino.tipo === "grupo"));
  check("nada de lo enviado toca temas clínicos", canal.enviados.every((e) => !RE_TEMA_CLINICO.test(e.contenido)));
  check("ningún envío quedó colgado en pendiente", mundo.outbox.every((f) => f.status !== "pendiente"));
  check("el plan llegó a la semana 5 tras 4 ciclos", semanaPlan === 5);
  done();
}

main();
