/**
 * BORRADOR DE LA SEMANA SIGUIENTE (entrega 4) — el motor de siempre, con el check-in.
 */
import { aCheckinsMotor, borradorSemanal, type CheckinFila } from "../lib/ciclo/borrador";
import { esWeeklyPlan, pdfEjercicio, pdfNutricion } from "../lib/planes_pdf";
import type { Answers } from "../lib/motor/questionnaires/types";
import { RE_TEMA_CLINICO } from "../lib/whatsapp_seguimiento";
import { check, done, section } from "./_assert";

const BASE: Answers = {
  age: "40", sex: "male", height_cm: "175", weight_kg: "88", city: "Medellín",
  goal: "fat_loss", meals_per_day: "3", breakfast: "yes", fasting: "no", meals_out: "0-2",
  fav_foods: "arepa", disliked_foods: "ninguno", cravings: "salty", variety_pref: "variety",
  proteins_pref: ["chicken", "eggs"], carbs_pref: ["rice"], fats_pref: ["avocado"],
  allergies: ["none"], restrictions: ["none"],
  budget: "high", cook_time: "mid", cook_skill: "medium",
  tools: ["stove", "oven", "airfryer", "microwave", "blender"],
  binge: "never", experience: "some", injuries: "ninguna", current_pain: "no",
  place: "gym", equipment: ["full_gym"], days_per_week: "3", session_time: "45",
  training_goal: "fat", enjoy: ["weights"], avoid_exercises: "ninguno", free_weights: "comfortable",
  sleep_hours: "7", conditions: ["none"], symptoms: ["none"],
  weight_attempts: "none", glp1_history: "never", pregnant: "no", chest_pain: "no",
};
const ck = (week_of: string, kg: number, adh = 8): CheckinFila => ({ week_of, weight_kg: kg, adherence_training: adh, adherence_nutrition: adh, energy: 7, notes: null, created_at: `${week_of}T23:00:00Z` });

section("1. Check-ins al formato del motor");
const filas = [ck("2026-12-01", 87.6), ck("2026-12-15", 87.1), ck("2026-12-08", 87.3)];
const m = aCheckinsMotor(filas);
check("del más reciente al más antiguo", m[0].created_at.startsWith("2026-12-15") && m[2].created_at.startsWith("2026-12-01"));
check("semana 1 = el más antiguo", m[2].week_number === 1 && m[0].week_number === 3);

section("2. Borrador de la semana siguiente");
const b = borradorSemanal({ respuestas: BASE, banderas: [], semanaAnterior: 3, checkins: filas });
check("no bloquea un caso sin señales clínicas", !b.bloqueado);
// `in` estrecha la unión también en la compilación de pruebas (sin strict).
if ("weeklyPlan" in b) {
  check("la semana sigue a la del plan anterior", b.semana === 4 && b.weeklyPlan.week === 4);
  check("el plan estructurado sirve para los PDF", esWeeklyPlan(b.weeklyPlan));
  check("el contenido para el paciente no trae las notas internas del motor", !b.contenido.includes("NOTAS PARA REVISIÓN INTERNA"));
  check("guarda qué ajustó el motor", Array.isArray((b.motorDraft.ajuste as { cambios: unknown }).cambios));
  const f = { medico: "Dra. Sintética", rethus: "R-1", firmadoEn: "2026-12-18T20:00:00Z" };
  const lineas = [...pdfNutricion({ plan: b.weeklyPlan, nombre: "Ana", firma: f }).lineas, ...pdfEjercicio({ plan: b.weeklyPlan, nombre: "Ana", firma: f }).lineas];
  check("los PDF de la semana nueva no tocan temas clínicos", lineas.every((l) => !RE_TEMA_CLINICO.test(l)));
}
const sinPlan = borradorSemanal({ respuestas: BASE, banderas: [], semanaAnterior: null, checkins: [] });
check("sin plan previo ni check-ins: semana 1", "semana" in sinPlan && sinPlan.semana === 1);

section("3. Lo clínico manda: si el motor bloquea, no hay borrador");
const bloq = borradorSemanal({ respuestas: { ...BASE, chest_pain: "yes" }, banderas: [], semanaAnterior: 2, checkins: filas });
check("dolor torácico en la preconsulta: a revisión médica, sin borrador", "razones" in bloq && bloq.razones.length > 0, bloq);

done();
