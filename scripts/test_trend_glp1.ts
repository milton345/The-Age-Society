/**
 * TENDENCIA DE PESO + TRACK GLP-1.
 *
 * Dos cosas que casi ningun producto "clinico" hace:
 *   1. Leer el peso como TENDENCIA, no como punto. La bascula miente: el ruido de agua es
 *      3-4 veces mas grande que la senal de grasa. El motor le estaba creyendo.
 *   2. Tratar al usuario de GLP-1 como lo que es: alguien con un deficit ya impuesto por un
 *      farmaco, al que NO se le puede apilar otro deficit encima.
 */

import { computeWeightTrend, esSaltoDeAgua, MIN_PUNTOS_PARA_TENDENCIA } from "../lib/motor/engine/weight_trend";
import { planForGlp1, parseGlp1, MULTIPLICADOR_PROTEINA_GLP1 } from "../lib/motor/engine/glp1";

let passed = 0, failed = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.error(`  ✗ ${name} ${extra}`); }
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n1. 🔴 Con menos de 3 check-ins NO se ajustan calorías");
{
  const uno = computeWeightTrend([{ week: 1, kg: 80 }]);
  check("1 punto → no ajustable", !uno.usable_for_adjustment);

  const dos = computeWeightTrend([{ week: 1, kg: 80 }, { week: 2, kg: 81.5 }]);
  check("🔴 2 puntos → TAMPOCO. Antes el motor ajustaba aquí", !dos.usable_for_adjustment);
  check("y se lo explica a la persona", /agua, no grasa|tres semanas/i.test(dos.message), dos.message);

  const tres = computeWeightTrend([{ week: 1, kg: 80 }, { week: 2, kg: 79.6 }, { week: 3, kg: 79.2 }]);
  check("3 puntos → ya se puede", tres.usable_for_adjustment);
  check(`el umbral es ${MIN_PUNTOS_PARA_TENDENCIA}`, MIN_PUNTOS_PARA_TENDENCIA === 3);
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n2. 🔴 EL CASO DEL CICLO MENSTRUAL — el bug que arregla");
{
  // Mujer bajando de verdad (~0,4 kg/semana de grasa) que entra en fase lutea la semana 4
  // y retiene 1,2 kg de agua. La bascula dice que SUBIO. La grasa dice que bajo.
  const t = computeWeightTrend([
    { week: 1, kg: 70.0 },
    { week: 2, kg: 69.6 },
    { week: 3, kg: 69.2 },
    { week: 4, kg: 70.4 },   // ← fase lutea: +1,2 kg sobre la semana anterior
  ]);

  check("la bascula marca 70,4 kg", t.scale_kg === 70.4);
  check("el salto crudo es +1,2 kg", t.last_jump_kg === 1.2, String(t.last_jump_kg));
  check("🔴 pero la TENDENCIA sigue por debajo de la bascula", (t.trend_kg ?? 0) < 70.4,
    `tendencia ${t.trend_kg}`);

  // LO QUE MAS IMPORTA: no se pretende adivinar. Se PARA.
  check("🔴 el motor NO ajusta calorias esta semana", !t.usable_for_adjustment);
  check("y dice por que: semana ruidosa", t.hold_reason === "semana_ruidosa", String(t.hold_reason));
  check("el mensaje le dice que es agua, no grasa", /agua, no grasa/i.test(t.message), t.message.slice(0, 80));
  check("nombra el ciclo como causa posible", /ciclo/i.test(t.message));
  check("y le dice explicitamente que no le tocan las calorias",
    /no te tocamos las calor/i.test(t.message));
  check("el aviso al revisor explica la fisiologia",
    t.review_reasons.some((r) => /NO puede ser grasa/i.test(r)), t.review_reasons.join(" | "));

  // Lo que pasaba ANTES: el motor comparaba semana 4 (70,4) con semana 2 (69,6), veia una
  // SUBIDA, y le recortaba calorias a alguien que estaba perdiendo grasa. Por su fisiologia.
  check("🔴 la lectura ingenua veia +0,8 kg (y habria recortado calorias)", 70.4 - 69.6 > 0);
}

console.log("\n2-bis. La semana siguiente, cuando el agua se va, sí se puede ajustar");
{
  const t = computeWeightTrend([
    { week: 1, kg: 70.0 }, { week: 2, kg: 69.6 }, { week: 3, kg: 69.2 },
    { week: 4, kg: 70.4 },   // lutea
    { week: 5, kg: 68.9 },   // el agua se fue: -1,5 kg... TAMBIEN es un salto
  ]);
  check("🔴 el desplome tambien es agua → tampoco se ajusta", !t.usable_for_adjustment);
  check("y se marca como semana ruidosa", t.hold_reason === "semana_ruidosa");
  // El sistema es simetrico: no premia el desplome ni castiga la subida. Ambos son agua.
}

console.log("\n2-ter. Con datos limpios, el motor sí ajusta");
{
  const t = computeWeightTrend([
    { week: 1, kg: 80.0 }, { week: 2, kg: 79.5 }, { week: 3, kg: 79.1 }, { week: 4, kg: 78.7 },
  ]);
  check("saltos plausibles → ajustable", t.usable_for_adjustment);
  check("sin motivo de espera", t.hold_reason === null);
  check("y detecta que está bajando", (t.rate_pct_per_week ?? 0) > 0, String(t.rate_pct_per_week));
}

console.log("\n3. El ruido de agua se separa de la señal");
{
  check("1,2 kg en una semana es agua", esSaltoDeAgua(1.2));
  check("−1,8 kg en una semana también", esSaltoDeAgua(-1.8));
  check("0,4 kg es plausible como grasa", !esSaltoDeAgua(0.4));
  check("0,9 kg todavía es plausible (déficit agresivo)", !esSaltoDeAgua(0.9));
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n4. Datos imposibles se descartan, no se creen");
{
  const t = computeWeightTrend([
    { week: 1, kg: 80 }, { week: 2, kg: 790 }, { week: 3, kg: 79.5 }, { week: 4, kg: 79 },
  ]);
  check("790 kg descartado", t.points_used === 3, `usados ${t.points_used}`);
  check("y se avisa al revisor", t.review_reasons.some((r) => /fuera de rango/i.test(r)));
  check("la tendencia no queda envenenada", (t.trend_kg ?? 0) < 85, `tendencia ${t.trend_kg}`);
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n5. Estancamiento → información, no fracaso");
{
  const t = computeWeightTrend([
    { week: 1, kg: 80 }, { week: 2, kg: 80.1 }, { week: 3, kg: 79.9 }, { week: 4, kg: 80.0 },
  ]);
  check("tendencia estable", Math.abs(t.rate_pct_per_week ?? 9) < 0.1, String(t.rate_pct_per_week));
  check("🔴 y NO se le llama fracaso", /no es un fracaso|información/i.test(t.message), t.message);
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n6. 🔴 GLP-1 ACTIVO: no se le apila un déficit encima");
{
  const p = planForGlp1("current", "fat_loss", "f");
  check("el track se activa", p.active);
  check("🔴 SUPRIME el déficit del motor", p.suppress_deficit);
  check("la razón está escrita para el revisor",
    p.review_reasons.some((r) => /apilar dos déficits/i.test(r)), p.review_reasons.join(" "));
  check("sube la proteína", p.protein_multiplier === MULTIPLICADOR_PROTEINA_GLP1 && p.protein_multiplier > 1);
  check("🔴 la fuerza deja de ser opcional", p.resistance_training_mandatory);
  check("trae estrategias para comer sin apetito", p.strategies.length >= 4);
  check("y una de ellas es 'la proteína va primero en el plato'",
    p.strategies.some((s) => /primero en el plato/i.test(s)));
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n7. 🔴 NUNCA se opina sobre el medicamento");
{
  const p = planForGlp1("current", "fat_loss", "m");
  const texto = (p.message + " " + p.strategies.join(" ")).toLowerCase();

  // Prohibido: recomendar, dosificar, sugerir empezar/subir/bajar/suspender.
  const prohibido = /te recomendamos.*(ozempic|semaglutida|glp)|deberías (tomar|subir|bajar|suspender)|aumenta la dosis|reduce la dosis|empieza con/;
  check("🔴 el mensaje NO recomienda, dosifica ni sugiere cambiar el fármaco", !prohibido.test(texto));
  check("y dice explícitamente que el medicamento no es asunto nuestro",
    /entre tú y quien te lo recetó/i.test(p.message));
  check("explica el problema real (se pierde músculo)", /músculo/i.test(p.message));
  // No culpa: no dice "te falta disciplina". Al contrario: promete NO dar ese sermon.
  check("🔴 no culpa a la persona por no tener hambre",
    !/(falta|falto|falta de) (de )?(disciplina|fuerza de voluntad)/i.test(texto)
      && !/te falta|no te esfuerzas/i.test(texto));
  check("y lo dice explícitamente: estrategias, no un sermón",
    /sermón sobre disciplina/i.test(p.message));
  check("reconoce que el problema es el fármaco, no la persona",
    /no comes poco por falta|el apetito no es el problema|difícil/i.test(
      p.message + " " + p.strategies.join(" ")));
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n8. Quien lo usó en el pasado también importa");
{
  const p = planForGlp1("past", "fat_loss", "f");
  check("no se activa el track", !p.active);
  check("no se suprime el déficit", !p.suppress_deficit);
  check("🔴 pero se avisa al revisor de la reganancia",
    p.review_reasons.some((r) => /reganancia/i.test(r)), p.review_reasons.join(" "));
}

// ════════════════════════════════════════════════════════════════════════════════
console.log("\n9. Lo desconocido nunca activa un track con fármaco");
{
  check("'never' → sin track", !planForGlp1("never", "fat_loss", "m").active);
  check("valor basura → 'unknown', sin track", parseGlp1("cualquier-cosa") === "unknown");
  check("undefined → 'unknown'", parseGlp1(undefined) === "unknown");
  check("🔴 'unknown' NO activa el track", !planForGlp1("unknown", "fat_loss", "m").active);
}

console.log(`\n${passed} pasaron, ${failed} fallaron\n`);
process.exit(failed > 0 ? 1 : 0);
