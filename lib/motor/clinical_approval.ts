/**
 * APROBACIÓN CLÍNICA — PUNTO ÚNICO DE VERDAD.
 *
 * ANTES: la marca `clinicalApproval: "pending_medical_review"` estaba repetida en 8
 * archivos (módulos de intake, plantillas, cuestionarios legados…) y **no hacía nada
 * en tiempo de ejecución**. Era un comentario con forma de código: nada impedía publicar
 * un plan generado por el motor sin que un médico hubiera firmado nada.
 *
 * AHORA: este archivo es el único lugar donde se declara qué firmó el médico y cuándo.
 * Y esa declaración TIENE CONSECUENCIAS: `publishPlan` (app/admin/actions.ts) se niega a
 * publicar un plan si falta una firma, salvo que el admin marque explícitamente que
 * publica bajo su propia responsabilidad — y esa excepción queda registrada en la traza.
 *
 * CÓMO SE ACTIVA CUANDO EL MÉDICO FIRME (el día que llegue el paquete firmado):
 *   1. Poner `approved: true` en cada artefacto que él haya firmado.
 *   2. Escribir su nombre, su registro médico y la fecha REAL de la firma.
 *   3. Anotar la versión del documento que firmó (para que la traza sea auditable:
 *      si mañana cambiamos un umbral, la firma anterior ya no cubre la versión nueva).
 *   4. Correr `npm run test` y commitear.
 *
 * REGLA QUE NO SE NEGOCIA: si se modifica un umbral clínico, una plantilla o una
 * pregunta del intake DESPUÉS de la firma, hay que subir la `version` del artefacto y
 * volver a poner `approved: false`. Una firma cubre lo que el médico leyó, no lo que
 * escribamos después. Esta es la trampa más fácil de caer y la más cara.
 */

export type ClinicalArtifact =
  | "intake_modules"        // lib/questionnaires/modules.ts — las preguntas que le hacemos al usuario
  | "red_flag_tiers"        // lib/plans/red_flags.ts — qué bloquea y qué solo advierte
  | "plan_templates"        // lib/plans/templates.ts + library.ts — las plantillas de nutrición/entrenamiento
  | "nutrition_engine"      // lib/engine/nutrition.ts — calorías, macros y pisos de seguridad
  | "escalation_protocol"   // 03_LEGAL_CLINICAL/protocolo_escalamiento_red_flags.md — qué se hace ante una bandera
  | "protein_basis"         // lib/engine/nutrition.ts — SOBRE QUÉ PESO se calcula la proteína (ver auditoria_proteina.md)
  | "waist_thresholds"      // lib/engine/waist.ts — cintura. 🔴 SOLO PREMIUM (decisión de Milton)
  | "weight_trend"          // lib/engine/weight_trend.ts — la báscula miente; la semana ruidosa no ajusta
  | "glp1_track"            // lib/engine/glp1.ts — acompañamiento de quien ya toma GLP-1
  | "findrisc_score";       // lib/engine/findrisc.ts — tamizaje de riesgo de diabetes (NO computa sin firma)

export type ApprovalRecord = {
  approved: boolean;
  /** Nombre y registro médico de quien firma. Sin esto, la "firma" no es auditable. */
  approvedBy: string | null;
  /** Fecha REAL de la firma (ISO). No la fecha en que se editó este archivo. */
  approvedAt: string | null;
  /** Versión del artefacto que el médico leyó y firmó. */
  version: string;
  /** Qué corrigió o condicionó el médico al firmar. */
  notes: string | null;
};

