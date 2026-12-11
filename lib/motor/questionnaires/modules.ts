import type { Answers, Questionnaire, QuestionnaireKey, RedFlag } from "./types";
import { SCOFF_FLAG_ID, SCOFF_QUESTIONS, scoffFlag } from "./scoff";

/**
 * INTAKE MODULAR v1 — BORRADOR TÉCNICO pendiente de aprobación médica.
 * Los módulos se comparten entre Basic y Premium: un módulo respondido
 * no se vuelve a preguntar (regla de reutilización).
 */

const PROFILE_MODULE: Questionnaire = {
  key: "profile",
  version: 1,
  title: "Sobre ti",
  clinicalApproval: "pending_medical_review",
  questions: [
    { id: "age", section: "Sobre ti", text: "¿Cuál es tu edad?", type: "number", required: true, flagBelow: 18, flagAbove: 69, hint: "El programa está diseñado para adultos de 18 a 69 años." },
    { id: "sex", section: "Sobre ti", text: "Sexo biológico", type: "single", required: true, options: [
      { value: "f", label: "Femenino" }, { value: "m", label: "Masculino" }, { value: "na", label: "Prefiero no decir" } ] },
    { id: "height_cm", section: "Sobre ti", text: "Estatura (cm)", type: "number", required: true },
    { id: "weight_kg", section: "Sobre ti", text: "Peso actual (kg)", type: "number", required: true },
    { id: "city", section: "Sobre ti", text: "¿En qué ciudad vives?", type: "text", required: true, placeholder: "Ej.: Bogotá" },
    { id: "goal", section: "Tu objetivo", text: "¿Cuál es tu objetivo principal?", type: "single", required: true, options: [
      { value: "fat_loss", label: "Reducir grasa corporal" },
      { value: "recomp", label: "Recomposición (perder grasa y ganar músculo)" },
      { value: "muscle", label: "Ganar masa muscular" },
      { value: "energy", label: "Más energía y mejores hábitos" },
      { value: "health", label: "Mejorar mi salud metabólica general" } ] },
    { id: "motivation", section: "Tu objetivo", text: "¿Qué te motiva a empezar ahora?", type: "text", placeholder: "Cuéntanos en tus palabras…" },
  ],
};

