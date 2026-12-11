/**
 * BASE DE CÁLCULO DE LA PROTEÍNA.
 *
 * El motor le pedía 240 g de proteína a una persona de 120 kg — más de un kilo de pechuga
 * al día — porque escalaba sobre el peso total. La proteína la consume el tejido magro, no
 * la grasa.
 *
 * Estas pruebas fijan tres cosas que no se pueden romper sin darse cuenta:
 *   1. En obesidad, la proteína se calcula sobre PESO AJUSTADO.
 *   2. Las CALORÍAS, no: siguen sobre el peso actual. (Mifflin-St Jeor está validada así.)
 *   3. 🔴 Con enfermedad renal, la proteína BAJA. Nunca sube.
 */

import {
  computeProteinTarget, idealWeightKg, adjustedWeightKg, trainingLevelOf,
  G_POR_KG_RENAL, BMI_UMBRAL_AJUSTE,
} from "../lib/motor/engine/protein";
import { computeTargets, mifflinStJeor } from "../lib/motor/engine/nutrition";

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.error(`  ✗ ${name} ${extra}`); }
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n1. Peso ideal y peso ajustado");
{
  // 175 cm → IMC 22,5 → 22,5 × 1,75² = 68,9 kg
  check("peso ideal a 175 cm ≈ 68,9 kg", idealWeightKg(175) === 68.9, String(idealWeightKg(175)));

  // 120 kg, 175 cm → 68,9 + 0,25 × (120 − 68,9) = 68,9 + 12,8 = 81,7
  const abw = adjustedWeightKg(120, 175);
  check("peso ajustado de 120 kg / 175 cm ≈ 81,7 kg", Math.abs(abw - 81.7) < 0.2, String(abw));
  check("el ajustado está ENTRE el ideal y el actual", abw > 68.9 && abw < 120, String(abw));

  // A quien pesa poco NO se le infla el peso.
  check("quien pesa menos que su ideal conserva su peso real", adjustedWeightKg(60, 175) === 60);
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n2. 🔴 El caso que originó todo: hombre de 120 kg");
{
  const antes = 2.0 * 120; // lo que pedía el motor viejo
  const r = computeProteinTarget({
    sex: "m", age: 40, height_cm: 175, weight_kg: 120, goal: "fat_loss",
    experience: "none", conditions: ["none"], target_kcal: 2200,
  });

  check("usa peso AJUSTADO, no el actual", r.method === "peso_ajustado", r.method);
  check(`el objetivo baja de ${antes} g a algo humano`, r.protein_g < 150, `${r.protein_g} g`);
  check("pero no se queda corto (>110 g)", r.protein_g > 110, `${r.protein_g} g`);
  check("la explicación dice sobre qué peso calculó", /PESO AJUSTADO/.test(r.rationale));
  check("y dice por qué", /tejido magro, no la grasa/.test(r.rationale));

  console.log(`     → antes ${antes} g · ahora ${r.protein_g} g (${r.g_per_kg} g/kg × ${r.basis_kg} kg)`);
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n3. La experiencia entrenando cambia el coeficiente");
{
  const base = { sex: "m" as const, age: 40, height_cm: 175, weight_kg: 120, goal: "fat_loss" as const, target_kcal: 2400 };
  const novato = computeProteinTarget({ ...base, experience: "none" });
  const medio = computeProteinTarget({ ...base, experience: "lt1" });
  const exp = computeProteinTarget({ ...base, experience: "3+" });

  check("sin experiencia < principiante < entrenado",
    novato.protein_g < medio.protein_g && medio.protein_g < exp.protein_g,
    `${novato.protein_g} / ${medio.protein_g} / ${exp.protein_g}`);

  // Morton 2018: el efecto es mayor en entrenados. A quien empieza no se le exige el
  // extremo alto — se le exige algo que pueda cumplir.
  check("a quien nunca entrenó no se le pide el extremo alto (≤1,6 g/kg)", novato.g_per_kg <= 1.6, String(novato.g_per_kg));
  check("al entrenado sí (≥2,0 g/kg)", exp.g_per_kg >= 2.0, String(exp.g_per_kg));

  check("mapeo: 'none' → sin experiencia", trainingLevelOf("none") === "sin_experiencia");
  check("mapeo: 'lt1' → principiante", trainingLevelOf("lt1") === "principiante");
  check("mapeo: '1-3' y '3+' → entrenado",
    trainingLevelOf("1-3") === "entrenado" && trainingLevelOf("3+") === "entrenado");
  check("🔴 lo desconocido NO sube el objetivo (nunca 'entrenado' por defecto)",
    trainingLevelOf(undefined) === "sin_experiencia" && trainingLevelOf("basura") === "sin_experiencia");
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n4. 🔴 Enfermedad renal: la proteína BAJA. Nunca sube.");
{
  const sano = computeProteinTarget({
    sex: "m", age: 45, height_cm: 175, weight_kg: 120, goal: "fat_loss",
    experience: "3+", conditions: ["none"], target_kcal: 2400,
  });
  const renal = computeProteinTarget({
    sex: "m", age: 45, height_cm: 175, weight_kg: 120, goal: "fat_loss",
    experience: "3+", conditions: ["kidney_liver"], target_kcal: 2400,
  });

  check("con riñón enfermo el objetivo es MENOR", renal.protein_g < sano.protein_g,
    `renal ${renal.protein_g} vs sano ${sano.protein_g}`);
  check(`el coeficiente cae a ${G_POR_KG_RENAL} g/kg`, renal.g_per_kg === G_POR_KG_RENAL, String(renal.g_per_kg));
  check("se marca como restringido por riñón", renal.cap === "renal", String(renal.cap));
  check("y el caso va a revisión médica", renal.review_reasons.some((x) => /CONTRAINDICADA/.test(x)));
  check("🔴 ni siquiera un entrenado con obesidad se salta la restricción renal",
    renal.g_per_kg < 1.2, String(renal.g_per_kg));
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n5. Peso normal → nada cambia (no rompemos a quien ya estaba bien)");
{
  const r = computeProteinTarget({
    sex: "f", age: 30, height_cm: 165, weight_kg: 62, goal: "fat_loss",
    experience: "1-3", conditions: ["none"], target_kcal: 1700,
  });
  check("IMC < 30 → se usa el peso ACTUAL", r.method === "peso_actual", r.method);
  check("la base ES su peso", r.basis_kg === 62, String(r.basis_kg));
  check(`IMC ${r.bmi} está por debajo del umbral de ${BMI_UMBRAL_AJUSTE}`, r.bmi < BMI_UMBRAL_AJUSTE);
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n6. 🔴 LAS CALORÍAS SIGUEN SOBRE EL PESO ACTUAL — a propósito");
{
  // Mifflin-St Jeor está desarrollada y validada CON PESO ACTUAL, y es la ecuación
  // recomendada para sobrepeso y obesidad. Un cuerpo de 120 kg gasta de verdad más que
  // uno de 69 kg. Calcular las kcal sobre el peso ideal le impondría a la persona con más
  // grasa el déficit MÁS agresivo — justo al revés de lo que hay que hacer.
  const bmrReal = mifflinStJeor({ sex: "m", age: 40, height_cm: 175, weight_kg: 120, goal: "fat_loss" });
  const bmrIdeal = mifflinStJeor({ sex: "m", age: 40, height_cm: 175, weight_kg: 68.9, goal: "fat_loss" });

  check("el BMR de 120 kg es MAYOR que el de su peso ideal", bmrReal > bmrIdeal,
    `${Math.round(bmrReal)} vs ${Math.round(bmrIdeal)}`);
  check("y la diferencia es grande (>400 kcal): no es un detalle", bmrReal - bmrIdeal > 400,
    `${Math.round(bmrReal - bmrIdeal)} kcal`);

  const t = computeTargets({
    sex: "m", age: 40, height_cm: 175, weight_kg: 120, goal: "fat_loss",
    activity: "light", training_days: 3, experience: "none", conditions: ["none"],
  });
  // El BMR del motor tiene que coincidir con Mifflin sobre el peso REAL.
  check("🔴 computeTargets usa el peso real para las kcal", Math.abs(t.bmr - bmrReal) < 1,
    `${t.bmr} vs ${Math.round(bmrReal)}`);
  check("...y el peso AJUSTADO para la proteína", t.protein_basis_method === "peso_ajustado",
    t.protein_basis_method);
  check("la asimetría queda registrada en el plan", t.protein_basis_kg < 120 && t.protein_basis_kg > 68,
    `base proteína ${t.protein_basis_kg} kg, peso real 120 kg`);

  console.log(`     → kcal sobre 120 kg (${t.target_kcal} kcal) · proteína sobre ${t.protein_basis_kg} kg (${t.protein_g} g)`);
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n7. La proteína cabe dentro de las calorías del día");
{
  // Caso extremo: mujer pequeña con objetivo agresivo. La proteína no puede comerse
  // el plato entero y dejar sin espacio a grasa y carbohidratos.
  const r = computeProteinTarget({
    sex: "f", age: 30, height_cm: 155, weight_kg: 95, goal: "recomp",
    experience: "3+", conditions: ["none"], target_kcal: 1300,
  });
  const pctKcal = (r.protein_g * 4) / 1300;
  check("la proteína no pasa del 40% de las kcal", pctKcal <= 0.401, `${Math.round(pctKcal * 100)}%`);
  if (pctKcal > 0.39) {
    check("y si se recortó, lo dice", r.review_reasons.some((x) => /recortó/.test(x)));
  }
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n8. Señales para el humano que revisa");
{
  const severa = computeProteinTarget({
    sex: "m", age: 45, height_cm: 170, weight_kg: 125, goal: "fat_loss",
    experience: "none", conditions: ["none"], target_kcal: 2200,
  });
  check(`IMC ${severa.bmi} ≥ 40 → se pide medición real de masa magra`,
    severa.review_reasons.some((x) => /masa magra/.test(x)), severa.review_reasons.join(" | "));

  const mayor = computeProteinTarget({
    sex: "f", age: 68, height_cm: 160, weight_kg: 78, goal: "health",
    experience: "none", conditions: ["none"], target_kcal: 1600,
  });
  check("en adulto mayor se avisa de la sarcopenia",
    mayor.review_reasons.some((x) => /sarcopenia/i.test(x)), mayor.review_reasons.join(" | "));
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n9. El objetivo ahora SÍ es alcanzable con el catálogo");
{
  // Antes: 240 g objetivo, techo del catálogo 171 g → 71%. Se marcaba SIEMPRE.
  // Cuando todo se marca, nada se marca: la señal de revisión era inútil.
  const r = computeProteinTarget({
    sex: "m", age: 40, height_cm: 175, weight_kg: 120, goal: "fat_loss",
    experience: "none", conditions: ["none"], target_kcal: 2200,
  });
  const TECHO_CATALOGO = 171; // medido en B25 para este perfil
  check("🔴 el objetivo ya cabe dentro de lo que el catálogo puede servir",
    r.protein_g <= TECHO_CATALOGO,
    `objetivo ${r.protein_g} g vs techo ${TECHO_CATALOGO} g`);
  console.log(`     → el catálogo cubre el ${Math.round((TECHO_CATALOGO / r.protein_g) * 100)}% del objetivo`);
}

console.log(`\n${passed} pasaron, ${failed} fallaron\n`);
process.exit(failed > 0 ? 1 : 0);
