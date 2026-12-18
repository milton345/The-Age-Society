/**
 * LOS DOS PDF DEL PLAN — que sean PDF válidos, iguales para la misma entrada, y que no
 * lleven nada clínico aunque el plan lo traiga (viajan por WhatsApp y los ve el entrenador).
 */
import { generateDraftPlan } from "../lib/motor/plans/generator";
import type { WeeklyPlan } from "../lib/motor/plans/types";
import type { Answers } from "../lib/motor/questionnaires/types";
import { esWeeklyPlan, limpiar, pdfEjercicio, pdfNutricion, primerNombre } from "../lib/planes_pdf";
import { aWinAnsi, construirPdf, partir } from "../lib/pdf/simple";
import { RE_TEMA_CLINICO } from "../lib/whatsapp_seguimiento";
import { check, done, section } from "./_assert";

const BASE: Answers = {
  age: "40", sex: "male", height_cm: "175", weight_kg: "88", city: "Medellín",
  goal: "fat_loss", meals_per_day: "3", breakfast: "yes", fasting: "no", meals_out: "0-2",
  fav_foods: "arepa", disliked_foods: "ninguno", cravings: "salty", variety_pref: "variety",
  proteins_pref: ["chicken", "eggs"], carbs_pref: ["rice"], fats_pref: ["avocado"],
  allergies: ["none"], restrictions: ["none"],
  budget: "high", cook_time: "mid", cook_skill: "medium",
  tools: ["stove", "oven", "airfryer", "microwave", "blender"],
  binge: "never", experience: "some", injuries: "ninguna", current_pain: "no",
  place: "gym", equipment: ["full_gym"], days_per_week: "3", session_time: "45",
  training_goal: "fat", enjoy: ["weights"], avoid_exercises: "ninguno", free_weights: "comfortable",
  sleep_hours: "7", conditions: ["none"], symptoms: ["none"],
  weight_attempts: "none", glp1_history: "never", pregnant: "no", chest_pain: "no",
};

const draft = generateDraftPlan(BASE, 2, []);
const plan = draft.plan as WeeklyPlan;
const firma = { medico: "Dra. Sintética Uno", rethus: "RETHUS-SINT-001", firmadoEn: "2026-12-19T15:00:00Z" };
const latin1 = (b: Uint8Array) => Array.from(b, (x) => String.fromCharCode(x)).join("");

/** Texto visible: las cadenas de los operadores Tj, decodificadas y unidas con espacio. */
function textoPdf(b: Uint8Array): string {
  const s = latin1(b);
  const out: string[] = [];
  for (const m of s.matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)) {
    out.push(m[1].replace(/\\([0-7]{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8))).replace(/\\(.)/g, "$1"));
  }
  return out.join(" ");
}

/** Comprueba cabecera, cierre, tabla xref y número de páginas. */
function pdfValido(bytes: Uint8Array, paginas: number): string[] {
  const s = latin1(bytes);
  const fallas: string[] = [];
  if (!s.startsWith("%PDF-1.4\n")) fallas.push("cabecera");
  if (!s.endsWith("%%EOF\n")) fallas.push("cierre");
  const sx = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(s)?.[1]);
  if (s.slice(sx, sx + 4) !== "xref") fallas.push("startxref no apunta a xref");
  const m = /xref\n0 (\d+)\n/.exec(s.slice(sx));
  const n = Number(m?.[1]);
  const filas = s.slice(sx).split("\n").slice(3, 3 + n - 1);
  filas.forEach((f, i) => {
    const off = Number(f.slice(0, 10));
    if (!s.startsWith(`${i + 1} 0 obj`, off)) fallas.push(`offset del objeto ${i + 1}`);
  });
  if (!s.includes(`/Count ${paginas} `) && !s.includes(`/Count ${paginas}>`)) fallas.push("número de páginas");
  for (let i = 0; i < bytes.length; i++) if (bytes[i] > 126 || (bytes[i] < 32 && bytes[i] !== 10)) { fallas.push("byte no ASCII"); break; }
  return fallas;
}

section("1. El motor da un plan estructurado para imprimir");
check("plan generado y sin bloqueo", !draft.blocked && !!draft.plan);
check("esWeeklyPlan reconoce el plan", esWeeklyPlan(plan));
check("esWeeklyPlan rechaza basura", !esWeeklyPlan(null) && !esWeeklyPlan({ week: 1 }) && !esWeeklyPlan("plan"));

