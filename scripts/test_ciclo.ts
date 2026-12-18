/**
 * CICLO SEMANAL (entrega 3) — fechas, cuestionario y resumen para el médico.
 */
import { ALARMA } from "../lib/alarmas";
import { claveCuestionario, textoCuestionario } from "../lib/ciclo/cuestionario";
import { alarmasInmediatas, resumidor, resumirPorReglas, type MensajeGrupo } from "../lib/ciclo/resumen";
import { lunesDe, lunesSiguiente, proximoSabado8am } from "../lib/ciclo/semana";
import { cronAutorizado } from "../lib/cron";
import { puedeEncolar } from "../lib/whatsapp_seguimiento";
import { check, done, section } from "./_assert";

section("1. Fechas en hora de Bogotá");
// Jueves 17-dic-2026, 6:00 p. m. Bogotá = 23:00 UTC.
const jueves = new Date("2026-12-17T23:00:00Z");
check("el jueves 6 p. m. pertenece a la semana del lunes 14", lunesDe(jueves) === "2026-12-14", lunesDe(jueves));
check("domingo 11 p. m. Bogotá sigue en la misma semana (aunque en UTC ya sea lunes)", lunesDe(new Date("2026-12-21T04:00:00Z")) === "2026-12-14");
check("lunes 0:30 Bogotá ya es la semana nueva", lunesDe(new Date("2026-12-21T05:30:00Z")) === "2026-12-21");
check("viernes 10 a. m. → el plan sale el sábado 19 a las 8 a. m. Bogotá (13:00 UTC)", proximoSabado8am(new Date("2026-12-18T15:00:00Z")) === "2026-12-19T13:00:00.000Z", proximoSabado8am(new Date("2026-12-18T15:00:00Z")));
check("sábado 9 a. m. ya pasó: el sábado siguiente", proximoSabado8am(new Date("2026-12-19T14:00:00Z")) === "2026-12-26T13:00:00.000Z");
check("sábado 7 a. m.: ese mismo sábado", proximoSabado8am(new Date("2026-12-19T12:00:00Z")) === "2026-12-19T13:00:00.000Z");
check("la semana que cubre el plan es la del lunes siguiente", lunesSiguiente(jueves) === "2026-12-21");

section("2. Cuestionario");
const t = textoCuestionario("https://staging.theagesociety.com/");
check("lleva al check-in de la app", t.includes("https://staging.theagesociety.com/m/checkin"));
check("cumple la regla de WhatsApp (sin temas clínicos, ≤1000)", puedeEncolar({ tipo: "cuestionario", autorizacionVigente: true, texto: t }).ok);
check("recuerda la línea 123", /123/.test(t));
check("una clave por paciente y semana", claveCuestionario("p1", "2026-12-14") === "cuestionario:p1:2026-12-14" && claveCuestionario("p1", "2026-12-21") !== claveCuestionario("p1", "2026-12-14"));

section("3. Resumen por reglas");
const m = (author_role: MensajeGrupo["author_role"], body: string): MensajeGrupo => ({ author_role, body, received_at: "2026-12-16T12:00:00Z" });
const r = resumirPorReglas({
  weekOf: "2026-12-14",
  mensajes: [
    m("paciente", "No pude hacer el meal prep del domingo"),
    m("paciente", "El lunes vomité dos veces después del almuerzo"),
    m("paciente", "Me gustó mucho el bowl de pollo"),
    m("entrenador", "Si vomitas, avisa al médico. Hoy sesión corta."),
    m("paciente", ""),
  ],
  checkin: { adherence_training: 6, adherence_nutrition: 4, energy: 5, sleep: 6, hunger: 7, mood: 6, alarm_codes: ["mareo_deshidratacion"], notes: "Mucha hambre en la noche" },
});
check("cuenta mensajes del paciente (sin los vacíos) y del equipo", r.mensajesPaciente === 3 && r.mensajesEquipo === 1, r);
check("detecta el tema de meal prep", r.temas.some((x) => x.tema.startsWith("Meal prep")));
check("detecta hambre desde las notas del check-in", r.temas.some((x) => x.tema.startsWith("Hambre")));
check("posible alarma de vómito, con la frase del paciente", r.posiblesAlarmas.some((a) => a.codigo === "vomito_persistente" && /vomit/.test(a.frase)));
check("la frase del entrenador no cuenta como alarma del paciente", r.posiblesAlarmas.every((a) => !a.frase.includes("avisa al médico")));
check("vómito es urgente: leer hoy", r.revisarHoy);
check("copia las alarmas del check-in", r.alarmasDelCheckin.includes("mareo_deshidratacion"));
check("trae la adherencia del check-in", r.adherencia.nutricion === 4 && r.adherencia.entrenamiento === 6);
check("dice que no diagnostica ni ajusta", /No diagnostica/.test(r.aviso));
check("todas las posibles alarmas son del catálogo", r.posiblesAlarmas.every((a) => ALARMA.has(a.codigo)));
const vacio = resumirPorReglas({ weekOf: "2026-12-14", mensajes: [], checkin: null });
check("sin check-in ni mensajes: sin actividad", vacio.sinActividad && !vacio.revisarHoy);
const autolesion = resumirPorReglas({ weekOf: "2026-12-14", mensajes: [m("paciente", "A veces pienso en hacerme daño")], checkin: null });
check("frase de autolesión: leer hoy", autolesion.revisarHoy);

section("4. Lo que no espera al viernes");
check("vómito → alerta inmediata", alarmasInmediatas("vomité toda la noche").includes("vomito_persistente"));
check("dolor en el pecho → alerta inmediata", alarmasInmediatas("tengo dolor en el pecho al subir escaleras").includes("toracico_disnea_sincope"));
check("autolesión → alerta inmediata (ánimo bajo hasta que haya alarma propia)", alarmasInmediatas("no quiero vivir").includes("animo_bajo"));
check("mareo (prioritario) espera al resumen", alarmasInmediatas("me mareé un poco en el gym").length === 0);
check("texto normal: nada", alarmasInmediatas("Hoy hice todo el entreno, feliz").length === 0 && alarmasInmediatas(null).length === 0);
check("solo códigos urgentes del catálogo, salvo autolesión", alarmasInmediatas("vomité y me desmayé").every((c) => ALARMA.get(c)?.nivel === "urgente"));

section("5. Puertas cerradas");
let error = "";
try { resumidor("ia"); } catch (e) { error = (e as Error).message; }
check("resumidor con IA: no existe sin proveedor con acuerdo de datos", /acuerdo de tratamiento de datos/.test(error));
check("resumidor por defecto: reglas", resumidor("reglas").nombre === "reglas");
check("cron sin secreto configurado: no corre", !cronAutorizado("Bearer x", ""));
check("cron con secreto equivocado: no corre", !cronAutorizado("Bearer malo", "bueno"));
check("cron con secreto correcto: corre", cronAutorizado("Bearer bueno", "bueno"));

done();
