/**
 * TRACK GLP-1 — el acompañamiento del que ya está en semaglutida.
 *
 * ⚠️ BORRADOR pendiente de firma médica (artefacto `glp1_track`).
 *
 * ════════════════════════════════════════════════════════════════════════════════
 * 🔴 LO QUE ESTO NO ES, Y NO SERÁ NUNCA
 *
 * **El motor NO prescribe GLP-1. No lo recomienda. No lo dosifica. No lo vende.
 * No opina sobre si empezarlo, subirlo, bajarlo o suspenderlo.**
 *
 * El medicamento es del médico que lo recetó. Nosotros no lo tocamos, ni con una
 * sugerencia, ni con un "muchos usuarios encuentran que…". Esa línea no se cruza.
 *
 * Lo que SÍ hacemos: **la nutrición y el entrenamiento de una persona que ya lo está
 * tomando.** Eso no es un acto médico. Es exactamente lo mismo que hacemos con todos los
 * demás — solo que con un contexto fisiológico distinto, y ese contexto cambia el plan.
 *
 * ════════════════════════════════════════════════════════════════════════════════
 * POR QUÉ ESTE TRACK EXISTE — LA OPORTUNIDAD Y EL PROBLEMA REAL
 *
 * Los agonistas GLP-1 producen pérdidas de peso grandes. Y una **fracción sustancial de
 * ese peso es masa magra** (PMID 39401279, 38937282; STEP-1: PMID 33567185).
 *
 * La mitigación que propone la propia literatura es, textualmente:
 * **proteína adecuada + entrenamiento de fuerza.**
 *
 * → **Eso es literalmente lo único que hacemos.**
 *
 * Y hay un segundo problema que casi nadie atiende: el GLP-1 **suprime el apetito con
 * tanta fuerza** que la persona no llega ni de lejos a su objetivo de proteína. No come
 * poco por falta de disciplina: **come poco porque el fármaco funciona.** Pedirle "come
 * más pollo" es no haber entendido el problema.
 *
 * → Por eso este track **no sube el objetivo de proteína en abstracto**: cambia la
 *   ESTRATEGIA para alcanzarlo — densidad proteica, porciones pequeñas, líquidos, frío.
 *
 * ════════════════════════════════════════════════════════════════════════════════
 * QUÉ CAMBIA EN EL PLAN (y qué NO)
 *
 * | | Usuario normal | Usuario con GLP-1 activo |
 * |---|---|---|
 * | Déficit calórico | Lo calcula el motor | 🔴 **NO se añade déficit.** El fármaco ya lo crea |
 * | Proteína | 1,6–2,0 g/kg (base ajustada) | **Extremo alto del rango.** Es lo único que protege el músculo |
 * | Entrenamiento de fuerza | Recomendado | 🔴 **No negociable.** Sin él, se pierde músculo |
 * | Estrategia de comida | Saciedad | **Densidad proteica.** El apetito no es el problema |
 * | Cardio | Recomendado | Secundario. La fuerza va primero |
 *
 * 🔴 **LO MÁS IMPORTANTE, Y LO MÁS CONTRAINTUITIVO:**
 * **A un usuario con GLP-1 activo NO se le añade un déficit calórico encima.**
 * El fármaco ya produce un déficit enorme por supresión del apetito. Sumarle el nuestro
 * es apilar dos déficits — y el resultado no es perder el doble de grasa: es perder
 * músculo, pelo, energía y adherencia. **El motor lo bloquea.**
 */

import type { GoalKey, Sex } from "./nutrition";

/** Respuesta cruda del intake: `glp1_history`. */
export type Glp1Status = "never" | "past" | "current" | "unknown";

export function parseGlp1(raw?: string): Glp1Status {
  const v = (raw ?? "").trim();
  if (v === "current" || v === "past" || v === "never") return v;
  return "unknown";
}

export type Glp1Plan = {
  active: boolean;
  /** 🔴 true → el motor NO puede aplicar déficit calórico. El fármaco ya lo hace. */
  suppress_deficit: boolean;
  /** Multiplicador sobre el objetivo de proteína. 1.0 = sin cambio. */
  protein_multiplier: number;
  /** 🔴 true → el entrenamiento de fuerza deja de ser opcional. */
  resistance_training_mandatory: boolean;
  /** Estrategias concretas para comer proteína SIN apetito. */
  strategies: string[];
  /** Lo que se le dice a la persona. Sin opinar sobre el fármaco. */
  message: string;
  review_reasons: string[];
};