export const CLINICAL_APPROVAL: Record<ClinicalArtifact, ApprovalRecord> = {
  intake_modules: {
    approved: false,
    approvedBy: null,
    approvedAt: null,
    // v2 (14-jul): intake v2 — GLP-1 y cirugía bariátrica pasan al módulo clínico (los ve
    // TODO el mundo, no solo Premium), cribado SCOFF con corte ≥2, hipoglucemia,
    // medicación estructurada de alto riesgo, y techo de déficit del 10% por hipoglucemia
    // aislada. Ninguna firma previa cubre esto: el artefacto cambió después de leerse.
    // v3 (01-sep): 4 preguntas FINDRISC en el módulo clínico (actividad ≥30 min/día,
    // fruta/verdura diaria, glucosa alta detectada alguna vez, familiar con diabetes por
    // grados). NINGUNA genera bandera: alimentan el score gated `findrisc_score`, que no
    // computa sin su propia firma. Se añaden ANTES de la firma a propósito — cambiar el
    // intake después la invalidaría.
    version: "2026-09-v3",
    notes: null,
  },
  red_flag_tiers: {
    approved: false,
    approvedBy: null,
    approvedAt: null,
    // v2 (14-jul): intake v2 — GLP-1 y cirugía bariátrica pasan al módulo clínico (los ve
    // TODO el mundo, no solo Premium), cribado SCOFF con corte ≥2, hipoglucemia,
    // medicación estructurada de alto riesgo, y techo de déficit del 10% por hipoglucemia
    // aislada. Ninguna firma previa cubre esto: el artefacto cambió después de leerse.
    version: "2026-07-v2",
    notes: null,
  },
  plan_templates: {
    approved: false,
    approvedBy: null,
    approvedAt: null,
    version: "2026-07-v1",
    notes: null,
  },
  nutrition_engine: {
    approved: false,
    approvedBy: null,
    approvedAt: null,
    // v2 (14-jul): intake v2 — GLP-1 y cirugía bariátrica pasan al módulo clínico (los ve
    // TODO el mundo, no solo Premium), cribado SCOFF con corte ≥2, hipoglucemia,
    // medicación estructurada de alto riesgo, y techo de déficit del 10% por hipoglucemia
    // aislada. Ninguna firma previa cubre esto: el artefacto cambió después de leerse.
    version: "2026-07-v2",
    notes: null,
  },
  escalation_protocol: {
    approved: false,
    approvedBy: null,
    approvedAt: null,
    // v2 (14-jul): guiones nuevos para cribado SCOFF positivo y para la contradicción en la
    // declaración de GLP-1. Un cribado que detecta y no sabe qué decir es peor que no cribar.
    version: "2026-07-v2",
    notes: null,
  },
  /**
   * 🔴 SE SEPARA DEL MOTOR NUTRICIONAL A PROPÓSITO.
   *
   * Hoy la proteína se calcula sobre el PESO ACTUAL (2,0 g/kg en pérdida de grasa). En un
   * producto de obesidad eso le pide 240 g de proteína a una persona de 120 kg — más de un
   * kilo de pechuga al día. La proteína escala con la masa magra, no con la grasa.
   *
   * No es una decisión de ingeniería y no la tomamos nosotros. Tiene su propia firma para
   * que el médico no pueda aprobarla "de paso" dentro del motor nutricional.
   * Ver 03_LEGAL_CLINICAL/auditoria_proteina.md.
   */
  protein_basis: {
    approved: false,
    approvedBy: null,
    approvedAt: null,
    version: "2026-07-v1",
    notes: null,
  },
  /**
   * 🔴 UMBRALES DE CIRCUNFERENCIA DE CINTURA — PURE Colombia (2023).
   *
   * ⚠️ Este docblock describía los umbrales de la GPC 52 (Aschner: ♂90/94, ♀80/90) como
   * "los que usamos" — pero esa decisión fue REVERTIDA el 11-jul-2026 y el código nunca
   * los implementó. Un médico que leyera aquí antes de firmar habría leído números que el
   * artefacto no contiene. Corregido: esto describe ahora lo que `lib/engine/waist.ts`
   * hace de verdad.
   *
   * Lo implementado (waist.ts):
   *   · RIESGO ELEVADO (dispara revisión humana): ♂ ≥89 cm · ♀ ≥86 cm — puntos de corte
   *     de la cohorte PURE Colombia (6.580 colombianos, 12 años, desenlaces duros;
   *     HR 1,76 ♂ / 1,41 ♀). doi:10.3389/fcvm.2023.1204885
   *   · ATENCIÓN (educativo, no médico): ♂ ≥85 cm · ♀ ≥80 cm.
   *   · Sexo no declarado → umbral femenino (el más estricto). Dato implausible → se descarta.
   *
   * Alternativas descartadas con argumento escrito (ver el docblock de waist.ts):
   * NCEP ATP III (♂102/♀88, sub-detecta en latinos), IDF LatAm (♂90/♀80, prestados de
   * población asiática) y GPC 52/Aschner (transversal vs. cohorte prospectiva con eventos).
   *
   * 🔴 DECISIÓN VIVA QUE LE TOCA AL MÉDICO (no está tomada): el umbral femenino admite
   * discusión — 86 cm (PURE, implementado) vs 80 cm (IDF, más sensible para cribado).
   * Casillas para marcar en `03_LEGAL_CLINICAL/umbrales_cintura_decision.md`. Firmar este
   * artefacto implica también ratificar que nos apartamos de la guía nacional con
   * evidencia superior — la carga de la prueba queda nuestra (ver gpc52_minsalud_conciliacion.md).
   *
   * Se separa a propósito: el médico debe ratificar los umbrales **y** la fuente.
   */
  waist_thresholds: {
    approved: false,
    approvedBy: null,
    approvedAt: null,
    version: "2026-07-v1",
    // 🔴 SOLO PREMIUM. Decisión de producto de Milton (11-jul-2026): la circunferencia de
    // cintura no se pide en el Plan Básico. El código existe y está probado, pero el Básico
    // no lo usa. Consecuencia asumida: el Básico pierde la señal de progreso que NO retiene
    // agua — mitigado con lib/engine/weight_trend.ts, que ataca el problema en la raíz.
    notes: "SOLO PREMIUM — no se recoge en el Plan Básico.",
  },
  /**
   * 🔴 TENDENCIA DE PESO. El motor decidía recortar calorías comparando DOS PUNTOS DE
   * BÁSCULA. Un punto de báscula no es peso: es peso más agua. Y el ruido de agua es
   * 3–4 veces más grande que la señal de grasa.
   *
   * Regla nueva, y es la que protege a la persona: **la semana en que la báscula salta
   * ≥1 kg, NO se ajustan calorías.** No pretendemos ver a través del ruido — paramos.
   * Es el caso de la fase lútea: antes, el motor castigaba a una mujer por su fisiología.
   */
  weight_trend: {
    approved: false,
    approvedBy: null,
    approvedAt: null,
    version: "2026-07-v1",
    notes: null,
  },
  /**
   * 🔴 TRACK GLP-1. El motor NO prescribe, no dosifica y no opina sobre el fármaco.
   * Hace la nutrición y el entrenamiento de quien YA lo está tomando.
   *
   * La regla clínica central: **a un usuario con GLP-1 activo NO se le apila un déficit
   * calórico encima.** El fármaco ya lo crea. Sumar el nuestro no pierde más grasa:
   * pierde más músculo.
   */
  glp1_track: {
    approved: false,
    approvedBy: null,
    approvedAt: null,
    version: "2026-07-v1",
    notes: null,
  },
  /**
   * 🔴 FINDRISC — tamizaje de riesgo de diabetes tipo 2 (Lindström 2003), validado en
   * Barranquilla (DEMOJUAN): corte ≥12 recomienda confirmación glucémica (S 74%/E 60%),
   * ≥16 sospecha diabetes oculta. El motor existe y está probado (lib/engine/findrisc.ts,
   * scripts/test_findrisc.ts) pero NO está cableado a ningún flujo: mientras este artefacto
   * esté sin firmar, ninguna persona ve un puntaje.
   *
   * LO QUE EL MÉDICO DECIDE AL FIRMAR:
   *  1. Ratificar la tabla original (los cortes de cintura del score son los del
   *     instrumento — ♂94–102/♀80–88 — y NO se mezclan con los PURE 89/86 de waist.ts;
   *     cada score usa los suyos, documentado en el docblock del motor).
   *  2. Ratificar o ajustar los cortes de acción 12 y 16 (otros análisis colombianos
   *     hallaron 13, 14 o 16 según el desenlace).
   *  3. 🔴 La decisión de producto que esto reabre: la cintura hoy no se pregunta en
   *     NINGÚN plan ("SOLO PREMIUM" y ni Premium la captura aún). Sin cintura no hay
   *     FINDRISC. Tracker M8.
   */
  findrisc_score: {
    approved: false,
    approvedBy: null,
    approvedAt: null,
    version: "2026-09-v1",
    notes: "NO cableado a ningún flujo de usuario hasta la firma. Requiere decidir la captura de cintura (tracker M8).",
  },
};

