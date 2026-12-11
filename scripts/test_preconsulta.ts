/**
 * PRECONSULTA — TAS-P01 §3. El resumen es apoyo, nunca diagnóstico; lo desconocido bloquea.
 */
import { FLUJO_PRECONSULTA, faltantes, parsePA, resumenPreconsulta, TAS_MOTIVO, type RespuestasPorModulo } from "../lib/preconsulta";
import { MODULES } from "../lib/motor/questionnaires/modules";
import { isApproved } from "../lib/motor/clinical_approval";
import { check, done, section } from "./_assert";

section("1. El intake del motor se usa SIN modificar");
check("flujo = 5 módulos del motor + tas_motivo", FLUJO_PRECONSULTA.map((p) => p.key).join(",") === "profile,nutrition,training,clinical,premium_advanced,tas_motivo");
for (const p of FLUJO_PRECONSULTA.slice(0, 5)) check(`${p.key} es el objeto del motor`, p.questionnaire === MODULES[p.key]);

section("2. Módulo TAS pide lo que P01 exige");
const ids = TAS_MOTIVO.questions.map((q) => q.id);
for (const id of ["motivos", "metas", "men2", "pancreatitis", "pa_casa"]) check(`pregunta ${id}`, ids.includes(id));
check("faltantes detecta requeridas vacías", faltantes(TAS_MOTIVO, {}).includes("men2"));
check("faltantes OK con lo requerido", faltantes(TAS_MOTIVO, { motivos: ["peso"], metas: "x", men2: "no", pancreatitis: "no" }).length === 0);

section("3. Presión arterial");
check("128/82 se lee", JSON.stringify(parsePA("128/82")) === JSON.stringify({ s: 128, d: 82 }));
check("basura → null", parsePA("alta") === null && parsePA("80/120") === null && parsePA("") === null);

const base: RespuestasPorModulo = {
  profile: { age: 45, sex: "f", height_cm: 165, weight_kg: 82, city: "Medellín", goal: "fat_loss" },
  clinical: { conditions: ["none"], chest_pain: "no", glp1_history: "never", hypoglycemia: "never", waist_cm: 92, pregnant: "no" },
  tas_motivo: { motivos: ["peso", "longevidad"], metas: "Sentirme fuerte", men2: "no", pancreatitis: "no", pa_casa: "128/82" },
};

section("4. Resumen para el médico");
const r = resumenPreconsulta(base);
check("motivos y metas pasan al médico", r.motivos.join() === "peso,longevidad" && r.metas === "Sentirme fuerte");
check("IMC calculado", r.imc !== null && r.imc > 30 && r.imc < 30.2, r.imc);
check("cintura 92 en mujer → riesgo elevado (PURE ♀86)", r.cintura.estado === "riesgo_elevado", r.cintura);
check("cintura informa si el umbral está firmado", r.cintura.umbralFirmado === isApproved("waist_thresholds"));
if (!isApproved("findrisc_score")) check("FINDRISC sin firma → NO se muestra puntaje", r.findrisc.estado === "pendiente_firma");
check("PA 128/82 no pasa a presencial", r.presion.pasaPresencial === false);
check("sin contraindicaciones GLP-1 declaradas", r.contraindicacionesGlp1.length === 0, r.contraindicacionesGlp1);

const pa = resumenPreconsulta({ ...base, tas_motivo: { ...base.tas_motivo, pa_casa: "162/96" } });
check("PA ≥160 sistólica → pasa a presencial (P01 §2)", pa.presion.pasaPresencial === true);

section("5. Lo desconocido bloquea; una bandera no cancela, prioriza");
const men2 = resumenPreconsulta({ ...base, tas_motivo: { ...base.tas_motivo, men2: "no_se" } });
check("MEN2 'no sé' aparece como contraindicación a descartar", men2.contraindicacionesGlp1.some((c) => /MEN2/.test(c)));
check("MEN2 'no sé' es bandera bloqueante (tier por defecto)", men2.bloqueantes.some((f) => f.question_id === "men2"));
check("bandera bloqueante → cita prioritaria", men2.prioritaria === true);
const dolor = resumenPreconsulta({ ...base, clinical: { ...base.clinical, chest_pain: "yes" } });
check("dolor torácico al esfuerzo → bloqueante", dolor.bloqueantes.some((f) => f.question_id === "chest_pain"));
const glp1 = resumenPreconsulta({ ...base, clinical: { ...base.clinical, glp1_history: "current" } });
check("GLP-1 actual queda visible para el médico", glp1.glp1 === "current");
check("embarazo → contraindicación GLP-1", resumenPreconsulta({ ...base, clinical: { ...base.clinical, pregnant: "yes" } }).contraindicacionesGlp1.some((c) => /Embarazo/.test(c)));

done();
