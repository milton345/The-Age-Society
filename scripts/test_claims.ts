/**
 * CLAIMS — lo que la app le dice a la gente. Adaptación TAS del test_claims de Elevia.
 *
 * Recorre todo el texto de app/, components/ y lib/ (sin lib/motor, que se audita con
 * sus propias suites) y falla si aparece algo que no se puede decir:
 *  - restos de Elevia ("Elevia", "no somos médicos": aquí SÍ hay médico);
 *  - Remedy Place (no se usa su contenido ni su nombre en la UI);
 *  - promesas de kilos o plazos ("pierde 10 kg", "en 30 días", "garantizado");
 *  - la IA prescribiendo ("la IA te receta", "dosis recomendada por la IA").
 * Si este test falla, la respuesta NUNCA es relajarlo: se corrige el texto.
 */
import { readdirSync, readFileSync, statSync } from "fs";
import { join, relative } from "path";
import { check, done, section } from "./_assert";

const raiz = join(__dirname, "..", "..");
function archivos(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) {
      if (["node_modules", ".next", ".tests", "motor"].includes(e)) continue;
      out.push(...archivos(p));
    } else if (/\.(tsx?|css)$/.test(e)) out.push(p);
  }
  return out;
}

const ficheros = ["app", "components", "lib"].flatMap((d) => archivos(join(raiz, d)));
check("hay archivos que auditar", ficheros.length > 5, ficheros.length);

const PROHIBIDO: Array<[string, RegExp]> = [
  ["marca Elevia", /\bElevia\b/i],
  ["'no somos médicos'", /no somos m[eé]dicos/i],
  ["Remedy Place", /remedy\s*place/i],
  ["promesa de kilos", /(pierde|bajar[aá]s?|baja|perder[aá]s?)\s+(hasta\s+)?\d+\s*(kg|kilos)/i],
  ["promesa de plazo", /\ben\s+\d+\s+(d[ií]as|semanas)\s+(ver[aá]s|lograr[aá]s|perder[aá]s)/i],
  ["'garantizado'", /garantizad[oa]s?\b/i],
  ["la IA prescribe", /(IA|inteligencia artificial)\s+(te\s+)?(receta|prescribe|formula|dosifica)\b/i],
];

section("1. Texto prohibido");
for (const [nombre, re] of PROHIBIDO) {
  const hits = ficheros.filter((f) => {
    // Este propio test y los comentarios que EXPLICAN la regla quedan fuera: se mira el
    // texto sin comentarios de bloque/línea.
    const src = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
    return re.test(src);
  });
  check(`sin ${nombre}`, hits.length === 0, hits.map((h) => relative(raiz, h)));
}

done();
