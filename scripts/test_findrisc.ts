/**
 * FINDRISC — la tabla del instrumento, congelada.
 *
 * Estas puntuaciones NO son nuestras: son las del score publicado (Lindström &
 * Tuomilehto, Diabetes Care 2003) con el que se hizo la validación de Barranquilla.
 * Cambiar un punto rompe la validación entera — si un test de aquí falla, la respuesta
 * correcta jamás es ajustar el test.
 *
 * También se fija lo institucional: el artefacto `findrisc_score` existe en el gate,
 * arranca SIN firma, y el motor no está cableado a ningún flujo de usuario.
 */

import {
  computeFindrisc, findriscFromAnswers,
  FINDRISC_CORTE_CONFIRMACION, FINDRISC_CORTE_DIABETES_OCULTA,
  type FindriscInput,
} from "../lib/motor/engine/findrisc";
import { CLINICAL_APPROVAL, pendingApprovals, isApproved } from "../lib/motor/clinical_approval";
import { MODULES } from "../lib/motor/questionnaires/modules";
import type { Answers } from "../lib/motor/questionnaires/types";

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.error(`  ✗ ${name} ${extra}`); }
}

const base: FindriscInput = {
  age: 30, sex: "f", bmi: 22, waist_cm: 70,
  activity_30min: true, fruit_veg_daily: true,
  antihypertensive_meds: false, hyperglycemia_history: false,
  family_diabetes: "none",
};
const score = (o: Partial<FindriscInput>) => computeFindrisc({ ...base, ...o })!.score;

console.log("\n1. 🔴 La tabla, ítem por ítem (Lindström 2003)");
{
  check("perfil basal = 0 puntos", score({}) === 0, `= ${score({})}`);
  // Edad: <45=0 · 45–54=2 · 55–64=3 · >64=4
  check("edad 44 → 0", score({ age: 44 }) === 0);
  check("edad 45 → 2", score({ age: 45 }) === 2);
  check("edad 54 → 2", score({ age: 54 }) === 2);
  check("edad 55 → 3", score({ age: 55 }) === 3);
  check("edad 64 → 3", score({ age: 64 }) === 3);
  check("edad 65 → 4", score({ age: 65 }) === 4);
  // IMC: <25=0 · 25–30=1 · >30=3
  check("IMC 24,9 → 0", score({ bmi: 24.9 }) === 0);
  check("IMC 25 → 1", score({ bmi: 25 }) === 1);
  check("IMC 30 → 1", score({ bmi: 30 }) === 1);
  check("IMC 30,1 → 3", score({ bmi: 30.1 }) === 3);
  // Cintura hombres: <94=0 · 94–102=3 · >102=4
  check("cintura ♂ 93,9 → 0", score({ sex: "m", waist_cm: 93.9 }) === 0);
  check("cintura ♂ 94 → 3", score({ sex: "m", waist_cm: 94 }) === 3);
  check("cintura ♂ 102 → 3", score({ sex: "m", waist_cm: 102 }) === 3);
  check("cintura ♂ 102,1 → 4", score({ sex: "m", waist_cm: 102.1 }) === 4);
  // Cintura mujeres: <80=0 · 80–88=3 · >88=4
  check("cintura ♀ 79,9 → 0", score({ waist_cm: 79.9 }) === 0);
  check("cintura ♀ 80 → 3", score({ waist_cm: 80 }) === 3);
  check("cintura ♀ 88 → 3", score({ waist_cm: 88 }) === 3);
  check("cintura ♀ 88,1 → 4", score({ waist_cm: 88.1 }) === 4);
  // Sexo no declarado → bandas femeninas (lo desconocido nunca relaja el filtro)
  check("cintura 85 con sexo 'na' puntúa como ♀ (3)", score({ sex: "na", waist_cm: 85 }) === 3);
  // Binarios
  check("sin actividad diaria → +2", score({ activity_30min: false }) === 2);
  check("sin fruta/verdura diaria → +1", score({ fruit_veg_daily: false }) === 1);
  check("antihipertensivos → +2", score({ antihypertensive_meds: true }) === 2);
  check("glucosa alta previa → +5", score({ hyperglycemia_history: true }) === 5);
  check("familiar 2.º grado → +3", score({ family_diabetes: "second_degree" }) === 3);
  check("familiar 1.er grado → +5", score({ family_diabetes: "first_degree" }) === 5);
  // Máximo teórico
  const max = score({ age: 70, sex: "m", bmi: 35, waist_cm: 110, activity_30min: false,
    fruit_veg_daily: false, antihypertensive_meds: true, hyperglycemia_history: true,
    family_diabetes: "first_degree" });
  check("máximo = 26", max === 26, `= ${max}`);
}

console.log("\n2. Bandas de riesgo y riesgo a 10 años");
{
  const r = (o: Partial<FindriscInput>) => computeFindrisc({ ...base, ...o })!;
  check("6 → bajo", r({ hyperglycemia_history: true, fruit_veg_daily: false }).band === "bajo");
  check("7 → ligeramente elevado", r({ hyperglycemia_history: true, activity_30min: false }).band === "ligeramente_elevado");
  check("11 → ligeramente elevado", r({ hyperglycemia_history: true, family_diabetes: "second_degree",
    activity_30min: false, fruit_veg_daily: false }).band === "ligeramente_elevado");
  check("12 → moderado", r({ hyperglycemia_history: true, family_diabetes: "first_degree",
    activity_30min: false }).band === "moderado");
  check("15 → alto", r({ hyperglycemia_history: true, family_diabetes: "first_degree",
    activity_30min: false, fruit_veg_daily: false, antihypertensive_meds: true }).band === "alto");
  const muyAlto = r({ age: 70, sex: "m", bmi: 32, waist_cm: 103, activity_30min: false,
    fruit_veg_daily: false, antihypertensive_meds: true, hyperglycemia_history: true });
  check("21 → muy alto", muyAlto.band === "muy_alto", `score ${muyAlto.score}`);
  check("cada banda declara su riesgo a 10 años", muyAlto.risk_10y.includes("1 de cada 2"));
}

