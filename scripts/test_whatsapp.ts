/**
 * SEGUIMIENTO POR WHATSAPP — la regla nueva (18-dic-2026) y su espejo en la base.
 *
 * Lo que congela: solo con autorización vigente; solo PDF de plan firmado, mensajes del
 * entrenador y cuestionarios; nunca exámenes, fórmulas ni historia; y un mensaje escrito a
 * mano no habla de medicamentos, dosis, exámenes ni diagnósticos. La prueba de la base
 * (supabase/tests/rls_test.sql) verifica lo mismo con los triggers reales.
 */
import { readdirSync, readFileSync } from "fs";
import { join } from "path";
import { leyendaPdf, PATRON_TEMA_CLINICO, puedeEncolar, RE_TEMA_CLINICO, TIPOS_ENVIO } from "../lib/whatsapp_seguimiento";
import { TEXTO_AVISO } from "../lib/notificaciones";
import { check, done, section } from "./_assert";

const dir = join(__dirname, "..", "..", "supabase", "migrations");
const sql = readdirSync(dir).sort().map((f) => readFileSync(join(dir, f), "utf8")).join("\n");

section("1. La base y la app hablan de los mismos tipos de envío");
const checkKinds = `check (kind in (${TIPOS_ENVIO.map((t) => `'${t}'`).join(", ")}))`;
check("el CHECK de whatsapp_outbox.kind es exactamente TIPOS_ENVIO", sql.includes(checkKinds), checkKinds);
check("la migración contiene el MISMO patrón de tema clínico", sql.includes(PATRON_TEMA_CLINICO));
for (const prohibido of ["laboratorio", "lab_result", "prescription", "formula", "orden", "historia", "encounter"]) {
  check(`ningún tipo de envío es '${prohibido}'`, !TIPOS_ENVIO.some((t) => t.includes(prohibido)));
}

section("2. Sin autorización vigente no sale nada");
for (const tipo of TIPOS_ENVIO) {
  const v = puedeEncolar({ tipo, autorizacionVigente: false, planFirmado: true, texto: "Hola, ¿cómo te fue con las sentadillas?" });
  check(`${tipo}: bloqueado sin autorización`, !v.ok);
}

section("3. El PDF sale solo de un plan firmado");
check("PDF de plan sin firma: bloqueado", !puedeEncolar({ tipo: "plan_nutricion_pdf", autorizacionVigente: true, planFirmado: false }).ok);
check("PDF de plan firmado con autorización: pasa", puedeEncolar({ tipo: "plan_ejercicio_pdf", autorizacionVigente: true, planFirmado: true }).ok);

section("4. Lo clínico nunca va por WhatsApp");
for (const tipo of ["resultado_laboratorio", "formula", "orden_laboratorio", "nota_consulta", "lectura_resultados"]) {
  check(`tipo '${tipo}': rechazado aunque haya autorización`, !puedeEncolar({ tipo, autorizacionVigente: true, planFirmado: true, texto: "x" }).ok);
}
const clinicos = [
  "Sube la semaglutida a 0,5 mg el lunes",
  "Tu Ozempic va igual",
  "Toma 25mg antes de entrenar",
  "Tus exámenes salieron bien",
  "El resultado de la glucosa está alto",
  "La dosis la ajusta el doctor",
  "Te llegó la fórmula médica?",
  "Diagnóstico: resistencia a la insulina",
  "Tu testosterona está baja",
  "Mañana vamos al laboratorio",
];
for (const t of clinicos) check(`mensaje del entrenador rechazado: "${t}"`, !puedeEncolar({ tipo: "mensaje_entrenador", autorizacionVigente: true, texto: t }).ok);
const normales = [
  "¡Buen trabajo hoy! Mañana sube 2 kg en sentadilla si la técnica se sostiene.",
  "Recuerda el meal prep del domingo: 3 recipientes de pollo y arroz.",
  "¿Cómo dormiste? Si estás muy cansado, hacemos la sesión corta de 30 min.",
  "Camina 10 minutos después de almorzar.",
];
for (const t of normales) check(`mensaje normal pasa: "${t.slice(0, 40)}…"`, puedeEncolar({ tipo: "mensaje_entrenador", autorizacionVigente: true, texto: t }).ok);
check("mensaje vacío: rechazado", !puedeEncolar({ tipo: "mensaje_entrenador", autorizacionVigente: true, texto: "   " }).ok);
check("mensaje de más de 1000 caracteres: rechazado", !puedeEncolar({ tipo: "mensaje_entrenador", autorizacionVigente: true, texto: "a".repeat(1001) }).ok);
check("el patrón no confunde 'mg' dentro de una palabra", !RE_TEMA_CLINICO.test("Amigo, ¡vamos!"));

section("5. Las leyendas y los avisos sin PHI");
const ley = [leyendaPdf("plan_nutricion_pdf", 3), leyendaPdf("plan_ejercicio_pdf", 3)];
check("las leyendas de los PDF no tocan temas clínicos", ley.every((l) => !RE_TEMA_CLINICO.test(l)), ley);
check("el aviso sin PHI de siempre sigue igual", TEXTO_AVISO === "Tienes una actualización en The Age Society.");
check("la base sigue imponiendo el aviso sin PHI en notifications_outbox", sql.includes("check (body = 'Tienes una actualización en The Age Society.')"));

done();
