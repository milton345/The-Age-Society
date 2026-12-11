/**
 * SITIO PÚBLICO — publicidad responsable. Si falla, se corrige el contenido, no el test.
 */
import { readdirSync, readFileSync, statSync } from "fs";
import { join, relative } from "path";
import { PLANES, SERVICIOS, PREGUNTAS, PASOS } from "../lib/sitio";
import { check, done, section } from "./_assert";

const raiz = join(__dirname, "..", "..");
const textoConfig = JSON.stringify({ PLANES, SERVICIOS, PREGUNTAS, PASOS });
function archivos(dir: string): string[] {
  try {
    return readdirSync(dir).flatMap((e) => { const p = join(dir, e); return statSync(p).isDirectory() ? archivos(p) : /\.tsx?$/.test(e) ? [p] : []; });
  } catch { return []; }
}
const paginas = archivos(join(raiz, "app", "(sitio)"));
const textoPaginas = paginas.map((f) => readFileSync(f, "utf8")).join("\n");
const todo = textoConfig + textoPaginas;

section("1. No se publicitan medicamentos (zona INVIMA)");
for (const re of [/glp-?1/i, /semaglutid/i, /tirzepatid/i, /liraglutid/i, /ozempic/i, /wegovy/i, /mounjaro/i, /saxenda/i]) {
  check(`sin ${re.source}`, !re.test(todo));
}

section("2. Lo que es indicación clínica se dice");
for (const id of ["hiperbarica", "sueros", "thermage"]) {
  const s = SERVICIOS.find((x) => x.id === id)!;
  check(`${id}: acceso con valoración médica`, s.acceso === "con_valoracion" && /valoraci[oó]n|indicaci[oó]n/i.test(s.resumen));
}
check("la edad biológica dice que no es diagnóstico y va con lectura médica", /no es un diagn[oó]stico/i.test(SERVICIOS.find((s) => s.id === "edad_biologica")!.resumen) && /lectura/.test(SERVICIOS.find((s) => s.id === "edad_biologica")!.resumen));

section("3. Precios: no se inventan");
for (const p of PLANES) check(`${p.id}: precio null (por confirmar) o número positivo`, p.precio === null || (Number.isInteger(p.precio) && p.precio > 0));

section("4. Sin promesas");
check("sin kilos ni plazos prometidos", !/(pierde|bajar[aá]s?|perder[aá]s?)[^.]{0,30}\d/i.test(todo) && !/\d+\s?(kg|kilos)\b/i.test(todo));
check("sin 'garantizado' ni 'cura'", !/garantizad|\bcura(r|mos)?\b/i.test(todo));
check("sin 'rejuvenece' ni 'revierte la edad'", !/rejuvenec|revierte (tu|la) edad|anti-?aging/i.test(todo));

section("5. Remedy Place: solo inspiración estructural");
check("el sitio no nombra a Remedy Place", !/remedy/i.test(todo), paginas.filter((f) => /remedy/i.test(readFileSync(f, "utf8"))).map((f) => relative(raiz, f)));
check("no hay imágenes externas en el sitio (fotos: solo de Nomádica)", !/https?:\/\/[^"']+\.(jpg|jpeg|png|webp|mp4)/i.test(textoPaginas));

section("6. Seguridad del paciente");
check("FAQ dice que no se atienden urgencias (123)", PREGUNTAS.some((q) => /123/.test(q.r)));
check("FAQ: cero datos clínicos por WhatsApp/correo", PREGUNTAS.some((q) => /WhatsApp/.test(q.r)));

done();
