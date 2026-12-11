/**
 * PROTOCOLOS ESTRUCTURADOS + PhenoAge desde resultados + checklist GLP-1.
 */
import { readFileSync } from "fs";
import { join } from "path";
import { P01 } from "../lib/protocolos/p01";
import { P02 } from "../lib/protocolos/p02";
import { analitosDeOrden, ANALITO, PANEL_A, PANEL_C, PHENO_CODIGOS } from "../lib/protocolos/p03";
import { bloqueosFormulaGlp1, checklistVacio, CONTRAINDICACIONES, LINEA_BASE } from "../lib/protocolos/p04";
import { camposFaltantes } from "../lib/protocolos";
import { edadEnFecha, phenoDesdeResultados } from "../lib/edad_biologica";
import { computePhenoAge } from "../lib/motor/engine/biological_age";
import { check, done, section } from "./_assert";

const md = (f: string) => readFileSync(join(__dirname, "..", "..", "docs", "protocolos", f), "utf8");

section("1. P01: los 12 bloques del documento, en orden");
const p01md = md("TAS-P01_consulta_valoracion_inicial.md");
check("12 bloques 4.1–4.12", P01.bloques.map((b) => b.id).join(",") === "4.1,4.2,4.3,4.4,4.5,4.6,4.7,4.8,4.9,4.10,4.11,4.12");
for (const b of P01.bloques) check(`bloque ${b.id} "${b.titulo}" existe en el .md`, p01md.includes(`| ${b.id} ${b.titulo}`));
check("4.8 es solo presencial", P01.bloques.find((b) => b.id === "4.8")?.soloPresencial === true);
check("CMT/MEN2 está en antecedentes", P01.bloques.find((b) => b.id === "4.3")!.contenidoMinimo.includes("MEN2"));
const faltan = camposFaltantes(P01, {}, "telemedicina");
check("nota vacía: faltan campos", faltan.length > 5);
check("telemedicina exige constancia del límite del examen", faltan.some((f) => /límite/.test(f)));
check("telemedicina NO exige InBody (4.8)", !faltan.some((f) => f.startsWith("4.8")));

section("2. P02: estructura §5");
check("7 bloques 5.1–5.7", P02.bloques.map((b) => b.id).join(",") === "5.1,5.2,5.3,5.4,5.5,5.6,5.7");
check("decisión: continuar/ajustar/suspender", P02.bloques.find((b) => b.id === "5.5")!.campos[0].opciones?.join() === "continuar,ajustar,suspender");

section("3. P03: paneles");
check("Panel A contiene los 9 de PhenoAge", PHENO_CODIGOS.every((c) => PANEL_A.analitos.includes(c)));
check("PhenoAge usa exactamente 9 biomarcadores", PHENO_CODIGOS.length === 9);
check("PCR se captura en mg/L (conversión interna del motor)", ANALITO.get("pcr_us")!.unidad === "mg/L" && ANALITO.get("pcr_us")!.pheno!.factor === 1);
check("Panel C sin definir", PANEL_C.definido === false);
let lanzo = false;
try { analitosDeOrden(["C"]); } catch { lanzo = true; }
check("no se puede ordenar el Panel C", lanzo);
check("A+B sin duplicados", new Set(analitosDeOrden(["A", "B"])).size === analitosDeOrden(["A", "B"]).length);

section("4. PhenoAge desde resultados");
const base = [
  { codigo: "albumina", valor: 4.5, unidad: "g/dL" },
  { codigo: "fosfatasa_alcalina", valor: 70, unidad: "U/L" },
  { codigo: "creatinina", valor: 0.9, unidad: "mg/dL" },
  { codigo: "pcr_us", valor: 1.0, unidad: "mg/L" },
  { codigo: "glucosa", valor: 90, unidad: "mg/dL" },
  { codigo: "leucocitos", valor: 6, unidad: "×10³/µL" },
  { codigo: "linfocitos_pct", valor: 30, unidad: "%" },
  { codigo: "vcm", valor: 90, unidad: "fL" },
  { codigo: "ade", valor: 13, unidad: "%" },
];
const r = phenoDesdeResultados(45, base);
check("panel completo → calcula", r.estado === "calculado");
if (r.estado === "calculado") {
  check("convierte unidades igual que el motor (albúmina ×10, creatinina ×88,42, glucosa ÷18)",
    r.entrada.albumin_gL === 45 && Math.abs(r.entrada.creatinine_umolL - 79.578) < 0.01 && Math.abs(r.entrada.glucose_mmolL - 5) < 1e-9);
  check("mismo número que computePhenoAge", r.resultado.phenoAge === computePhenoAge(r.entrada));
}
const inc = phenoDesdeResultados(45, base.slice(1));
check("falta uno → NO calcula (no se imputa)", inc.estado === "incompleto" && inc.faltan.length === 1);
check("unidad distinta → no calcula", phenoDesdeResultados(45, base.map((x) => (x.codigo === "glucosa" ? { ...x, unidad: "mmol/L" } : x))).estado === "implausible");
check("valor imposible → no calcula", phenoDesdeResultados(45, base.map((x) => (x.codigo === "albumina" ? { ...x, valor: 45 } : x))).estado === "implausible");
check("sin edad → no calcula", phenoDesdeResultados(null, base).estado === "sin_edad");
check("edadEnFecha", edadEnFecha("1980-06-15", "2027-03-01T00:00:00Z") === 46 && edadEnFecha("1980-02-15", "2027-03-01T00:00:00Z") === 47);

section("5. P04: la fórmula de GLP-1 se bloquea");
const c = checklistVacio();
check("checklist vacío bloquea", bloqueosFormulaGlp1(c).length > 0);
c.indicacion = ["imc30"];
for (const x of CONTRAINDICACIONES) c.contraindicaciones[x.id] = "descartada";
for (const l of LINEA_BASE) c.lineaBase[l.id] = true;
check("todo descartado + línea base → sin bloqueos", bloqueosFormulaGlp1(c).length === 0, bloqueosFormulaGlp1(c));
c.contraindicaciones.cmt_men2 = "sin_evaluar";
check("una contraindicación sin evaluar bloquea (lo desconocido bloquea)", bloqueosFormulaGlp1(c).some((x) => /sin descartar/.test(x)));
c.contraindicaciones.cmt_men2 = "presente";
check("contraindicación presente bloquea", bloqueosFormulaGlp1(c).some((x) => /presente/.test(x)));
c.contraindicaciones.cmt_men2 = "descartada";
c.precauciones.tca = { presente: true, nota: "" };
check("precaución sin nota bloquea", bloqueosFormulaGlp1(c).some((x) => /sin nota/.test(x)));
c.precauciones.tca = { presente: true, nota: "SCOFF 2, valorado por psicología, seguimiento estrecho" };
c.lineaBase.composicion = false;
check("línea base incompleta sin motivo bloquea", bloqueosFormulaGlp1(c).some((x) => /Línea base/.test(x)));
c.motivoSinLineaBase = "Telemedicina: InBody diferido a primera visita presencial";
check("línea base incompleta CON motivo registrado → permitido (P04 §3.2)", bloqueosFormulaGlp1(c).length === 0);

done();