const NUTRITION_MODULE: Questionnaire = {
  key: "nutrition",
  version: 2, // v2 (01-sep): detalle de restricción religiosa — se pregunta Y se honra
  title: "Nutrición y preferencias",
  clinicalApproval: "pending_medical_review",
  questions: [
    { id: "meals_per_day", section: "Estructura", text: "¿Cuántas comidas al día prefieres?", type: "single", required: true, options: [
      { value: "2", label: "2 comidas" }, { value: "3", label: "3 comidas" },
      { value: "4", label: "4 comidas" }, { value: "5", label: "5 o más" } ] },
    { id: "breakfast", section: "Estructura", text: "¿Sueles desayunar?", type: "single", required: true, options: [
      { value: "yes", label: "Sí, siempre" }, { value: "sometimes", label: "A veces" }, { value: "no", label: "No, casi nunca" } ] },
    { id: "fasting", section: "Estructura", text: "¿Te interesa el ayuno intermitente?", type: "single", required: true, options: [
      { value: "yes", label: "Sí, ya lo practico" }, { value: "curious", label: "Me da curiosidad" }, { value: "no", label: "No me interesa" } ] },
    { id: "schedule", section: "Estructura", text: "¿Cuáles son tus horarios habituales de comida?", type: "text", placeholder: "Ej.: desayuno 7am, almuerzo 1pm, cena 8pm" },
    { id: "meals_out", section: "Estructura", text: "¿Cuántas veces por semana comes fuera o pides domicilio?", type: "single", required: true, options: [
      { value: "0-2", label: "0 a 2" }, { value: "3-5", label: "3 a 5" }, { value: "6+", label: "6 o más" } ] },

    { id: "fav_foods", section: "Gustos", text: "¿Cuáles son tus comidas o alimentos favoritos?", type: "text", required: true, placeholder: "Los usaremos para que tu plan sí se disfrute." },
    { id: "disliked_foods", section: "Gustos", text: "¿Qué alimentos NO te gustan o no tolerarías en un plan?", type: "text", required: true, placeholder: "Escribe 'ninguno' si no aplica." },
    { id: "cravings", section: "Gustos", text: "¿Tus antojos son más de…?", type: "single", required: true, options: [
      { value: "sweet", label: "Dulce" }, { value: "salty", label: "Salado" },
      { value: "both", label: "Ambos" }, { value: "none", label: "Casi no tengo antojos" } ] },
    { id: "variety_pref", section: "Gustos", text: "¿Prefieres variedad o repetir comidas que funcionan?", type: "single", required: true, options: [
      { value: "variety", label: "Mucha variedad" }, { value: "mixed", label: "Un punto medio" }, { value: "repeat", label: "Repetir es más fácil para mí" } ] },
    { id: "proteins_pref", section: "Gustos", text: "Proteínas que prefieres", type: "multi", required: true, options: [
      { value: "chicken", label: "Pollo" }, { value: "beef", label: "Res" }, { value: "pork", label: "Cerdo" },
      { value: "fish", label: "Pescado / atún" }, { value: "eggs", label: "Huevos" },
      { value: "dairy", label: "Lácteos (queso, yogur griego)" }, { value: "legumes", label: "Legumbres" },
      { value: "protein_powder", label: "Proteína en polvo" } ] },
    { id: "carbs_pref", section: "Gustos", text: "Carbohidratos que prefieres", type: "multi", required: true, options: [
      { value: "rice", label: "Arroz" }, { value: "potato", label: "Papa / yuca / plátano" },
      { value: "arepa", label: "Arepa" }, { value: "pasta", label: "Pasta" },
      { value: "bread", label: "Pan" }, { value: "oats", label: "Avena" }, { value: "fruit", label: "Frutas" } ] },
    { id: "fats_pref", section: "Gustos", text: "Grasas que prefieres", type: "multi", required: true, options: [
      { value: "avocado", label: "Aguacate" }, { value: "nuts", label: "Frutos secos" },
      { value: "olive", label: "Aceite de oliva" }, { value: "peanut_butter", label: "Mantequilla de maní" },
      { value: "cheese", label: "Queso" } ] },
    { id: "practical_meals", section: "Gustos", text: "¿Qué comidas prácticas ya haces hoy y te funcionan?", type: "text", placeholder: "Ej.: bowl de pollo con arroz, avena con fruta…" },

    { id: "allergies", section: "Restricciones", text: "¿Alergias o intolerancias?", type: "multi", required: true, options: [
      { value: "none", label: "Ninguna" },
      { value: "lactose", label: "Lactosa" }, { value: "gluten", label: "Gluten / celiaquía" },
      { value: "nuts", label: "Frutos secos" }, { value: "seafood", label: "Mariscos" },
      { value: "eggs", label: "Huevo" }, { value: "other", label: "Otra" } ] },
    { id: "allergies_other", section: "Restricciones", text: "¿Cuál otra alergia o intolerancia?", type: "text", required: true,
      showIf: { questionId: "allergies", values: ["other"] } },
    { id: "restrictions", section: "Restricciones", text: "¿Sigues algún patrón alimentario?", type: "multi", required: true, options: [
      { value: "none", label: "Ninguno en particular" },
      { value: "vegetarian", label: "Vegetariano" }, { value: "vegan", label: "Vegano" },
      { value: "low_carb", label: "Bajo en carbohidratos" }, { value: "religious", label: "Restricción religiosa" } ] },
    /**
     * 🔴 Hasta 01-sep, "restricción religiosa" se PREGUNTABA Y SE IGNORABA: quien la
     * marcaba podía recibir cerdo. Dato sensible (convicción religiosa, Ley 1581)
     * recolectado sin finalidad efectiva — violación del principio de finalidad y una
     * falta de respeto al usuario. Ahora se pregunta el detalle y el generador lo excluye
     * por el mismo mecanismo de los alimentos rechazados (tokens + categorías).
     */
    { id: "restrictions_religious_detail", section: "Restricciones", text: "¿Qué alimentos evitas por tu religión o convicción?", type: "text", required: true,
      showIf: { questionId: "restrictions", values: ["religious"] },
      placeholder: "Ej.: cerdo; carne; alcohol…", hint: "Los excluimos de tu plan, igual que los alimentos que no te gustan." },

    { id: "budget", section: "Logística", text: "¿Presupuesto aproximado para mercado?", type: "single", required: true, options: [
      { value: "low", label: "Ajustado — opciones económicas" },
      { value: "medium", label: "Medio — balance costo/calidad" },
      { value: "high", label: "Amplio — priorizo calidad" } ] },
    { id: "cook_time", section: "Logística", text: "¿Cuánto tiempo real tienes para cocinar?", type: "single", required: true, options: [
      { value: "min", label: "Menos de 15 min por comida" },
      { value: "mid", label: "15–30 min" },
      { value: "long", label: "Más de 30 min, disfruto cocinar" } ] },
    { id: "cook_skill", section: "Logística", text: "¿Cómo es tu habilidad en la cocina?", type: "single", required: true, options: [
      { value: "basic", label: "Básica — recetas simples" },
      { value: "medium", label: "Intermedia" },
      { value: "advanced", label: "Avanzada" } ] },
    { id: "tools", section: "Logística", text: "¿Con qué herramientas cuentas?", type: "multi", required: true, options: [
      { value: "stove", label: "Estufa" }, { value: "oven", label: "Horno" },
      { value: "airfryer", label: "Air fryer" }, { value: "microwave", label: "Microondas" },
      { value: "blender", label: "Licuadora" }, { value: "none", label: "Casi ninguna" } ] },

    { id: "binge", section: "Relación con la comida", text: "¿Con qué frecuencia sientes episodios de pérdida de control al comer (atracones)?", type: "single", required: true, options: [
      { value: "never", label: "Nunca o casi nunca" },
      { value: "monthly", label: "Algunas veces al mes" },
      { value: "weekly", label: "Cada semana", flag: true },
      { value: "daily", label: "Casi a diario", flag: true } ] },
  ],
};