console.log("\n3. 🔴 Cortes de acción (validación Barranquilla) y mensajes sin diagnóstico");
{
  check("los cortes son 12 y 16", FINDRISC_CORTE_CONFIRMACION === 12 && FINDRISC_CORTE_DIABETES_OCULTA === 16);
  const r = (o: Partial<FindriscInput>) => computeFindrisc({ ...base, ...o })!;
  const once = r({ hyperglycemia_history: true, family_diabetes: "second_degree",
    activity_30min: false, fruit_veg_daily: false }); // 11
  check("11 no dispara confirmación", once.needs_confirmation === false);
  const doce = r({ hyperglycemia_history: true, family_diabetes: "first_degree", activity_30min: false }); // 12
  check("12 dispara recomendación de confirmación glucémica", doce.needs_confirmation === true);
  check("12 aún no es alerta de diabetes oculta", doce.hidden_diabetes_alert === false);
  const dieciseis = r({ age: 52, sex: "m", bmi: 28, waist_cm: 96, activity_30min: false,
    fruit_veg_daily: false, antihypertensive_meds: true, family_diabetes: "first_degree" }); // 2+1+3+2+1+2+5=16
  check("caso de referencia 52♂ = 16", dieciseis.score === 16, `= ${dieciseis.score}`);
  check("16 dispara la alerta de diabetes oculta", dieciseis.hidden_diabetes_alert === true);
  // El lenguaje: nunca diagnóstico, siempre siguiente paso por la ruta de la EPS.
  check("el mensaje dice 'No es un diagnóstico'", dieciseis.message.includes("No es un diagnóstico"));
  check("y apunta a la EPS / ruta preventiva", dieciseis.message.includes("EPS"));
  check("el desglose por ítem es auditable", dieciseis.points.family === 5 && dieciseis.points.hyperglycemia === 0 &&
    dieciseis.points.age === 2 && dieciseis.points.waist === 3);
}

console.log("\n4. Datos imposibles no producen un score");
{
  check("edad NaN → null", computeFindrisc({ ...base, age: Number.NaN }) === null);
  check("edad 15 → null (menor de edad no se tamiza aquí)", computeFindrisc({ ...base, age: 15 }) === null);
  check("cintura 300 → null", computeFindrisc({ ...base, waist_cm: 300 }) === null);
  check("IMC 8 → null", computeFindrisc({ ...base, bmi: 8 }) === null);
}

console.log("\n5. Mapeo desde el intake v3");
{
  const answers: Answers = {
    age: "52", sex: "m", height_cm: "175", weight_kg: "86", // BMI ≈ 28,1
    waist_cm: "96",
    activity_30min: "no", fruit_veg_daily: "no",
    hyperglycemia_history: "no", family_diabetes: "first",
    meds_other: ["antihypertensive"],
  };
  const full = findriscFromAnswers(answers);
  check("con todo presente, computa", full.complete === true);
  if (full.complete) {
    check("y reproduce el caso de referencia (16)", full.result.score === 16, `= ${full.result.score}`);
    check("antihipertensivos salen de meds_other", full.result.points.antihypertensives === 2);
  }

  const { waist_cm: _omitida, ...resto } = answers;
  const sinCintura = findriscFromAnswers(resto as Answers);
  check("sin cintura NO computa un score parcial", sinCintura.complete === false);
  const faltantes = "missing" in sinCintura ? sinCintura.missing : [];
  check("y dice exactamente qué falta", faltantes.includes("waist_cm"), faltantes.join(","));
}

console.log("\n6. 🔴 Lo institucional: gated, sin firma, sin cablear");
{
  check("findrisc_score existe como artefacto del gate", "findrisc_score" in CLINICAL_APPROVAL);
  check("arranca SIN firma", isApproved("findrisc_score") === false);
  check("aparece en los pendientes del preflight", pendingApprovals().includes("findrisc_score"));
  const clinical = MODULES.clinical;
  const ids = clinical.questions.map((q) => q.id);
  check("las 4 preguntas FINDRISC están en el módulo clínico v3",
    ["activity_30min", "fruit_veg_daily", "hyperglycemia_history", "family_diabetes"].every((id) => ids.includes(id)));
  // La cintura se pregunta a TODOS desde 01-sep — pero OPCIONAL: quien no tiene cinta
  // métrica la salta y nada se bloquea. El médico ratifica en la firma (tracker M8).
  const cintura = clinical.questions.find((q) => q.id === "waist_cm");
  check("la cintura se pregunta en el módulo clínico", cintura !== undefined);
  check("y es OPCIONAL (no bloquea a quien no tiene cinta)", cintura?.required !== true);
  check("el módulo clínico subió a v3", clinical.version === 3, `= ${clinical.version}`);
  // Ninguna de las 4 lleva flag: la señal es el score agregado y gated, no el ítem.
  const findriscQs = clinical.questions.filter((q) =>
    ["activity_30min", "fruit_veg_daily", "hyperglycemia_history", "family_diabetes"].includes(q.id));
  check("ninguna pregunta FINDRISC marca bandera por sí sola",
    findriscQs.every((q) => (q.options ?? []).every((o) => !o.flag)));
}

console.log(`\n${passed} pasaron, ${failed} fallaron\n`);
process.exit(failed > 0 ? 1 : 0);
