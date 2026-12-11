/**
 * TRAZA DE ACCESO — toda pantalla del médico que lee una historia la registra en
 * access_logs (vía lib/md.ts → abrirHistoria → rpc log_access). Si alguien agrega una
 * pantalla de historia sin traza, este test falla.
 */
import { readdirSync, readFileSync, statSync } from "fs";
import { join, relative } from "path";
import { check, done, section } from "./_assert";

const raiz = join(__dirname, "..", "..");
function paginas(dir: string): string[] {
  return readdirSync(dir).flatMap((e) => {
    const p = join(dir, e);
    return statSync(p).isDirectory() ? paginas(p) : e === "page.tsx" ? [p] : [];
  });
}

section("1. Páginas de historia registran el acceso");
const fichas = paginas(join(raiz, "app", "md", "pacientes")).filter((p) => p.includes("[id]"));
check("hay páginas de historia", fichas.length >= 4, fichas.length);
for (const f of fichas) check(`${relative(raiz, f)} llama abrirHistoria`, readFileSync(f, "utf8").includes("abrirHistoria("));

section("2. abrirHistoria registra antes de mostrar y falla cerrado");
const md = readFileSync(join(raiz, "lib", "md.ts"), "utf8");
check("llama rpc log_access", md.includes('rpc("log_access"'));
check("si no puede registrar, no muestra (throw)", /if \(error\) throw/.test(md));

done();