const TRAINING_MODULE: Questionnaire = {
  key: "training",
  version: 1,
  title: "Entrenamiento",
  clinicalApproval: "pending_medical_review",
  questions: [
    { id: "experience", section: "Experiencia", text: "¿Cuánta experiencia tienes entrenando con estructura?", type: "single", required: true, options: [
      { value: "none", label: "Ninguna — empiezo de cero" },
      { value: "lt1", label: "Menos de 1 año" },
      { value: "1-3", label: "1 a 3 años" },
      { value: "3+", label: "Más de 3 años" } ] },
    { id: "sports_history", section: "Experiencia", text: "¿Qué deportes o actividades has practicado?", type: "text", placeholder: "Ej.: fútbol en el colegio, gimnasio hace 2 años…" },
    { id: "injuries", section: "Experiencia", text: "¿Lesiones o limitaciones físicas que debamos considerar?", type: "text", required: true, placeholder: "Ej.: dolor lumbar, rodilla operada. Escribe 'ninguna' si no aplica." },
    { id: "current_pain", section: "Experiencia", text: "¿Tienes actualmente algún dolor que limite tu movimiento?", type: "single", required: true, options: [
      { value: "no", label: "No" },
      { value: "mild", label: "Molestias leves ocasionales" },
      { value: "limiting", label: "Sí, dolor que me limita", flag: true } ] },

    { id: "place", section: "Contexto", text: "¿Dónde entrenarás principalmente?", type: "single", required: true, options: [
      { value: "gym", label: "Gimnasio" }, { value: "home", label: "Casa" },
      { value: "park", label: "Parque / aire libre" }, { value: "mixed", label: "Mixto" } ] },
    { id: "equipment", section: "Contexto", text: "¿Qué equipamiento tienes disponible?", type: "multi", required: true, options: [
      { value: "full_gym", label: "Gimnasio completo" },
      { value: "dumbbells", label: "Mancuernas" }, { value: "bands", label: "Bandas" },
      { value: "bar", label: "Barra / pesas" }, { value: "none", label: "Solo peso corporal" } ] },
    { id: "days_per_week", section: "Contexto", text: "¿Cuántos días a la semana puedes entrenar de forma realista?", type: "single", required: true, options: [
      { value: "2", label: "2 días" }, { value: "3", label: "3 días" },
      { value: "4", label: "4 días" }, { value: "5+", label: "5 o más" } ] },
    { id: "session_time", section: "Contexto", text: "¿Cuánto tiempo por sesión?", type: "single", required: true, options: [
      { value: "30", label: "~30 min" }, { value: "45", label: "~45 min" },
      { value: "60", label: "~60 min" }, { value: "75+", label: "75 min o más" } ] },

    { id: "training_goal", section: "Preferencias", text: "Dentro de tu objetivo, ¿qué priorizas al entrenar?", type: "single", required: true, options: [
      { value: "fat", label: "Quemar grasa" }, { value: "muscle", label: "Construir músculo" },
      { value: "strength", label: "Fuerza" }, { value: "aesthetics", label: "Estética" },
      { value: "endurance", label: "Resistencia" }, { value: "health", label: "Salud y longevidad" } ] },
    { id: "enjoy", section: "Preferencias", text: "¿Qué tipo de entrenamiento disfrutas?", type: "multi", required: true, options: [
      { value: "weights", label: "Pesas libres" }, { value: "machines", label: "Máquinas" },
      { value: "calisthenics", label: "Calistenia" }, { value: "running", label: "Correr" },
      { value: "cycling", label: "Bici" }, { value: "classes", label: "Clases grupales" },
      { value: "walking", label: "Caminar" } ] },
    { id: "avoid_exercises", section: "Preferencias", text: "¿Ejercicios que no toleras o prefieres evitar?", type: "text", placeholder: "Ej.: burpees, sentadilla profunda. 'Ninguno' si no aplica." },
    { id: "free_weights", section: "Preferencias", text: "¿Qué tan cómodo te sientes con peso libre?", type: "single", required: true, options: [
      { value: "comfortable", label: "Cómodo, tengo técnica" },
      { value: "learning", label: "Aprendiendo, necesito guía" },
      { value: "machines", label: "Prefiero máquinas por ahora" } ] },

    { id: "steps", section: "Actividad diaria", text: "¿Pasos diarios aproximados?", type: "single", required: true, options: [
      { value: "lt5k", label: "Menos de 5.000" }, { value: "5-8k", label: "5.000–8.000" },
      { value: "8-12k", label: "8.000–12.000" }, { value: "12k+", label: "Más de 12.000" } ] },
    { id: "cardio", section: "Actividad diaria", text: "¿Haces cardio actualmente?", type: "single", required: true, options: [
      { value: "none", label: "No" }, { value: "1-2", label: "1–2 veces/semana" }, { value: "3+", label: "3+ veces/semana" } ] },
    { id: "mobility", section: "Actividad diaria", text: "¿Cómo está tu movilidad/flexibilidad?", type: "single", required: true, options: [
      { value: "good", label: "Buena" }, { value: "average", label: "Normal" }, { value: "stiff", label: "Rígido — me cuesta" } ] },
  ],
};

