/**
 * LOS DOS PDF DEL PLAN: nutrición (con lista de mercado) y entrenamiento.
 *
 * Salen SOLO de un plan firmado: quien llama pasa la firma (médico, ReTHUS, fecha) y el
 * `WeeklyPlan` estructurado que el médico aprobó al firmar. Este módulo es puro (sin
 * Supabase) para poder probarlo; lo usa `lib/plan_documentos.ts` en el servidor.
 *
 * Qué NO va en estos PDF, aunque el plan lo tenga: fase o fármaco GLP-1, dosis, exámenes,
 * diagnósticos ni notas internas del motor. Estos documentos viajan por WhatsApp (con
 * autorización) y los ve el entrenador. Cualquier línea que toque esos temas se cambia por
 * una remisión a la app (ver `RE_TEMA_CLINICO`).
 */
import { createHash } from "crypto";
import { construirPdf, type Bloque } from "./pdf/simple";
import { deriveShoppingList, type WeeklyPlan } from "./motor/plans/types";
import { RE_TEMA_CLINICO } from "./whatsapp_seguimiento";

export const VERSION_GENERADOR_PDF = "planes-pdf-v1";

export type FirmaPlan = {
  medico: string;
  rethus: string;
  /** ISO. Se imprime como fecha (AAAA-MM-DD), sin hora, en zona Bogotá. */
  firmadoEn: string;
};

export type EntradaPdf = {
  plan: WeeklyPlan;
  /** Solo el primer nombre: el PDF circula por WhatsApp. */
  nombre: string;
  firma: FirmaPlan;
};

export type PdfPlan = {
  tipo: "nutricion" | "ejercicio";
  bytes: Uint8Array;
  sha256: string;
  lineas: string[];
  paginas: number;
  version: string;
};

const REMISION = "Este punto lo revisas en la app con tu médico.";

/** Cambia por una remisión a la app cualquier texto que toque un tema clínico. */
export function limpiar(texto: string | undefined | null): string {
  const t = (texto ?? "").trim();
  if (!t) return "";
  return RE_TEMA_CLINICO.test(t) ? REMISION : t;
}

export function primerNombre(nombreCompleto: string | null | undefined): string {
  const n = (nombreCompleto ?? "").trim().split(/\s+/)[0] ?? "";
  return n || "Miembro";
}

function fechaFirma(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  // Bogotá es UTC−5 todo el año (sin horario de verano).
  return new Date(d.getTime() - 5 * 3600_000).toISOString().slice(0, 10);
}

function pie(f: FirmaPlan): string {
  return (
    `Plan firmado por ${f.medico} · ReTHUS ${f.rethus} · ${fechaFirma(f.firmadoEn)}. ` +
    "Tus exámenes, fórmulas e historia clínica están solo en la app. Ante una urgencia, llama al 123."
  );
}

/** Miles con punto, sin depender del ICU del servidor (el hash debe ser igual en todo lado). */
const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const PLURAL: Record<string, string> = { unidad: "unidades", taza: "tazas", cda: "cdas" };
function cantidad(q: number, unidad: string): string {
  const n = Number.isInteger(q) ? String(q) : q.toFixed(1).replace(".", ",");
  return `${n} ${q === 1 ? unidad : PLURAL[unidad] ?? unidad}`;
}

