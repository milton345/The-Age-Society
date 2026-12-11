/**
 * ALARMAS DEL CHECK-IN — TAS-P02 §4. No se quitan red flags: el catálogo de la app y el
 * de la base son idénticos, y todo lo urgente le dice al paciente qué hacer YA.
 */
import { readdirSync, readFileSync } from "fs";
import { join } from "path";
import { CATALOGO_ALARMAS, evaluarCheckin, slaVencido } from "../lib/alarmas";
import { FASES_GLP1 } from "../lib/glp1_fases";
import { check, done, section } from "./_assert";

const dir = join(__dirname, "..", "..", "supabase", "migrations");
const sql = readdirSync(dir).map((f) => readFileSync(join(dir, f), "utf8")).join("\n");

section("1. Las 9 señales de P02 §4 están, con su nivel");
const esperado: Record<string, string> = {
  dolor_abdominal_espalda: "urgente", vomito_persistente: "urgente", hipocondrio_ictericia: "urgente",
  toracico_disnea_sincope: "urgente", atracones: "urgente", hipoglucemia: "prioritario",
  mareo_deshidratacion: "prioritario", perdida_fuerza: "prioritario", animo_bajo: "prioritario",
};
check("9 señales", CATALOGO_ALARMAS.length === 9);
for (const [c, n] of Object.entries(esperado)) check(`${c} = ${n}`, CATALOGO_ALARMAS.find((a) => a.codigo === c)?.nivel === n);
check("urgentes con SLA ≤4 h", CATALOGO_ALARMAS.filter((a) => a.nivel === "urgente").every((a) => a.slaHoras <= 4));
check("prioritarias con SLA ≤48 h", CATALOGO_ALARMAS.filter((a) => a.nivel === "prioritario").every((a) => a.slaHoras <= 48));

section("2. Catálogo de la app = catálogo de la base");
for (const a of CATALOGO_ALARMAS) check(`${a.codigo} en alarm_catalog`, sql.includes(`('${a.codigo}', '${a.nivel}', ${a.slaHoras})`));
const enSql = [...sql.matchAll(/\('([a-z_]+)', '(urgente|prioritario)', \d+\)/g)].map((m) => m[1]);
check("la base no tiene señales que la app no conozca", enSql.every((c) => CATALOGO_ALARMAS.some((a) => a.codigo === c)), enSql);

section("3. Qué ve el paciente");
for (const a of CATALOGO_ALARMAS.filter((x) => x.nivel === "urgente" && x.codigo !== "atracones")) {
  check(`${a.codigo}: "urgencias" y 123`, /urgencias/i.test(a.accionPaciente) && /123/.test(a.accionPaciente));
}
check("ánimo bajo menciona línea 106", /106/.test(CATALOGO_ALARMAS.find((a) => a.codigo === "animo_bajo")!.accionPaciente));
const e = evaluarCheckin(["vomito_persistente", "mareo_deshidratacion", "vomito_persistente", "inventado"]);
check("evaluarCheckin separa urgentes y prioritarias, sin duplicados", e.urgentes.length === 1 && e.prioritarias.length === 1);

section("4. SLA");
check("sin acuse y pasó el plazo → vencido", slaVencido("2027-02-01T10:00:00Z", 4, null, new Date("2027-02-01T15:00:00Z")));
check("acuse dentro del plazo → no vencido", !slaVencido("2027-02-01T10:00:00Z", 4, "2027-02-01T12:00:00Z"));
check("acuse tarde → vencido (se mide)", slaVencido("2027-02-01T10:00:00Z", 4, "2027-02-01T15:00:00Z"));

section("5. Fases GLP-1: sin dosis, sin promesas");
const txt = JSON.stringify(FASES_GLP1);
check("4 fases", Object.keys(FASES_GLP1).length === 4);
check("sin dosis en mg", !/\d+\s?mg/i.test(txt));
check("sin promesa de kilos ni plazos", !/(perder|perder[aá]s|bajar[aá]s?|bajas|lograr[aá]s?)[^.]{0,30}\d/i.test(txt) && !/\d+\s?(kg|kilos)/i.test(txt));
check("dice que la dosis la decide el médico", /dosis la decide solo tu médico/.test(txt));

done();