/**
 * 🔴 CRUCE GLP-1: la declaración de medicación contra la de historia de fármaco.
 *
 * Una persona puede marcar "GLP-1 / inyectables para bajar de peso" en la lista de
 * medicación y, dos preguntas después, responder "Nunca" a la historia de GLP-1 — por
 * descuido, por vergüenza, o porque no sabe que su inyección semanal ES un GLP-1.
 *
 * Cuando las dos respuestas se contradicen, NO elegimos la más cómoda: elegimos la más
 * segura. La contradicción es en sí misma una bandera bloqueante, y el caso lo lee un
 * humano. Es exactamente el escenario que el motor fue construido para no dejar pasar:
 * un déficit calórico apilado sobre semaglutida.
 */
function glp1CrossCheck(answers: Answers): RedFlag | null {
  const meds = answers["meds_high_risk"];
  const declaredInMeds = Array.isArray(meds) ? meds.map(String).includes("glp1") : false;
  const history = String(answers["glp1_history"] ?? "");
  if (!declaredInMeds) return null;
  if (history === "current") return null; // coherente: ya lo declaró, la bandera propia basta
  return {
    question_id: "glp1_undeclared",
    label: "Contradicción en la declaración de GLP-1",
    answer: `Marca GLP-1 en su medicación pero responde "${history || "sin respuesta"}" en historia de GLP-1 — requiere confirmación humana antes de cualquier plan`,
  };
}

/**
 * Banderas derivadas del módulo clínico: el cribado SCOFF (agregado, ≥2 de 5) y el cruce
 * GLP-1. Ninguna de las dos sale de una sola respuesta, por eso no puede hacerlas el
 * evaluador declarativo.
 */
function clinicalDerivedFlags(answers: Answers): RedFlag[] {
  const flags: RedFlag[] = [];
  const scoff = scoffFlag(answers);
  if (scoff) flags.push(scoff);
  const glp1 = glp1CrossCheck(answers);
  if (glp1) flags.push(glp1);
  return flags;
}

/**
 * MÓDULO CLÍNICO — el único que ven TODOS los usuarios (Básico y Premium).
 *
 * 🔴 POR QUÉ GLP-1 Y CIRUGÍA BARIÁTRICA VIVEN AQUÍ Y NO EN PREMIUM.
 *
 * Hasta hoy, `glp1_history` solo se preguntaba en el módulo `premium_advanced`. Es decir:
 * una usuaria del Plan Básico en semaglutida NUNCA era preguntada — y el motor, que sabe
 * perfectamente cómo no apilar un déficit sobre el fármaco, no tenía el dato para hacerlo.
 * Recibía un déficit apilado. Ese es el daño exacto que `lib/engine/glp1.ts` existe para
 * impedir, y estaba abierto en el plan que más gente va a usar.
 *
 * Lo mismo con la cirugía bariátrica: solo aparecía como una opción dentro de una pregunta
 * de historia de peso del módulo Premium.
 *
 * La regla que se sigue de aquí en adelante: **toda pregunta cuya respuesta puede hacer
 * inseguro un plan vive en el módulo clínico, que lo responde todo el mundo.** Lo que vive
 * en Premium es lo que enriquece la lectura médica, no lo que la condiciona.
 */
