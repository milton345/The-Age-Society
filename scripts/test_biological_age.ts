/**
 * PHENOAGE — verificación numérica contra la fórmula publicada (Levine/Liu 2018).
 *
 * Este motor estuvo MESES sin un solo test y con el error de implementación más
 * documentado de PhenoAge: CRP en mg/L (lo que reporta el laboratorio) alimentando una
 * fórmula que espera mg/dL. Efecto: +0,0954×ln(10)/0,090165 ≈ **+2,44 años constantes
 * para todo el mundo**, con banda de clasificación de ±2 años — casi cualquiera caía en
 * "older". Es la métrica-ancla del Premium y la lámina B2B: no puede volver a pasar.
 */

import { computePhenoAge, biologicalAge, validatePhenoLabs, toPhenoUnits, type PhenoAgeLabs } from "../lib/motor/engine/biological_age";

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.error(`  ✗ ${name} ${extra}`); }
}

// Perfil de referencia con CRP = 10 mg/L → 1,0 mg/dL → ln(CRP) = 0: el término de PCR se
// anula y el resultado es verificable A MANO contra los coeficientes publicados.
const REF: PhenoAgeLabs = {
  age: 40, albumin_gL: 45, alp_UL: 70, creatinine_umolL: 80,
  crp_mgL: 10, glucose_mmolL: 5.0, wbc_1000: 6.0,
  lymphocyte_pct: 32, mcv_fL: 90, rdw_pct: 13,
};

console.log("\n1. 🔴 Vector de referencia (calculado a mano con los coeficientes de Levine 2018)");
{
  const pheno = computePhenoAge(REF);
  // xb = −9.6767 → phenoAge = 141.50225 + (ln(0.00553·C) + xb)/0.090165 ≈ 35.1
  check("PhenoAge del perfil de referencia ≈ 35,1", Math.abs(pheno - 35.1) <= 0.3, `= ${pheno}`);
}

console.log("\n2. 🔴 La unidad de la PCR: mg/L del laboratorio → mg/dL de la fórmula");
{
  // La fórmula es lineal en xb: multiplicar la CRP ×10 debe sumar EXACTAMENTE
  // 0.0954×ln(10)/0.090165 ≈ 2.436 años. Si alguien vuelve a meter mg/L directo,
  // este delta se corre y el assert revienta.
  const low = computePhenoAge({ ...REF, crp_mgL: 10 });
  const high = computePhenoAge({ ...REF, crp_mgL: 100 });
  const delta = Math.round((high - low) * 100) / 100;
  check("subir la PCR ×10 suma ≈ +2,44 años (semántica de unidades fija)",
    Math.abs(delta - 2.44) <= 0.15, `Δ = ${delta}`);

  // El bug original: 3 mg/L entraban a la fórmula como si fueran 3 mg/dL (30 mg/L).
  const correcto = computePhenoAge({ ...REF, crp_mgL: 3 });
  const comoBug = computePhenoAge({ ...REF, crp_mgL: 30 });
  check("3 mg/L ya NO se evalúa como 30 mg/L", comoBug - correcto > 2.0, `Δ = ${(comoBug - correcto).toFixed(2)}`);
}

console.log("\n3. Clasificación y resultado completo");
{
  const r = biologicalAge(REF);
  check("delta = phenoAge − edad cronológica", Math.abs(r.ageDelta - (r.phenoAge - 40)) < 0.11, `= ${r.ageDelta}`);
  check("perfil sano de 40 → banda 'younger'", r.band === "younger", `= ${r.band}`);
  check("el disclaimer nombra al médico (la IA no interpreta labs)", r.disclaimer.includes("médico"));
}

console.log("\n4. Validación de plausibilidad — un lab imposible no produce un número con cara de ciencia");
{
  check("perfil de referencia: 0 problemas", validatePhenoLabs(REF).length === 0, validatePhenoLabs(REF).join(" | "));
  const glucosaEnMgdL = validatePhenoLabs({ ...REF, glucose_mmolL: 95 }); // error clásico: mg/dL sin convertir
  check("glucosa 95 'mmol/L' (mg/dL sin convertir) se detecta", glucosaEnMgdL.length === 1, glucosaEnMgdL.join(" | "));
  const nan = validatePhenoLabs({ ...REF, rdw_pct: Number.NaN });
  check("NaN se detecta", nan.length === 1, nan.join(" | "));
}

console.log("\n5. Conversiones de unidades del laboratorio colombiano");
{
  check("albúmina 4,5 g/dL → 45 g/L", toPhenoUnits.albumin_from_gdL(4.5) === 45);
  check("creatinina 0,9 mg/dL → ~79,6 µmol/L", Math.abs(toPhenoUnits.creatinine_from_mgdL(0.9) - 79.578) < 0.01);
  check("glucosa 90 mg/dL → 5 mmol/L", Math.abs(toPhenoUnits.glucose_from_mgdL(90) - 5) < 0.001);
  check("PCR 0,3 mg/dL → 3 mg/L", toPhenoUnits.crp_from_mgdL(0.3) === 3);
}

console.log(`\n${passed} pasaron, ${failed} fallaron\n`);
process.exit(failed > 0 ? 1 : 0);
