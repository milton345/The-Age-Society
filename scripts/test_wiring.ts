/**
 * PRUEBAS DEL CABLEADO — los motores existían y NO SE USABAN.
 *
 * Estas pruebas no verifican fórmulas (eso ya lo hacen test_trend_glp1 y test_protein).
 * Verifican lo único que importaba: que el motor DE VERDAD los llame. Un motor probado
 * y desconectado es un motor que no existe.
 */
import { computeAdjustment, type CheckinRecord } from "../lib/motor/plans/adjust";
import { computeTargets } from "../lib/motor/engine/nutrition";
import { tierFor } from "../lib/motor/plans/red_flags";
import { isApproved } from "../lib/motor/clinical_approval";
import type { Answers } from "../lib/motor/questionnaires/types";

let pass = 0, fail = 0;
function ok(cond: boolean, msg: string) {
  if (cond) { pass++; } else { fail++; console.error("  ✗ " + msg); }
}

const A: Answers = {
  sex: "f", age: 34, height_cm: 165, weight_kg: 80, goal: "fat_loss",
  days_per_week: "3", steps: "medio", experience: "lt1", conditions: [],
} as unknown as Answers;

// 🔴 ESCALA 1–10 (la del formulario y la base). "Cumplió bien" es 9/10, no 5/5.
function ci(week: number, kg: number, adh = 9): CheckinRecord {
  return {
    week_number: week, adherence_nutrition: adh, adherence_training: adh,
    energy: 7, weight_kg: kg, details: null, created_at: "2026-07-01",
  };
}

// ═══ 1. LA SEMANA RUIDOSA NO RECORTA CALORÍAS ═══════════════════════════════
// El caso real: mujer en fase lútea. Cumplió el plan. La báscula sube 1,2 kg de agua.
// El motor viejo leía "no bajó" y le recortaba comida. El nuevo espera.
{
  const checkins = [ci(4, 79.9), ci(3, 78.7), ci(2, 79.1), ci(1, 79.6)];
  const adj = computeAdjustment(A, checkins);
  ok(adj.kcalFactor === 0, "semana ruidosa (+1.2 kg): NO debe recortar calorías");
  ok(adj.trend?.usable_for_adjustment === false, "semana ruidosa: tendencia no usable");
  ok(adj.trend?.hold_reason === "semana_ruidosa", "hold_reason = semana_ruidosa");
  ok(adj.changes.some((c) => c.length > 0), "debe explicarle a la persona por qué no ajustó");
}

// ═══ 2. SIMÉTRICO: el desplome también es agua ══════════════════════════════
{
  const checkins = [ci(4, 77.4), ci(3, 79.0), ci(2, 79.3), ci(1, 79.6)];
  const adj = computeAdjustment(A, checkins);
  ok(adj.kcalFactor === 0, "desplome (−1.6 kg): tampoco ajusta. La regla es simétrica.");
}

// ═══ 3. POCOS DATOS = NO HAY TENDENCIA ══════════════════════════════════════
{
  const adj = computeAdjustment(A, [ci(1, 79.6)]);
  ok(adj.kcalFactor === 0, "1 check-in: no se ajusta nada");
  ok(adj.trend?.hold_reason === "pocos_datos", "hold_reason = pocos_datos");
}

// ═══ 4. SEMANA LIMPIA + CUMPLIÓ + ESTANCADO → sí ajusta ═════════════════════
{
  const checkins = [ci(4, 79.4), ci(3, 79.5), ci(2, 79.6), ci(1, 79.7)];
  const adj = computeAdjustment(A, checkins);
  ok(adj.trend?.usable_for_adjustment === true, "semana limpia: tendencia usable");
  ok(adj.kcalFactor === -0.05, "cumplió y no se movió → −5%");
}

// ═══ 5. NO CUMPLIÓ → NO SE RECORTA, aunque la tendencia sea limpia ══════════
{
  const checkins = [ci(4, 79.4, 2), ci(3, 79.5, 2), ci(2, 79.6, 2), ci(1, 79.7, 2)];
  const adj = computeAdjustment(A, checkins);
  ok(adj.kcalFactor === 0, "adherencia baja: JAMÁS se recorta. La adherencia manda.");
}

// ═══ 6. EL PESO QUE MANDA ES LA TENDENCIA, NO LA BÁSCULA ════════════════════
{
  const checkins = [ci(4, 82.0), ci(3, 78.5), ci(2, 78.6), ci(1, 78.7)];
  const adj = computeAdjustment(A, checkins);
  ok(adj.currentWeightKg !== 82.0, "currentWeightKg NO puede ser la báscula cruda (82.0)");
  ok((adj.currentWeightKg ?? 0) < 81, "currentWeightKg debe ser la tendencia suavizada");
}