const CLINICAL_MODULE: Questionnaire = {
  key: "clinical",
  // v2: GLP-1, cirugía bariátrica, hipoglucemia, medicación estructurada y SCOFF
  // v3 (01-sep): las 4 preguntas FINDRISC (actividad diaria, fruta/verdura, glucosa alta
  // previa, familiar con diabetes). Sin banderas: alimentan lib/engine/findrisc.ts, que
  // está gated tras el artefacto `findrisc_score` y no computa nada sin firma médica.
  version: 3,
  title: "Salud",
  clinicalApproval: "pending_medical_review",
  deriveFlags: clinicalDerivedFlags,
  derivedFlagIds: [SCOFF_FLAG_ID, "glp1_undeclared"],
  questions: [
    { id: "conditions", section: "Salud", text: "¿Un médico te ha diagnosticado alguna de estas condiciones?", type: "multi", required: true, hint: "Esto NO es un diagnóstico: nos ayuda a saber si tu caso necesita revisión humana.", options: [
      { value: "none", label: "Ninguna" },
      { value: "hypothyroid", label: "Hipotiroidismo" },
      { value: "prediabetes", label: "Prediabetes / resistencia a la insulina" },
      { value: "t2d", label: "Diabetes tipo 2", flag: true },
      { value: "t1d", label: "Diabetes tipo 1", flag: true },
      { value: "cardio", label: "Enfermedad cardiaca o hipertensión no controlada", flag: true },
      { value: "kidney_liver", label: "Enfermedad renal o hepática", flag: true },
      { value: "ed_history", label: "Trastorno de la conducta alimentaria (actual o pasado)", flag: true },
      { value: "other", label: "Otra" } ] },
    { id: "conditions_other", section: "Salud", text: "¿Cuál otra condición?", type: "text", required: true,
      showIf: { questionId: "conditions", values: ["other"] } },
    { id: "pregnant", section: "Salud", text: "¿Estás embarazada, en lactancia o buscando embarazo?", type: "single", required: true,
      showIf: { questionId: "sex", notValues: ["m"] },
      options: [
        { value: "no", label: "No" },
        { value: "yes", label: "Sí", flag: true } ] },
    { id: "chest_pain", section: "Salud", text: "¿Sientes dolor en el pecho, mareo intenso o falta de aire inusual al hacer esfuerzo físico?", type: "single", required: true, options: [
      { value: "no", label: "No" },
      { value: "yes", label: "Sí", flag: true } ] },

    // ─── MEDICACIÓN (estructurada) ──────────────────────────────────────────────────
    /**
     * Antes era solo texto libre que nadie leía. Se parte en DOS preguntas cerradas porque
     * el sistema de banderas clasifica por pregunta, no por opción: mezclar insulina y
     * levotiroxina en una sola lista obligaría a elegir un único nivel para las dos.
     * `meds_high_risk` bloquea; `meds_other` solo pide lectura humana.
     */
    { id: "meds_high_risk", section: "Salud", text: "¿Tomas o te aplicas alguno de estos?", type: "multi", required: true, hint: "Estos medicamentos cambian cómo tu cuerpo responde a un cambio de alimentación. Si marcas alguno, un profesional revisa tu caso antes de darte un plan.", options: [
      { value: "none", label: "Ninguno de estos" },
      { value: "insulin", label: "Insulina", flag: true },
      { value: "sulfonylurea", label: "Pastillas para la diabetes tipo sulfonilurea (glibenclamida, glimepirida)", flag: true },
      { value: "glp1", label: "Inyectables para bajar de peso o diabetes (Ozempic, Saxenda, Wegovy, Mounjaro…)", flag: true },
      { value: "steroids", label: "Corticoides por vía oral o inyectada (prednisolona, dexametasona)", flag: true },
      { value: "diuretic", label: "Diuréticos", flag: true } ] },
    { id: "meds_other", section: "Salud", text: "¿Alguno de estos otros?", type: "multi", required: true, hint: "No bloquean tu plan: nos ayudan a entender tu contexto.", options: [
      { value: "none", label: "Ninguno de estos" },
      { value: "metformin", label: "Metformina" },
      { value: "levothyroxine", label: "Levotiroxina" },
      { value: "antihypertensive", label: "Medicamentos para la tensión arterial" },
      { value: "antidepressant", label: "Antidepresivos" },
      { value: "antipsychotic", label: "Antipsicóticos o estabilizadores del ánimo", flag: true },
      { value: "contraceptive", label: "Anticonceptivos hormonales" },
      { value: "other", label: "Otro(s)" } ] },
    { id: "medications", section: "Salud", text: "Escribe los medicamentos que tomas, con la dosis si la sabes.", type: "text", required: true, placeholder: "Ej.: levotiroxina 50 mcg en ayunas. Escribe 'ninguno' si no aplica.", hint: "Complementa lo anterior. Lo lee una persona, no un algoritmo." },

    // ─── HISTORIA DE GLP-1 (antes solo en Premium — hueco de seguridad) ─────────────
    { id: "glp1_history", section: "Salud", text: "¿Has usado medicamentos tipo GLP-1 (Ozempic, Saxenda, Wegovy, Mounjaro, etc.)?", type: "single", required: true, hint: "Si los estás usando, tu plan cambia: no le apilamos un déficit calórico al fármaco. Necesitamos saberlo para no hacerte daño.", options: [
      { value: "never", label: "Nunca" },
      { value: "past", label: "En el pasado" },
      { value: "current", label: "Actualmente", flag: true } ] },

    // ─── CIRUGÍA (antes solo texto libre / opción suelta en Premium) ────────────────
    { id: "bariatric_surgery", section: "Salud", text: "¿Te han practicado cirugía bariátrica (manga gástrica, bypass) o alguna cirugía abdominal mayor?", type: "single", required: true, options: [
      { value: "no", label: "No" },
      { value: "bariatric", label: "Sí, cirugía bariátrica", flag: true },
      { value: "abdominal", label: "Sí, otra cirugía abdominal mayor", flag: true } ] },
    { id: "surgery_when", section: "Salud", text: "¿Hace cuánto fue la cirugía?", type: "single", required: true,
      showIf: { questionId: "bariatric_surgery", values: ["bariatric", "abdominal"] },
      options: [
        { value: "lt6m", label: "Menos de 6 meses" },
        { value: "6-12m", label: "Entre 6 y 12 meses" },
        { value: "gt12m", label: "Más de 12 meses" } ] },
    { id: "surgeries", section: "Salud", text: "¿Otras cirugías u hospitalizaciones relevantes?", type: "text", required: true, placeholder: "Escribe 'ninguna' si no aplica." },

    // ─── HIPOGLUCEMIA ──────────────────────────────────────────────────────────────
    /**
     * No se preguntaba. Un déficit calórico con ventanas largas sin comer es justo lo que
     * precipita un episodio. Frecuente/diagnosticada → ruta médica. Ocasional → el motor
     * limita el déficit (ver `hypoglycemia_history` en lib/engine/nutrition.ts) y un humano
     * lo lee. No diagnosticamos: solo dejamos de asumir que todo el mundo tolera un recorte.
     */
    { id: "hypoglycemia", section: "Salud", text: "¿Has tenido episodios de bajón de azúcar (sudor frío, temblor, visión borrosa o mareo que mejora al comer)?", type: "single", required: true, options: [
      { value: "never", label: "Nunca" },
      { value: "occasional", label: "Alguna vez, de forma aislada", flag: true },
      { value: "frequent", label: "Con frecuencia", flag: true },
      { value: "diagnosed", label: "Sí, y un médico me lo confirmó", flag: true } ] },

    // ─── ÍTEMS FINDRISC (v3) ───────────────────────────────────────────────────────
    /**
     * Las 4 preguntas que le faltaban al instrumento FINDRISC (las otras 4 ya se
     * capturan: edad, IMC por peso/talla, antihipertensivos en `meds_other`, y la
     * cintura — que sigue pendiente de decisión de producto, tracker M8).
     *
     * 🔴 A PROPÓSITO SIN `flag`: ninguna respuesta aislada de estas es una alarma. La
     * señal es el SCORE agregado (lib/engine/findrisc.ts), que está gated tras el
     * artefacto `findrisc_score` y no computa nada mientras no esté firmado — el mismo
     * patrón del SCOFF (agregado, no ítem por ítem) y de glp1_track (firma activa).
     * La redacción sigue la versión en español del instrumento, adaptada a lenguaje
     * claro (~6º grado) según la evidencia de comprensión en baja alfabetización.
     */
    { id: "activity_30min", section: "Estilo de vida", text: "¿Haces al menos 30 minutos de actividad física al día? Cuenta el trabajo, caminar y el tiempo libre.", type: "single", required: true, options: [
      { value: "yes", label: "Sí" },
      { value: "no", label: "No" } ] },
    { id: "fruit_veg_daily", section: "Estilo de vida", text: "¿Comes verduras o frutas todos los días?", type: "single", required: true, options: [
      { value: "yes", label: "Sí, a diario" },
      { value: "no", label: "No todos los días" } ] },
    { id: "hyperglycemia_history", section: "Salud", text: "¿Alguna vez un examen te ha mostrado el azúcar (glucosa) alta? Por ejemplo en un chequeo, durante una enfermedad o en un embarazo.", type: "single", required: true, hint: "No es un diagnóstico: nos ayuda a saber si vale la pena confirmar con tu EPS.", options: [
      { value: "yes", label: "Sí" },
      { value: "no", label: "No / no sé" } ] },
    { id: "family_diabetes", section: "Salud", text: "¿Alguien de tu familia tiene o tuvo diabetes?", type: "single", required: true, options: [
      { value: "none", label: "No, nadie que yo sepa" },
      { value: "second", label: "Sí: abuelos, tíos o primos" },
      { value: "first", label: "Sí: papá, mamá, hermanos o hijos" } ] },
    /**
     * 🔴 CINTURA — OPCIONAL, para TODOS los planes (01-sep-2026).
     *
     * Historia de la decisión: en julio Milton decidió "SOLO PREMIUM — no se pide en el
     * Básico" (nota en clinical_approval.ts)… pero ningún módulo la preguntaba, ni
     * siquiera Premium: el mejor predictor barato del repo (waist.ts, cohorte PURE
     * Colombia) estaba probado y SORDO. Con el giro a detección (sep-2026), la cintura es
     * además el ítem sin el cual FINDRISC no computa.
     *
     * Se añade OPCIONAL: quien no tenga cinta métrica a la mano la salta y nada se
     * bloquea — eso respeta el espíritu de la decisión de julio (no exigirla) y habilita
     * la detección para quien sí puede. 🔴 El médico ratifica en la firma de
     * `intake_modules` si la deja opcional, la exige, o la devuelve a solo-Premium
     * (tracker M8). Revertir es borrar esta pregunta.
     */
    { id: "waist_cm", section: "Salud", text: "Si tienes una cinta métrica a la mano: ¿cuánto mide tu cintura (cm)?", type: "number", required: false,
      hint: "Opcional, pero es la medida que mejor predice tu riesgo — mejor que el peso. Mídela en el punto medio entre la última costilla y el hueso de la cadera (no por el ombligo), de pie, soltando el aire, sin apretar." },

    // ─── CRIBADO SCOFF (5 ítems; la bandera es el agregado ≥2, no cada ítem) ────────
    ...SCOFF_QUESTIONS,

    { id: "sleep_hours", section: "Estilo de vida", text: "¿Cuántas horas duermes en promedio por noche?", type: "number", required: true, flagBelow: 4 },
    { id: "stress", section: "Estilo de vida", text: "¿Cómo calificarías tu nivel de estrés habitual?", type: "single", required: true, options: [
      { value: "low", label: "Bajo" }, { value: "medium", label: "Medio" }, { value: "high", label: "Alto" } ] },
    { id: "alcohol", section: "Estilo de vida", text: "¿Consumo de alcohol?", type: "single", required: true, options: [
      { value: "none", label: "No consumo" },
      { value: "social", label: "Social (1–2 veces por semana)" },
      { value: "frequent", label: "Frecuente (3+ veces por semana)" } ] },
    { id: "smoking", section: "Estilo de vida", text: "¿Fumas o vapeas?", type: "single", required: true, options: [
      { value: "no", label: "No" }, { value: "occasional", label: "Ocasionalmente" }, { value: "daily", label: "A diario" } ] },
  ],
};

