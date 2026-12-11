/**
 * CIRCUNFERENCIA DE CINTURA — umbrales de PURE Colombia (2023).
 *
 * 6.580 colombianos · 12 años de seguimiento · desenlaces DUROS (infarto, ACV, falla
 * cardiaca, muerte CV, diabetes incidente). Cortes: hombres 89 cm (HR 1,76) · mujeres 86 cm (HR 1,41).
 *
 * Estas pruebas fijan cuatro cosas:
 *   1. NO usamos los cutoffs de EE.UU. (102/88): derivados en poblacion blanca
 *      norteamericana, SUB-DETECTAN el riesgo en latinos.
 *   2. NO usamos los de la IDF (90/80): la propia IDF admite que son prestados de
 *      poblacion asiatica "hasta que haya datos". Ya hay datos.
 *   3. Una persona con IMC normal y cintura alta ES un caso.
 *   4. Un dato implausible NUNCA se toma por bueno.
 */

import {
  assessWaist, waistProgress,
  CINTURA_RIESGO_ELEVADO, CINTURA_ATENCION, COMO_MEDIR_LA_CINTURA,
} from "../lib/motor/engine/waist";

let passed = 0, failed = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.error(`  ✗ ${name} ${extra}`); }
}

console.log("\n1. 🔴 Los umbrales son los de PURE Colombia — ni gringos ni prestados");
{
  check("hombre: riesgo elevado a 89 cm (PURE, HR 1,76)", CINTURA_RIESGO_ELEVADO.m === 89);
  check("mujer: riesgo elevado a 86 cm (PURE, HR 1,41)", CINTURA_RIESGO_ELEVADO.f === 86);
  // NCEP ATP III (EE.UU.): 102/88. Derivados en poblacion blanca norteamericana. Un latino
  // acumula grasa visceral a circunferencias MENORES: usar 102 haria el producto peor.
  check("🔴 NO usamos el cutoff estadounidense de 102 cm en hombres", CINTURA_RIESGO_ELEVADO.m !== 102);
  check("🔴 NO usamos el cutoff estadounidense de 88 cm en mujeres", CINTURA_RIESGO_ELEVADO.f !== 88);
  check("🔴 tampoco el prestado de Asia (90 cm) en hombres", CINTURA_RIESGO_ELEVADO.m !== 90);
  check("el umbral de ATENCIÓN es más sensible que el de riesgo",
    CINTURA_ATENCION.m < CINTURA_RIESGO_ELEVADO.m && CINTURA_ATENCION.f < CINTURA_RIESGO_ELEVADO.f);
}

console.log("\n2. Clasificación de riesgo");
{
  check("hombre 84 cm → normal", assessWaist(84, "m").risk === "normal");
  check("hombre 86 cm → atención", assessWaist(86, "m").risk === "atencion");
  check("hombre 91 cm → riesgo elevado", assessWaist(91, "m").risk === "riesgo_elevado");
  check("mujer 78 cm → normal", assessWaist(78, "f").risk === "normal");
  check("mujer 82 cm → atención", assessWaist(82, "f").risk === "atencion");
  check("mujer 88 cm → riesgo elevado", assessWaist(88, "f").risk === "riesgo_elevado");
}

console.log("\n3. El aviso al revisor cita la evidencia, no una opinión");
{
  const h = assessWaist(92, "m");
  check("menciona PURE Colombia", h.review_reasons.some((r) => /PURE Colombia/.test(r)));
  check("menciona el HR real (1,76 en hombres)", h.review_reasons.some((r) => /1,76/.test(r)));
  check("y los 12 años de seguimiento", h.review_reasons.some((r) => /12 años/.test(r)));
  const m = assessWaist(90, "f");
  check("en mujeres cita su HR (1,41)", m.review_reasons.some((r) => /1,41/.test(r)));
}

console.log("\n4. 🔴 IMC normal + cintura alta = CASO");
{
  // Mujer 1,65 m · 68 kg → IMC 25,0. Pasaria casi desapercibida por IMC. Cintura 88 cm.
  const a = assessWaist(88, "f");
  check("cintura 88 cm en mujer con IMC 25 → riesgo elevado igual", a.risk === "riesgo_elevado");
  check("🔴 y el aviso dice que aplica AUNQUE EL IMC SEA NORMAL",
    a.review_reasons.some((r) => /IMC SEA NORMAL/i.test(r)), a.review_reasons.join(" | "));
  check("y explica por qué: la cintura predice eventos mejor que el IMC",
    a.review_reasons.some((r) => /mejor que el IMC/i.test(r)));
}

console.log("\n5. 🔴 Sexo no declarado → umbral MÁS ESTRICTO");
{
  const na = assessWaist(87, "na");
  check("sin sexo, 87 cm ya marca riesgo elevado (umbral femenino, el más bajo)",
    na.risk === "riesgo_elevado", na.risk);
  check("...mientras que un hombre a 87 cm sale solo en atención",
    assessWaist(87, "m").risk === "atencion");
}

console.log("\n6. 🔴 Un dato implausible NO se toma por bueno");
{
  const absurdo = assessWaist(300, "m");
  check("300 cm → dato descartado", absurdo.risk === "no_reportada" && absurdo.cm === null);
  check("y se avisa al revisor", absurdo.review_reasons.length > 0);
  check("0 cm → descartado", assessWaist(0, "f").risk === "no_reportada");
  const nulo = assessWaist(null, "f");
  check("null → 'no reportada', sin romperse", nulo.risk === "no_reportada" && nulo.cm === null);
  check("y el mensaje invita a medirla", /cinta métrica/.test(nulo.message));
}

console.log("\n7. 🔴 EL CICLO MENSTRUAL — la razón por la que esto vale la pena");
{
  // Una mujer en fase lutea puede subir 1,5 kg de AGUA y bajar 1 cm de cintura la misma
  // semana. Si solo miramos la bascula, le decimos que fracaso. Y no fracaso.
  const p = waistProgress(83, 84);
  check("bajó 1 cm de cintura", p.delta_cm === -1);
  check("🔴 el mensaje lo dice explícitamente: es grasa, no agua",
    /grasa abdominal, no agua/i.test(p.message), p.message);
  check("el dato es plausible", !p.implausible);
}

console.log("\n8. Un cambio fisiológicamente imposible se rechaza");
{
  const imposible = waistProgress(78, 86);
  check("−8 cm en una semana → implausible", imposible.implausible, String(imposible.delta_cm));
  check("y se le explica cómo medir bien", /mismo sitio|punto medio/i.test(imposible.message));
  check("−1 cm en una semana → plausible", !waistProgress(85, 86).implausible);
}

console.log("\n9. Se mantiene → no se dramatiza");
{
  const igual = waistProgress(85.2, 85);
  check("+0,2 cm → 'se mantuvo'", /mantuvo/i.test(igual.message), igual.message);
  check("y no se le llama fracaso", !/\bfracas|\bmalo\b|\bpeor\b/i.test(igual.message), igual.message);
}

console.log("\n10. La instrucción de medición es estandarizada");
{
  check("dice el punto medio costilla–cadera", /última costilla|punto medio/i.test(COMO_MEDIR_LA_CINTURA));
  check("🔴 y advierte de NO medir por el ombligo", /ombligo/i.test(COMO_MEDIR_LA_CINTURA));
  check("y de no meter la barriga", /sin meter la barriga|espiración/i.test(COMO_MEDIR_LA_CINTURA));
}

console.log(`\n${passed} pasaron, ${failed} fallaron\n`);
process.exit(failed > 0 ? 1 : 0);
