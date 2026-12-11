# TAS-P04 · GLP-1: candidatura, inicio, seguimiento y suspensión

**Versión:** 0.1 · 11-dic-2026 · **Estado:** 🔴 BORRADOR, pendiente de firma del director médico.
**Fuentes:** Protocolo clínico para pacientes "Uso óptimo de agonistas GLP-1" v1 (Dr. Lara) — este documento es su versión **para el médico y para la app**; guía "GLP-1: qué comer y cómo entrenar" (ago-2026); motor `glp1.ts` de Elevia.
🔴 Las indicaciones y contraindicaciones deben verificarse contra el **registro INVIMA y la ficha técnica vigente** de cada molécula y presentación en Colombia. *Requiere validación externa.*

---

## 1. Lo que la app hace y lo que NO hace

- **Hace:** organiza la candidatura (checklist), exige la línea base antes de la primera fórmula, sigue al paciente con los 5 pilares, dispara alarmas y apoya el descenso.
- **No hace:** elegir la molécula, sugerir dosis, titular ni decidir suspender. **Todo eso es del médico.** La fórmula es texto del médico, firmada. Tampoco vende ni dispensa el fármaco (zona INVIMA y publicidad de medicamentos: *requiere validación externa*).

## 2. Candidatura (checklist en la consulta)

**Indicación** (a verificar contra la ficha técnica INVIMA):
- IMC ≥30, o
- IMC ≥27 con al menos una comorbilidad relacionada con el peso.

**Contraindicaciones** (bloquean la fórmula en la app hasta que el médico las descarte explícitamente):
- antecedente personal o familiar de carcinoma medular de tiroides o MEN2;
- embarazo, lactancia o intención de embarazo;
- pancreatitis previa;
- hipersensibilidad conocida.

**Precauciones** (exigen una nota del médico):
- patología biliar;
- enfermedad renal o hepática;
- diabetes con retinopatía;
- uso de insulina o sulfonilureas (riesgo de hipoglucemia);
- **SCOFF positivo o TCA**;
- gastroparesia;
- enfermedad tiroidea en tratamiento (Protocolo §8).

## 3. Fase 0 · Preparación (antes de la primera dosis)

1. **Fuerza 2–4 semanas antes** de iniciar el fármaco (Protocolo §2.1). La app abre el plan de fuerza y registra las sesiones.
2. **Línea base completa:** peso, cintura, composición (InBody), marcas de fuerza en 2–3 ejercicios y laboratorios del Panel B (TAS-P03). 🔴 **La app no permite firmar la primera fórmula sin línea base**, salvo que el médico registre el motivo.
3. Educación: entrega del Protocolo GLP-1 para pacientes y la guía de nutrición.

## 4. Fase 1 · Inicio y titulación

- **Dosis mínima efectiva**, individual y definida exclusivamente por el médico.
- Ritmo objetivo: **~0,5–1 % del peso por semana**.
- Señal de dosis adecuada: saciedad sin náusea incapacitante, cumple la meta de proteína y tiene energía para entrenar.
- **El motor (artefacto `glp1_track`):** no aplica déficit calórico adicional, sube la proteína ×1,15 dentro del rango de 1,6–2,2 g/kg sobre peso ajustado y deja la fuerza como no negociable.

## 5. Seguimiento (los 5 pilares; tabla del Protocolo §5)

| Qué | Frecuencia | Alerta |
|---|---|---|
| Peso | Semanal | >1 %/semana sostenido |
| Cintura | Cada 2–4 semanas | No baja |
| Composición | Cada 4–8 semanas | Cae la masa magra |
| Fuerza | Cada 2–4 semanas | **Caída sostenida = posible pérdida de músculo** → revisar proteína, dosis y ritmo |
| Proteína | Diario (autorreporte semanal) | No cumple ≥2 semanas |
| Síntomas y tolerancia | Continuo | Ver alarmas (TAS-P02 §4) |
| Laboratorios | Según criterio | — |

## 6. Descenso y suspensión

- **Sin suspensión abrupta:** descenso por escalones, indicado por el médico.
- La proteína y la fuerza **no cambian** durante el descenso. El monitoreo de peso, cintura y fuerza continúa.
- Se espera que vuelva el apetito (STEP 1, extensión: se recuperan ~2/3 de lo perdido si se retira todo a la vez). La app refuerza los hábitos instalados.
- **Suspender** (decisión del médico): intolerancia, una contraindicación nueva (embarazo), pancreatitis o una alarma grave, o la meta alcanzada con hábitos consolidados.

## 7. Preguntas para el director médico antes de firmar

1. ¿Qué moléculas se van a usar y cómo se formulan (fórmula institucional, tarjeta de control)?
2. ¿Se exige InBody en la línea base para telemedicina, o se acepta sin él?
3. ¿La lipasa basal se pide de rutina o solo a criterio?
4. Las 4 semanas de fuerza previas: ¿obligatorias o recomendadas?