const PREMIUM_ADVANCED_MODULE: Questionnaire = {
  key: "premium_advanced",
  version: 2, // v2: glp1_history movido a `clinical`; apnea deja de ser bandera muerta
  title: "Evaluación avanzada — Programa Clínico",
  clinicalApproval: "pending_medical_review",
  questions: [
    { id: "weight_max", section: "Historia de peso", text: "¿Cuál ha sido tu peso máximo en la adultez (kg)?", type: "number", required: true },
    { id: "weight_attempts", section: "Historia de peso", text: "¿Qué has intentado antes para gestionar tu peso?", type: "multi", required: true, options: [
      { value: "diets", label: "Dietas por mi cuenta" },
      { value: "nutritionist", label: "Nutricionista" },
      { value: "trainer", label: "Entrenador personal" },
      { value: "apps", label: "Apps de conteo de calorías" },
      { value: "meds", label: "Medicamentos para bajar de peso" },
      // Sin `flag`: la cirugía bariátrica ahora se pregunta de frente en el módulo clínico
      // (`bariatric_surgery`), a todo el mundo. Aquí queda solo como historia de intentos.
      { value: "surgery", label: "Cirugía bariátrica" },
      { value: "nothing", label: "Nada estructurado" } ] },
    /**
     * 🔴 `glp1_history` SE MOVIÓ AL MÓDULO CLÍNICO (v2). No se pregunta dos veces.
     * Vivía aquí, y eso significaba que una usuaria del Plan Básico jamás era preguntada
     * por el fármaco que más cambia su plan. Se movió a `clinical`, que lo responde todo
     * el mundo. Esta nota se queda para que nadie lo devuelva por error.
     */
    { id: "family_history", section: "Historia clínica", text: "¿Antecedentes familiares directos (padres/hermanos)?", type: "multi", required: true, options: [
      { value: "none", label: "Ninguno conocido" },
      { value: "t2d", label: "Diabetes tipo 2" },
      { value: "cardio", label: "Infarto o enfermedad cardiovascular temprana" },
      { value: "thyroid", label: "Enfermedad tiroidea" },
      { value: "cancer", label: "Cáncer" },
      { value: "obesity", label: "Obesidad" } ] },
    { id: "supplements", section: "Historia clínica", text: "¿Qué suplementos tomas actualmente?", type: "multi", required: true, options: [
      { value: "none", label: "Ninguno" },
      { value: "protein", label: "Proteína en polvo" },
      { value: "creatine", label: "Creatina" },
      { value: "omega3", label: "Omega 3" },
      { value: "vitd", label: "Vitamina D" },
      { value: "magnesium", label: "Magnesio" },
      { value: "multivitamin", label: "Multivitamínico" },
      { value: "herbal", label: "Naturales / hierbas" },
      { value: "other", label: "Otro(s)" } ] },
    { id: "supplements_other", section: "Historia clínica", text: "¿Cuáles otros suplementos?", type: "text", required: true,
      showIf: { questionId: "supplements", values: ["other"] },
      placeholder: "Ej.: ashwagandha, colágeno…" },
    { id: "labs_recent", section: "Historia clínica", text: "¿Cuándo fue tu último examen de sangre completo?", type: "single", required: true, options: [
      { value: "lt6m", label: "Hace menos de 6 meses" },
      { value: "6-24m", label: "Entre 6 meses y 2 años" },
      { value: "gt24m", label: "Hace más de 2 años" },
      { value: "never", label: "Nunca o no recuerdo" } ] },
    { id: "labs_upload_interest", section: "Historia clínica", text: "Si tienes laboratorios recientes, ¿podrías compartirlos con tu médico del programa?", type: "single", required: true, options: [
      { value: "yes", label: "Sí, los tengo a la mano" },
      { value: "maybe", label: "Tendría que buscarlos" },
      { value: "no", label: "No los tengo" } ] },
    { id: "symptoms", section: "Cómo te sientes", text: "¿Presentas alguno de estos de forma persistente?", type: "multi", required: true, options: [
      { value: "none", label: "Ninguno" },
      { value: "fatigue", label: "Fatiga constante" },
      { value: "sleep_issues", label: "Mal sueño / insomnio" },
      { value: "snoring", label: "Ronquido fuerte o pausas al respirar dormido" },
      { value: "low_libido", label: "Libido baja" },
      { value: "hair_skin", label: "Caída de cabello / piel muy seca" },
      { value: "mood", label: "Ánimo bajo persistente", flag: true } ] },
    /**
     * Estaba en la tabla de red flags como "de atención" y NINGUNA de sus opciones tenía
     * `flag`: era una entrada muerta — la tabla decía vigilarla y el código no la disparaba
     * nunca. Se activa (dx y sospecha), que es lo honesto: la apnea no bloquea un plan de
     * hábitos, pero sí exige que un humano sugiera valoración.
     */
    { id: "sleep_apnea_dx", section: "Cómo te sientes", text: "¿Te han diagnosticado apnea del sueño?", type: "single", required: true, options: [
      { value: "no", label: "No" },
      { value: "yes", label: "Sí", flag: true },
      { value: "suspect", label: "No, pero lo sospecho", flag: true } ] },
    { id: "premium_goal", section: "Tu objetivo clínico", text: "Describe qué quieres lograr con el programa clínico y por qué ahora.", type: "text", required: true, placeholder: "Tu respuesta orienta la revisión de tu médico." },
    { id: "medical_eval_interest", section: "Tu objetivo clínico", text: "¿Qué esperas de la evaluación médica?", type: "multi", required: true, options: [
      { value: "labs", label: "Entender mis laboratorios" },
      { value: "metabolic", label: "Descartar causas metabólicas/hormonales" },
      { value: "plan", label: "Un plan supervisado por médico" },
      { value: "meds_info", label: "Saber si existen opciones médicas apropiadas para mi caso" } ] },
    { id: "commitment", section: "Tu objetivo clínico", text: "El programa exige check-ins semanales y cambios sostenidos de hábitos. ¿Qué tan listo te sientes?", type: "single", required: true, options: [
      { value: "ready", label: "Totalmente listo" },
      { value: "mostly", label: "Bastante listo, con dudas normales" },
      { value: "unsure", label: "No estoy seguro" } ] },
  ],
};

export const MODULES: Record<string, Questionnaire> = {
  profile: PROFILE_MODULE,
  nutrition: NUTRITION_MODULE,
  training: TRAINING_MODULE,
  clinical: CLINICAL_MODULE,
  premium_advanced: PREMIUM_ADVANCED_MODULE,
};

/** Orden de módulos por flujo. Regla de reutilización: un módulo ya respondido se salta. */
export const BASIC_FLOW: QuestionnaireKey[] = ["profile", "nutrition", "training", "clinical"];
export const PREMIUM_FLOW: QuestionnaireKey[] = ["profile", "nutrition", "training", "clinical", "premium_advanced"];

export const MODULE_LABELS: Record<string, string> = {
  profile: "Sobre ti",
  nutrition: "Nutrición",
  training: "Entrenamiento",
  clinical: "Salud",
  premium_advanced: "Evaluación clínica avanzada",
};