function hash(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

const SLOT: Record<string, string> = { desayuno: "Desayuno", almuerzo: "Almuerzo", cena: "Cena", snack: "Snack" };
const CATEGORIA: Record<string, string> = {
  proteinas: "Proteínas", carbohidratos: "Carbohidratos", frutas_verduras: "Frutas y verduras",
  lacteos: "Lácteos", grasas: "Grasas", despensa: "Despensa", otros: "Otros",
};

export function pdfNutricion(e: EntradaPdf): PdfPlan {
  const { plan } = e;
  const b: Bloque[] = [];
  b.push({ t: "titulo", texto: `Tu nutrición · semana ${plan.week}` });
  b.push({ t: "parrafo", texto: `Hola, ${e.nombre}. Este es tu plan de comidas de la semana. Cada comida tiene opciones equivalentes: elige la que te funcione ese día.`, gris: true });
  b.push({ t: "dato", etiqueta: "ENERGÍA DIARIA", valor: `${fmt(plan.targets.kcal)} kcal` });
  b.push({ t: "dato", etiqueta: "PROTEÍNA DIARIA", valor: `${fmt(plan.targets.protein_g)} g` });
  for (const h of plan.habits ?? []) {
    const l = limpiar(h);
    if (l) b.push({ t: "dato", etiqueta: "HÁBITO DE LA SEMANA", valor: l });
  }
  const nota = limpiar(plan.adjustments_note);
  if (nota) b.push({ t: "parrafo", texto: nota, gris: true });

  for (const slot of plan.meals) {
    b.push({ t: "subtitulo", texto: `${SLOT[slot.slot] ?? slot.slot}${slot.time_hint ? ` · ${slot.time_hint}` : ""}` });
    slot.options.forEach((o, i) => {
      const letra = String.fromCharCode(65 + i);
      if (i > 0) b.push({ t: "espacio", alto: 4 });
      b.push({ t: "parrafo", texto: `Opción ${letra}: ${limpiar(o.name)}` });
      b.push({ t: "parrafo", texto: `${fmt(o.kcal)} kcal · ${fmt(o.protein_g)} g proteína · ${o.prep_minutes} min`, gris: true, tam: 8.5 });
      const ing = o.ingredients.map((x) => `${limpiar(x.name)} ${cantidad(x.quantity, x.unit)}`).join(", ");
      if (ing) b.push({ t: "vineta", texto: `Ingredientes: ${ing}` });
      for (const paso of o.steps ?? []) {
        const l = limpiar(paso);
        if (l) b.push({ t: "vineta", texto: l });
      }
    });
  }

  const lista = deriveShoppingList(plan);
  b.push({ t: "salto" });
  b.push({ t: "titulo", texto: "Lista de mercado" });
  b.push({ t: "parrafo", texto: lista.disclaimer, gris: true });
  let cat = "";
  for (const it of lista.items) {
    if (it.category !== cat) {
      cat = it.category;
      b.push({ t: "subtitulo", texto: CATEGORIA[cat] ?? cat });
    }
    b.push({ t: "vineta", texto: `${it.name}: ${it.display}${it.note ? ` (${it.note})` : ""}` });
  }
  if (lista.pantry.length > 0) {
    b.push({ t: "subtitulo", texto: "Revisa tu despensa" });
    for (const it of lista.pantry) b.push({ t: "vineta", texto: `${it.name}: ${it.display}` });
  }

  const r = construirPdf({
    titulo: `The Age Society · Nutrición semana ${plan.week}`,
    encabezado: `PLAN DE NUTRICIÓN · SEMANA ${plan.week} · ${e.nombre.toUpperCase()}`,
    pie: pie(e.firma),
    bloques: b,
  });
  return { tipo: "nutricion", ...r, sha256: hash(r.bytes), version: VERSION_GENERADOR_PDF };
}

export function pdfEjercicio(e: EntradaPdf): PdfPlan {
  const { plan } = e;
  const b: Bloque[] = [];
  b.push({ t: "titulo", texto: `Tu entrenamiento · semana ${plan.week}` });
  b.push({ t: "parrafo", texto: `Hola, ${e.nombre}. Estos son tus días de entrenamiento. Si algo duele de forma aguda, para y escríbelo en el grupo.`, gris: true });
  b.push({ t: "dato", etiqueta: "DÍAS DE FUERZA", valor: String(plan.training.length) });
  if (plan.targets.steps) b.push({ t: "dato", etiqueta: "PASOS DIARIOS", valor: fmt(plan.targets.steps) });
  if (plan.training.length === 0) {
    b.push({ t: "parrafo", texto: "Esta semana tu entrenamiento lo define tu médico con tu entrenador en el grupo." });
  }
  for (const d of plan.training) {
    b.push({ t: "subtitulo", texto: `${d.day} · ${limpiar(d.focus)} · ${d.duration_minutes} min` });
    for (const bl of d.blocks) {
      b.push({ t: "vineta", texto: `${limpiar(bl.name)}${bl.sets ? ` · ${bl.sets}` : ""}` });
      const n = limpiar(bl.notes);
      if (n) b.push({ t: "parrafo", texto: n, gris: true, tam: 8.5 });
    }
  }
  b.push({ t: "separador" });
  b.push({ t: "parrafo", texto: "Calienta 5 a 8 minutos antes de cada sesión. Registra en el grupo el peso o las repeticiones de tu serie más dura: así tu entrenador ajusta la próxima semana.", gris: true });

  const r = construirPdf({
    titulo: `The Age Society · Entrenamiento semana ${plan.week}`,
    encabezado: `PLAN DE ENTRENAMIENTO · SEMANA ${plan.week} · ${e.nombre.toUpperCase()}`,
    pie: pie(e.firma),
    bloques: b,
  });
  return { tipo: "ejercicio", ...r, sha256: hash(r.bytes), version: VERSION_GENERADOR_PDF };
}

/** Valida que un jsonb guardado tenga forma de WeeklyPlan antes de imprimirlo. */
export function esWeeklyPlan(x: unknown): x is WeeklyPlan {
  if (!x || typeof x !== "object") return false;
  const p = x as Partial<WeeklyPlan>;
  return (
    typeof p.week === "number" &&
    !!p.targets && typeof p.targets.kcal === "number" && typeof p.targets.protein_g === "number" &&
    Array.isArray(p.meals) && Array.isArray(p.training)
  );
}
