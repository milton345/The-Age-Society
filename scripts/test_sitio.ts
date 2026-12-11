/**
 * SITIO PÚBLICO: publicidad responsable. Si falla, se corrige el contenido, no el test.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "fs";
import { join, relative } from "path";
import {
  CONCIERGE_MENSAJE, CTA_RESERVA, DESPUES, FILAS_COMPARADOR, FORMAS, PASOS, PASOS_RESERVA, PLANES,
  PREGUNTAS, PRIMERA_VISITA, PUERTAS, RESPALDO, SERVICIOS, CATEGORIAS, FASES,
} from "../lib/sitio";
import { FOTOS, rutaFoto } from "../lib/fotos";
import { check, done, section } from "./_assert";

const raiz = join(__dirname, "..", "..");
const textoConfig = JSON.stringify({ PLANES, SERVICIOS, PREGUNTAS, PASOS, PASOS_RESERVA, PUERTAS, FORMAS, FILAS_COMPARADOR, DESPUES, RESPALDO, PRIMERA_VISITA, CTA_RESERVA, CATEGORIAS, CONCIERGE_MENSAJE, FASES, FOTOS });
function archivos(dir: string): string[] {
  try {
    return readdirSync(dir).flatMap((e) => { const p = join(dir, e); return statSync(p).isDirectory() ? archivos(p) : /\.tsx?$/.test(e) ? [p] : []; });
  } catch { return []; }
}
const paginas = [...archivos(join(raiz, "app", "(sitio)")), ...archivos(join(raiz, "components", "sitio"))];
const textoPaginas = paginas.map((f) => readFileSync(f, "utf8")).join("\n");
const todo = textoConfig + textoPaginas;

section("1. No se publicitan medicamentos (zona INVIMA)");
for (const re of [/glp-?1/i, /semaglutid/i, /tirzepatid/i, /liraglutid/i, /ozempic/i, /wegovy/i, /mounjaro/i, /saxenda/i, /\bNAD\b/, /glutati[oó]n/i, /p[eé]ptido/i]) {
  check(`sin ${re.source}`, !re.test(todo));
}

section("2. Lo que es indicación clínica se dice y no se reserva directo");
for (const id of ["hiperbarica", "sueros", "estetica"]) {
  const s = SERVICIOS.find((x) => x.id === id)!;
  check(`${id}: por valoración, categoría 'indicación' y lo dice el texto`, s.reserva === "por_valoracion" && s.categoria === "indicacion" && /valoraci[oó]n|indicaci[oó]n/i.test(s.resumen));
}
check("nada de la categoría 'indicación' se agenda directo", SERVICIOS.filter((s) => s.categoria === "indicacion").every((s) => s.reserva === "por_valoracion"));
check("lo de la sede no se agenda directo antes de abrir", SERVICIOS.filter((s) => s.modalidad === "sede").every((s) => s.reserva !== "agendar"));
check("'por valoración' lleva a la valoración (/agenda), no a un pago", CTA_RESERVA.por_valoracion.href === "/agenda");
check("la edad biológica dice que no es diagnóstico y va con lectura médica", /no es un diagn[oó]stico/i.test(SERVICIOS.find((s) => s.id === "edad_biologica")!.resumen) && /lectura/.test(SERVICIOS.find((s) => s.id === "edad_biologica")!.resumen));
check("cada servicio pertenece a una categoría publicada", SERVICIOS.every((s) => CATEGORIAS.some((c) => c.id === s.categoria)));

section("3. Membresías: lo que requiere indicación nunca viene incluido");
for (const f of FILAS_COMPARADOR.filter((x) => x.indicacion)) {
  check(`"${f.fila}": ningún nivel lo marca como incluido`, Object.values(f.v).every((v) => v !== true));
}
check("la fila de hiperbárica/sueros/estética está marcada como indicación", FILAS_COMPARADOR.some((f) => f.indicacion && /hiperb[aá]rica/i.test(f.fila) && /sueros/i.test(f.fila) && /est[eé]tica/i.test(f.fila)));
check("cada fila del comparador tiene valor para cada nivel", FILAS_COMPARADOR.every((f) => PLANES.every((p) => p.id in f.v)));
check("ningún plan incluye un servicio de indicación en su lista", PLANES.every((p) => p.incluye.every((i) => !/hiperb[aá]rica|sueros|est[eé]tica|l[aá]ser/i.test(i) || /indicaci[oó]n/i.test(i))));
check("sin 'ilimitado' en ninguna parte (la frecuencia la fija el plan firmado)", !/ilimitad/i.test(todo));
check("la valoración es la puerta recomendada (primera de tres)", PUERTAS.length === 3 && PUERTAS[0].id === "valoracion");
check("los niveles de sede son lista de espera hasta abrir", PLANES.filter((p) => p.id.startsWith("club")).every((p) => p.listaEspera === true));

section("3b. Equipos: solo lo que la sede va a tener (arquitectos, 9 y 11-dic)");
check("sin tina ni baño de hielo (solo crio eléctrica)", !/tina de hielo|ba[ñn]o de hielo|ice bath|inmersi[oó]n en (agua )?fr[ií]a/i.test(todo));
check("Thermage salió de la oferta", !/thermage/i.test(todo));
check("sin marcas de equipos en el sitio (nombres genéricos)", !/morpheus|candela|picosure|inmode|visbody|atlantis|blue ocean|cryobuilt/i.test(todo));
check("sin equipos aún no decididos (rodillo, botas de compresión)", !/rodillo|botas|presoterapia/i.test(todo));
check("sin láser de picosegundos (lo reemplazó Trinity)", !/picosegundo/i.test(todo));
check("estética: Trinity se promociona solo como Liftoning, nunca depilación", !/depilaci|trinity/i.test(todo) && SERVICIOS.some((s) => s.id === "estetica" && /Liftoning/.test(s.resumen)));

section("4. Precios, duraciones y créditos: no se inventan");
for (const p of PLANES) check(`plan ${p.id}: precio null (por definir) o entero positivo`, p.precio === null || (Number.isInteger(p.precio) && p.precio > 0));
for (const s of SERVICIOS) check(`servicio ${s.id}: precio y duración null o enteros positivos`, [s.precioDesde, s.duracionMin].every((x) => x === null || (Number.isInteger(x) && x > 0)));
check("sin cifras de pesos escritas a mano en las páginas", !/\$\s?\d|\d{1,3}(\.\d{3})+\s?(COP|pesos)/i.test(textoPaginas));

section("5. Sin promesas");
check("sin kilos ni plazos prometidos", !/(pierde|bajar[aá]s?|perder[aá]s?)[^.]{0,30}\d/i.test(todo) && !/\d+\s?(kg|kilos)\b/i.test(todo));
check("sin 'garantizado' ni 'cura'", !/garantizad|\bcura(r|mos)?\b/i.test(todo));
check("sin 'rejuvenece' ni 'revierte la edad'", !/rejuvenec|revierte (tu|la) edad|anti-?aging/i.test(todo));
check("sin testimonios", !/testimonio/i.test(todo));

section("6. Remedy Place: solo inspiración estructural");
check("el sitio no nombra a Remedy Place", !/remedy/i.test(todo), paginas.filter((f) => /remedy/i.test(readFileSync(f, "utf8"))).map((f) => relative(raiz, f)));
check("no hay imágenes externas en el sitio (fotos: archivos locales en public/fotos)", !/https?:\/\/[^"'`]+\.(jpg|jpeg|png|webp|mp4)/i.test(textoPaginas));
check("no se copian sus nombres de producto (Day Pass, Remedies, Tech-Remedies)", !/day ?pass|tech-?remed|the remedies/i.test(todo));

section("6b. Fotografía: con fuente y autorización registradas, sin hacerse pasar por la sede");
const dirFotos = join(raiz, "public", "fotos");
const creditos = existsSync(join(dirFotos, "CREDITOS.md")) ? readFileSync(join(dirFotos, "CREDITOS.md"), "utf8") : "";
check("CREDITOS.md registra la fuente (Nomádica) y la autorización", /Nomádica/.test(creditos) && /autorizaci[oó]n/i.test(creditos));
const archivosFoto = existsSync(dirFotos) ? readdirSync(dirFotos).filter((f) => f !== "CREDITOS.md") : [];
check("hay fotos y todas son webp locales", archivosFoto.length > 0 && archivosFoto.every((f) => /\.webp$/.test(f)));
for (const f of archivosFoto) check(`${f}: aparece en CREDITOS.md`, creditos.includes(f));
for (const [id, f] of Object.entries(FOTOS)) {
  for (const w of f.anchos) check(`foto ${id} ${w}: el archivo existe`, existsSync(join(raiz, "public", rutaFoto(id as keyof typeof FOTOS, w))));
  check(`foto ${id}: fuente de Nomádica con lámina y texto alternativo`, /^Nomádica · .+l[aá]mina/.test(f.fuente) && f.alt.length > 10);
}
check("las fotos de referencia lo dicen en la página", /imagen de referencia/i.test(textoPaginas));
check("CREDITOS.md dice que ninguna foto es de la sede ni de pacientes", /ninguna foto es de la sede/i.test(creditos) && /pacientes/i.test(creditos));

section("6c. Lenguaje e información (MAESTRO 11-dic)");
check("la puerta de entrada se llama 'Consulta de longevidad'", SERVICIOS.find((x) => x.id === "valoracion")!.nombre === "Consulta de longevidad");
check("la primera consulta la hace el Dr. Milton Lara (lo dice el servicio)", /Milton Lara/.test(SERVICIOS.find((x) => x.id === "valoracion")!.resumen));
check("los exámenes se piden en la consulta, no antes", PREGUNTAS.some((q) => /se piden en la consulta/i.test(q.r)) && /en la misma consulta/i.test(SERVICIOS.find((x) => x.id === "valoracion")!.resumen));
check("ningún plan ofrece un panel de laboratorios fijo antes de la consulta", !/panel base/i.test(textoConfig));
check("sin 'Agenda tu valoración' en el sitio (ahora es 'consulta')", !/agenda tu valoraci/i.test(todo));
check("la sede abre por fases y el sitio lo dice", FASES.length === 2 && /habilita/i.test(FASES[1].texto) && /por fases/i.test(textoPaginas));
check("el operador aparece en el pie (SALUTEC S.A.S.)", /SALUTEC S\.A\.S\./.test(textoPaginas));

section("7. Seguridad del paciente y datos");
check("FAQ dice que no se atienden urgencias (123)", PREGUNTAS.some((q) => /123/.test(q.r)));
check("FAQ: cero datos clínicos por WhatsApp/correo", PREGUNTAS.some((q) => /WhatsApp/.test(q.r)));
check("el mensaje del concierge no trae datos de salud", !/salud|s[ií]ntoma|peso|diagn|medic|enfermedad|dolor/i.test(CONCIERGE_MENSAJE));
check("la puerta del concierge advierte no compartir datos de salud", /no compartas datos de salud/i.test(PUERTAS.find((p) => p.id === "hablar")!.texto));
check("el botón de concierge solo aparece con número configurado", /if \(!c\.externo\) return null/.test(readFileSync(join(raiz, "components", "sitio", "Concierge.tsx"), "utf8")));

section("8. Todo enlace interno lleva a una página que existe");
function existeRuta(href: string): boolean {
  const ruta = href.split(/[?#]/)[0];
  if (ruta === "/" || ruta === "") return true;
  if (ruta === "/entrar") return existsSync(join(raiz, "app", "entrar", "page.tsx"));
  if (ruta.startsWith("/m/")) return existsSync(join(raiz, "app", ...ruta.split("/").filter(Boolean), "page.tsx"));
  return existsSync(join(raiz, "app", "(sitio)", ...ruta.split("/").filter(Boolean), "page.tsx"));
}
const hrefs = new Set<string>([
  ...PUERTAS.map((p) => p.href),
  ...Object.values(CTA_RESERVA).map((c) => c.href),
  ...Array.from(textoPaginas.matchAll(/href[=:]\s*["'`{(]*["'`](\/[^"'`$]*)["'`]/g), (m) => m[1]),
  ...Array.from(readFileSync(join(raiz, "app", "sitemap.ts"), "utf8").matchAll(/"(\/[a-z-]+)"/g), (m) => m[1]),
]);
for (const h of hrefs) check(`existe ${h}`, existeRuta(h));

done();