// ═══ 7. GLP-1: EL DÉFICIT NO SE APILA ═══════════════════════════════════════
{
  const base = computeTargets({ sex: "f", age: 34, height_cm: 165, weight_kg: 95, goal: "fat_loss", experience: "lt1", conditions: [] });
  const g = computeTargets({ sex: "f", age: 34, height_cm: 165, weight_kg: 95, goal: "fat_loss", experience: "lt1", conditions: [], glp1_active: true });
  ok(g.target_kcal === g.tdee, "GLP-1 activo: el objetivo calórico ES el TDEE (mantenimiento)");
  ok(g.target_kcal > base.target_kcal, "GLP-1 activo: come MÁS que con déficit apilado");
  ok(g.deficit_pct === 0, "GLP-1 activo: deficit_pct = 0");
  ok(g.glp1_deficit_suppressed === true, "bandera auditable glp1_deficit_suppressed");
  ok(g.protein_g > base.protein_g, "GLP-1 activo: la proteína SUBE");
  ok(g.needs_review === true, "GLP-1 activo: siempre needs_review");
}

// ═══ 8. 🔴 EL FRENO RENAL GANA SOBRE EL MULTIPLICADOR DE GLP-1 ══════════════
// La regla que suena razonable y hace daño: "toma Ozempic, súbele la proteína".
// Si tiene enfermedad renal, NO. La restricción manda.
{
  const renal = computeTargets({ sex: "m", age: 50, height_cm: 175, weight_kg: 100, goal: "fat_loss", experience: "3+", conditions: ["kidney_liver"] });
  const renalGlp1 = computeTargets({ sex: "m", age: 50, height_cm: 175, weight_kg: 100, goal: "fat_loss", experience: "3+", conditions: ["kidney_liver"], glp1_active: true });
  ok(renalGlp1.protein_g === renal.protein_g, "🔴 renal + GLP-1: la proteína NO sube. El freno de seguridad gana.");
  ok(renalGlp1.review_reasons.some((r) => r.includes("renal")), "renal + GLP-1: lo dice en voz alta");
}

// ═══ 9. LA PROTEÍNA NUNCA PASA DEL 40% DE LAS KCAL ══════════════════════════
{
  const g = computeTargets({ sex: "f", age: 25, height_cm: 150, weight_kg: 48, goal: "recomp", experience: "3+", conditions: [], glp1_active: true });
  ok(g.protein_g * 4 <= g.target_kcal * 0.4 + 4, "techo calórico de proteína respetado incluso con GLP-1");
}

// ═══ 10. EL GATE: sin firma médica, GLP-1 sigue BLOQUEANDO ══════════════════
{
  const firmado = isApproved("glp1_track");
  ok(tierFor("glp1_history") === (firmado ? "advisory" : "blocking"),
     "tierFor(glp1_history) sigue la firma de glp1_track y nada más");
  if (!firmado) {
    ok(tierFor("glp1_history") === "blocking",
       "🔴 glp1_track SIN firmar → la bandera BLOQUEA. El motor no atiende a nadie con GLP-1 todavía.");
  }
  ok(tierFor("chest_pain") === "blocking", "dolor de pecho sigue bloqueando (control)");
  ok(tierFor("pregnant") === "blocking", "embarazo sigue bloqueando (control)");
  ok(tierFor("inventada_xyz") === "blocking", "lo desconocido sigue bloqueando (control)");
}

// ═══ 11. 🔴 EL HUECO QUE CASI DEJO ABIERTO ══════════════════════════════════
// Alguien que pierde 1,2 kg CADA semana tiene TODAS las semanas marcadas como ruidosas.
// Con el freno mal puesto, el motor nunca le calculaba el ritmo y NUNCA le subía las
// calorías: se quedaba congelado viendo a una persona desplomarse. El freno del ruido
// existe para no QUITARLE comida por un dato falso — no para negársela cuando se cae.
{
  const checkins = [ci(4, 74.8), ci(3, 76.0), ci(2, 77.2), ci(1, 78.4)];
  const adj = computeAdjustment(A, checkins);
  ok(adj.trend?.usable_for_adjustment === false, "desplome sostenido: la semana sigue siendo ruidosa");
  ok(adj.trend?.rate_pct_per_week !== null, "🔴 pero el RITMO sí se calcula (antes venía null)");
  ok(adj.kcalFactor === +0.05, "🔴 y las calorías SUBEN. La alarma se salta el freno del ruido.");
  ok(adj.reviewReasons.some((r) => r.includes("acelerada")), "y escala a revisión humana");
}

// ═══ 12. La asimetría es intencional: el RECORTE sí lo frena el ruido ═══════
{
  const checkins = [ci(4, 80.9), ci(3, 79.7), ci(2, 79.8), ci(1, 79.9)];
  const adj = computeAdjustment(A, checkins);
  ok(adj.kcalFactor === 0, "subida de agua: NO recorta. Se frena el recorte, no la alarma.");
}

console.log(`\ntest_wiring: ${pass} asserts OK, ${fail} fallos`);
if (fail > 0) process.exit(1);
