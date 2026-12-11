/**
 * SCORE ELEVIA Y LA ESCALA DEL CHECK-IN.
 *
 * EL BUG QUE ESTO CONGELA (habría reventado en la semana 1 de la beta):
 *
 *   El formulario usa deslizadores de 1 a 10. Las columnas de la base tenían
 *   `check (adherence_nutrition between 1 and 5)`. Resultado: **cualquiera que
 *   reportara más de 5 —o sea, cualquiera al que le estuviera yendo BIEN— no podía
 *   guardar su check-in.** El insert violaba el constraint, la acción lanzaba, y la
 *   persona veía una pantalla de error justo en el ritual semanal del que depende toda
 *   la retención. Los que iban mal (1–5) sí podían registrarse. Perverso y silencioso.
 *
 * La lección que este archivo protege: **una escala vive en tres sitios** (formulario,
 * base de datos y motor del Score) y los tres tienen que decir lo mismo. Cuando se
 * desalinean, no da un error de compilación: da una pantalla rota a un usuario real.
 *
 * Aquí se prueba el motor. La migración 006 alinea la base. El formulario ya estaba en 1–10.
 */

import { computeScore, scoreBand } from "../lib/motor/engine/score";

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.error(`  ✗ ${name} ${extra}`); }
}

// ---------------------------------------------------------------- 1. La escala es 1–10
console.log("\n1. 🔴 El motor asume escala 1–10 (la misma del formulario y, ahora, de la base)");
{
  const perfecto = computeScore({
    adherence_nutrition: 10, adherence_training: 10, energy: 10,
    sleep: 10, stress: 1, digestion: 10, // estrés 1 = tranquilo (va invertido)
  });
  check("una semana perfecta llega a 100", perfecto === 100, `= ${perfecto}`);
  check("y NO se queda a medio camino (el bug daba ~55 como techo)", perfecto > 90, `= ${perfecto}`);

  const pesimo = computeScore({
    adherence_nutrition: 1, adherence_training: 1, energy: 1,
    sleep: 1, stress: 10, digestion: 1,
  });
  check("la peor semana posible no baja de 0", pesimo >= 0, `= ${pesimo}`);
  check("y es claramente baja", pesimo < 25, `= ${pesimo}`);
}

// ---------------------------------------------------------------- 2. Monotonía
console.log("\n2. Cumplir más SIEMPRE sube el Score (si no, el número no significa nada)");
{
  const base = { adherence_training: 5, energy: 5, sleep: 5, stress: 5, digestion: 5 };
  let anterior = -1;
  let monotono = true;
  for (let adh = 1; adh <= 10; adh++) {
    const s = computeScore({ ...base, adherence_nutrition: adh });
    if (s < anterior) monotono = false;
    anterior = s;
  }
  check("subir la adherencia nunca baja el Score", monotono);

  const conEstres = computeScore({ ...base, adherence_nutrition: 8, stress: 10 });
  const sinEstres = computeScore({ ...base, adherence_nutrition: 8, stress: 1 });
  check("el estrés va INVERTIDO: menos estrés, más Score", sinEstres > conEstres, `${conEstres} vs ${sinEstres}`);
}

// ---------------------------------------------------------------- 3. Robustez
console.log("\n3. No explota con datos incompletos");
{
  const vacio = computeScore({});
  check("sin ningún dato, devuelve un número válido (no NaN)", Number.isFinite(vacio) && vacio >= 0 && vacio <= 100, `= ${vacio}`);

  const fuera = computeScore({ adherence_nutrition: 99, energy: -5 });
  check("valores fuera de rango se recortan, no rompen", fuera >= 0 && fuera <= 100, `= ${fuera}`);
}

// ---------------------------------------------------------------- 4. Bandas
console.log("\n4. Las bandas cualitativas cubren todo el rango");
{
  const bandas = [0, 25, 50, 75, 100].map((n) => scoreBand(n));
  check(
    "toda puntuación tiene una banda con etiqueta y tono",
    bandas.every((b) => b && typeof b.label === "string" && b.label.length > 0 && !!b.tone),
    bandas.map((b) => b?.label).join(" | ")
  );
}

console.log(`\n${passed} pasaron, ${failed} fallaron\n`);
process.exit(failed > 0 ? 1 : 0);
