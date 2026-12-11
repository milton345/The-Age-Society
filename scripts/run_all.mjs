/**
 * RUNNER DE LA SUITE — descubre y corre TODOS los tests compilados.
 *
 * Reemplaza la cadena artesanal de `node a && node b && …` que tenía dos defectos:
 *  1. DOBLE LISTA: un test nuevo añadido al tsc pero no a la cadena compilaba y jamás
 *     corría — falso verde silencioso (nos pasó: la lista llegó a divergir de los docs).
 *  2. CORTE AL PRIMER FALLO: el && abortaba en el primer archivo rojo y nadie veía el
 *     estado del resto de la suite.
 *
 * Ahora: glob de .tests/scripts/test_*.js, corre TODO aunque algo falle, imprime el
 * resumen por suite y escribe .tests/summary.json — la evidencia por ejecución que una
 * due diligence puede pedir ("¿esta versión pasó sus controles?": este archivo, por
 * commit, desde el CI). Sale con código 1 si CUALQUIER suite falló.
 */
import { readdirSync, writeFileSync, existsSync } from "node:fs";
import { spawnSync, execSync } from "node:child_process";
import path from "node:path";

const dir = path.join(process.cwd(), ".tests", "scripts");
if (!existsSync(dir)) {
  console.error("No existe .tests/scripts — corre primero la compilación (tsc -p tsconfig.tests.json).");
  process.exit(1);
}

const files = readdirSync(dir).filter((f) => /^test_.*\.js$/.test(f)).sort();
if (files.length === 0) {
  console.error("Cero archivos test_*.js en .tests/scripts — la suite no puede estar 'en verde' vacía.");
  process.exit(1);
}

let commit = "desconocido";
try { commit = execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim(); } catch { /* sin git */ }

const suites = [];
let anyFailed = false;

for (const file of files) {
  const start = Date.now();
  const res = spawnSync(process.execPath, [path.join(dir, file)], { encoding: "utf8" });
  const ms = Date.now() - start;
  const out = (res.stdout ?? "") + (res.stderr ?? "");
  process.stdout.write(out);

  // Conteo best-effort de asserts (los dos formatos que usan las suites).
  let asserts = 0;
  for (const m of out.matchAll(/(\d+)\s+pasaron/g)) asserts += Number(m[1]);
  for (const m of out.matchAll(/(\d+)\s+asserts?\s+(?:OK|en verde)/gi)) asserts += Number(m[1]);

  const failed = res.status !== 0;
  if (failed) anyFailed = true;
  suites.push({ suite: file.replace(/\.js$/, ""), ok: !failed, asserts, ms });
}

const totalAsserts = suites.reduce((s, x) => s + x.asserts, 0);
const failedSuites = suites.filter((s) => !s.ok);

console.log("\n" + "═".repeat(64));
console.log("RESUMEN DE LA SUITE");
for (const s of suites) {
  console.log(`  ${s.ok ? "✓" : "✗"} ${s.suite.padEnd(28)} ${String(s.asserts).padStart(4)} asserts  ${s.ms} ms`);
}
console.log("─".repeat(64));
console.log(`  ${suites.length} suites · ~${totalAsserts} asserts · ${failedSuites.length} en rojo · commit ${commit}`);
console.log("═".repeat(64));

writeFileSync(
  path.join(process.cwd(), ".tests", "summary.json"),
  JSON.stringify({ commit, date: new Date().toISOString(), suites, totalAsserts, failed: failedSuites.length }, null, 2),
);

process.exit(anyFailed ? 1 : 0);