export const ARTIFACT_LABELS: Record<ClinicalArtifact, string> = {
  intake_modules: "Cuestionarios de evaluación (intake)",
  red_flag_tiers: "Umbrales de red flags (qué bloquea y qué advierte)",
  plan_templates: "Plantillas de nutrición y entrenamiento",
  nutrition_engine: "Motor nutricional (calorías, macros, pisos de seguridad)",
  escalation_protocol: "Protocolo de escalamiento ante red flag",
  protein_basis: "Base de cálculo de la proteína (peso actual vs. peso ajustado)",
  waist_thresholds: "Umbrales de circunferencia de cintura (PURE Colombia) — SOLO PREMIUM",
  weight_trend: "Tendencia de peso: la semana ruidosa no ajusta calorías",
  glp1_track: "Track GLP-1: sin déficit apilado, proteína alta, fuerza no negociable",
  findrisc_score: "FINDRISC: tamizaje de riesgo de diabetes (cortes 12/16, validación Barranquilla)",
};

/** ¿Está firmado este artefacto? */
export function isApproved(artifact: ClinicalArtifact): boolean {
  return CLINICAL_APPROVAL[artifact].approved === true;
}

/** Artefactos que siguen SIN firma médica. */
export function pendingApprovals(): ClinicalArtifact[] {
  return (Object.keys(CLINICAL_APPROVAL) as ClinicalArtifact[]).filter((k) => !isApproved(k));
}

/**
 * ¿Se puede publicar un plan generado por el motor sin acuse explícito?
 * Solo si TODO lo que interviene en generar ese plan está firmado.
 */
export function canPublishPlansFreely(): boolean {
  return (["intake_modules", "red_flag_tiers", "plan_templates", "nutrition_engine"] as ClinicalArtifact[])
    .every(isApproved);
}

/** Resumen legible para el panel y para la traza de eventos. */
export function approvalSummary(): string {
  const pending = pendingApprovals();
  if (pending.length === 0) {
    const signer = CLINICAL_APPROVAL.plan_templates.approvedBy ?? "médico";
    return `Todo el material clínico está firmado por ${signer}.`;
  }
  return `Pendiente de firma médica: ${pending.map((p) => ARTIFACT_LABELS[p]).join(", ")}.`;
}