/**
 * El objetivo de proteína se lleva al extremo alto del rango, porque es lo ÚNICO que
 * protege la masa magra cuando el déficit lo impone un fármaco y no la voluntad.
 * 1,15× sobre el coeficiente base — no es un número mágico: es el extremo alto del rango
 * que ya teníamos, y el médico lo puede mover.
 */
export const MULTIPLICADOR_PROTEINA_GLP1 = 1.15;

/**
 * Cómo comer proteína cuando el fármaco te quitó el hambre.
 *
 * Esto NO es consejo médico: es logística de la comida. Es lo que le dirías a un amigo
 * que no tiene hambre y necesita comer proteína igual.
 */
const ESTRATEGIAS_SIN_APETITO = [
  "**La proteína va primero en el plato.** Si te llenas a la mitad, que lo que hayas comido " +
    "sea lo que protege tu músculo, no el arroz.",
  "**Porciones pequeñas, más veces.** Cuatro comidas de 25 g de proteína son mucho más " +
    "fáciles que dos de 50 g cuando no tienes hambre.",
  "**Líquidos y fríos entran mejor.** Un batido de bebida de soya con maní, o yogur griego, " +
    "pasan cuando un plato de pollo caliente no.",
  "**No pelees con el apetito: aprovéchalo.** Come cuando SÍ tengas hambre, aunque no sea la " +
    "hora. El horario no protege el músculo; la proteína sí.",
  "**El objetivo de proteína no baja porque el apetito baje.** Es justo al revés: cuanto " +
    "menos comes, más importa qué comes.",
];

export function planForGlp1(
  status: Glp1Status,
  _goal: GoalKey,
  _sex: Sex
): Glp1Plan {
  if (status !== "current") {
    return {
      active: false,
      suppress_deficit: false,
      protein_multiplier: 1,
      resistance_training_mandatory: false,
      strategies: [],
      message: "",
      review_reasons:
        status === "past"
          ? [
              "Usó GLP-1 en el pasado. Relevante para la revisión humana: la reganancia tras " +
                "suspender el fármaco es frecuente, y la masa magra perdida no vuelve sola. " +
                "El entrenamiento de fuerza es especialmente importante en este perfil.",
            ]
          : [],
    };
  }

  // ── GLP-1 ACTIVO ────────────────────────────────────────────────────────────────
  return {
    active: true,
    // 🔴 La regla que más importa de todo este archivo.
    suppress_deficit: true,
    protein_multiplier: MULTIPLICADOR_PROTEINA_GLP1,
    resistance_training_mandatory: true,
    strategies: ESTRATEGIAS_SIN_APETITO,
    message:
      "Estás tomando un medicamento tipo GLP-1. **Nosotros no opinamos sobre tu medicamento: " +
      "eso es entre tú y quien te lo recetó.** Lo que sí hacemos es la parte que el " +
      "medicamento no hace.\n\n" +
      "El fármaco te quita el hambre, y por eso bajas de peso. El problema es que **una parte " +
      "de lo que se pierde así es músculo** — y el músculo no vuelve solo cuando dejes el " +
      "medicamento.\n\n" +
      "Por eso tu plan es distinto en tres cosas:\n\n" +
      "1. **No te ponemos un déficit encima.** El medicamento ya te lo está creando. Sumarle " +
      "otro no te haría perder más grasa: te haría perder más músculo.\n" +
      "2. **Tu objetivo de proteína sube.** Es lo único que protege el tejido.\n" +
      "3. **El entrenamiento de fuerza deja de ser opcional.** Es la otra mitad de lo que " +
      "protege el músculo, y sin él la proteína sola no basta.\n\n" +
      "Y sabemos que comer proteína sin hambre es difícil. Por eso el plan trae estrategias " +
      "para eso, no un sermón sobre disciplina.",
    review_reasons: [
      "🔴 GLP-1 ACTIVO. El motor NO aplicó déficit calórico (el fármaco ya lo crea; apilar dos " +
        "déficits produce pérdida de masa magra, no de grasa). Proteína llevada al extremo alto " +
        `del rango (×${MULTIPLICADOR_PROTEINA_GLP1}). Entrenamiento de fuerza marcado como no ` +
        "negociable. **Requiere revisión médica: el caso tiene un fármaco activo que nosotros no " +
        "prescribimos ni manejamos.**",
    ],
  };
}