section("2. PDF de nutrición");
const nut = pdfNutricion({ plan, nombre: "Ana", firma });
check("PDF válido (cabecera, xref, páginas, ASCII)", pdfValido(nut.bytes, nut.paginas).length === 0, pdfValido(nut.bytes, nut.paginas));
check("hash sha256 de 64 hex", /^[0-9a-f]{64}$/.test(nut.sha256));
check("incluye la meta de proteína", nut.lineas.some((l) => l.includes(`${plan.targets.protein_g}`) && /g$/.test(l.trim())));
check("incluye cada comida del día", plan.meals.every((m) => nut.lineas.some((l) => l.toLowerCase().includes(m.slot))));
check("incluye la lista de mercado", nut.lineas.includes("Lista de mercado"));
const visible = textoPdf(nut.bytes);
check("pie con la firma y el ReTHUS", visible.includes("ReTHUS RETHUS-SINT-001"));
check("pie con la fecha de firma en hora de Bogotá", visible.includes("2026-12-19"));
check("el pie dice que lo clínico está solo en la app", /solo en la app/.test(visible.replace(/\s+/g, " ")), visible.slice(-300));
check("el texto visible no toca temas clínicos", !RE_TEMA_CLINICO.test(visible.replace(/Tus exámenes, fórmulas e historia clínica están solo en la app\./g, "")));
check("tiene más de una página (comidas + mercado)", nut.paginas >= 2, nut.paginas);

section("3. PDF de entrenamiento");
const ej = pdfEjercicio({ plan, nombre: "Ana", firma });
check("PDF válido", pdfValido(ej.bytes, ej.paginas).length === 0, pdfValido(ej.bytes, ej.paginas));
check("un subtítulo por día de entrenamiento", plan.training.every((d) => ej.lineas.some((l) => l.startsWith(d.day))));
check("no trae la lista de mercado", !ej.lineas.includes("Lista de mercado"));
check("entrenamiento omitido: lo dice en vez de quedar vacío", pdfEjercicio({ plan: { ...plan, training: [] }, nombre: "Ana", firma }).lineas.some((l) => /define tu médico/.test(l)));

section("4. Misma entrada, mismos bytes (el hash identifica el documento)");
check("nutrición determinista", pdfNutricion({ plan, nombre: "Ana", firma }).sha256 === nut.sha256);
check("entrenamiento determinista", pdfEjercicio({ plan, nombre: "Ana", firma }).sha256 === ej.sha256);
check("otro paciente, otro hash", pdfNutricion({ plan, nombre: "Luis", firma }).sha256 !== nut.sha256);

section("5. Nada clínico en los PDF, aunque el plan lo traiga");
const contaminado: WeeklyPlan = {
  ...plan,
  habits: ["Aplica la semaglutida 0,5 mg los lunes", ...(plan.habits ?? [])],
  adjustments_note: "Tus exámenes salieron bien: bajamos 100 kcal.",
  training: plan.training.map((d, i) => (i === 0 ? { ...d, blocks: [{ name: "Sentadilla", sets: "3x8", notes: "Con la testosterona baja, ve suave" }, ...d.blocks] } : d)),
};
for (const pdf of [pdfNutricion({ plan: contaminado, nombre: "Ana", firma }), pdfEjercicio({ plan: contaminado, nombre: "Ana", firma })]) {
  const malas = pdf.lineas.filter((l) => RE_TEMA_CLINICO.test(l));
  check(`${pdf.tipo}: ninguna línea toca medicamentos, dosis, exámenes o diagnósticos`, malas.length === 0, malas);
}
check("limpiar() remite a la app lo clínico", /app con tu médico/.test(limpiar("Sube a 5 mg")));
check("limpiar() deja pasar lo normal", limpiar("Proteína en cada comida") === "Proteína en cada comida");
check("solo el primer nombre viaja", primerNombre("Ana María Pérez Gómez") === "Ana" && primerNombre(null) === "Miembro");

section("6. El escritor de PDF");
check("tildes y ñ en WinAnsi", aWinAnsi("áéíóúñ¿¡").join(",") === [0xe1, 0xe9, 0xed, 0xf3, 0xfa, 0xf1, 0xbf, 0xa1].join(","));
check("emoji fuera, flecha aproximada", aWinAnsi("ok 💪 →").map((b) => String.fromCharCode(b)).join("") === "ok  ->");
check("partir respeta el ancho", partir("palabra ".repeat(80), 10, 200).every((l) => l.length > 0 && l.length < 60));
const paren = construirPdf({ titulo: "t", encabezado: "e", pie: "p", bloques: [{ t: "parrafo", texto: "Fuerza (2 series) y \\ barra" }] });
check("paréntesis y barra escapados", latin1(paren.bytes).includes("(Fuerza \\(2 series\\) y \\\\ barra)"));
check("muchos bloques: varias páginas", construirPdf({ titulo: "t", encabezado: "e", pie: "p", bloques: Array.from({ length: 200 }, (_, i) => ({ t: "vineta" as const, texto: `Línea ${i}` })) }).paginas > 2);

done();
