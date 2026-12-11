# TAS-P03 · Paneles de laboratorio por motivo de consulta

**Versión:** 0.1 · 11-dic-2026 · **Estado:** 🔴 BORRADOR, pendiente de firma del director médico.
**Fuentes:** guía "Los 8 exámenes antes de los 40" (Dr. Lara, jul-2026); Protocolo GLP-1 v1 §2.2; motor PhenoAge (`biological_age.ts`, Levine 2018).
**Principio (de la guía):** *se piden los exámenes cuyo resultado cambia lo que vamos a hacer*. Los objetivos son de riesgo, no de rango de referencia.

---

## Panel A · Base de longevidad (todo miembro, en la valoración inicial)

| Examen | Por qué | Objetivo de riesgo (guía) | Repetir |
|---|---|---|---|
| ApoB | Partículas aterogénicas | <90 mg/dL sin otros factores | 2–3 años |
| Lp(a) | Riesgo CV heredado | <50 mg/dL o <125 nmol/L | Una vez en la vida |
| Perfil lipídico | Contexto de ApoB | — | Con ApoB |
| HbA1c | Glucemia de 3 meses | <5,7 % | 1–3 años |
| Glucosa en ayunas | PhenoAge + metabolismo | — | Con HbA1c |
| Insulina en ayunas | Resistencia a la insulina | <8 µU/mL | 1–3 años |
| ALT | Hígado graso | <30 ♂ / <25 ♀ | 1–2 años |
| TSH | Tiroides | 0,5–4,0 mUI/L | 2–3 años |
| Ferritina | Hierro (en ambos sentidos) | 30–200 ng/mL con PCR normal | 1–2 años |
| **Completan PhenoAge:** albúmina, fosfatasa alcalina, creatinina (+TFGe), PCR ultrasensible, hemograma (leucocitos, % linfocitos, VCM, ADE) | Edad biológica, función renal, inflamación | Ver la lectura del médico | Anual |
| Presión arterial (no es laboratorio) | Carga arterial | <120/80 en casa | 6 meses |

**Condiciones de la toma (la app las envía al paciente):** ayuno de 9 a 12 h, solo agua; sin alcohol las 48 h previas; sin entrenamiento intenso el día anterior; si cursa o viene de una infección, esperar 2–3 semanas (la ferritina y la PCR suben).

**PhenoAge en la app:** se calcula solo con los 9 biomarcadores completos, en las unidades del laboratorio colombiano (PCR en mg/L; la conversión a mg/dL es interna) y con validación de plausibilidad. Si falta uno, **no se calcula**: no se imputa.

## Panel B · Peso y composición / candidatura a GLP-1 (añade al A)

Según el Protocolo GLP-1 §2.2: perfil metabólico, **función renal y hepática**, **perfil tiroideo (TSH, T4L, T3)**, glucosa/HbA1c, **vitamina D, B12 y hierro**. A criterio médico: lipasa basal; perfil de embarazo si aplica.

## Panel C · Hormonal (añade al A; según sexo, edad y síntomas)

🔴 **Por definir con el director médico.** Se propone partir de las guías "Testosterona", "Hormonas de la mujer a los 40" y "Menopausia" de doctormiltonlara.com, con la condición de la toma (hora de la mañana para testosterona).

## Panel D · Control

Lo que estaba alterado más lo que exige el plan activo. En GLP-1: el monitoreo según TAS-P04.

## Reglas que la app hace cumplir

1. La orden la firma el médico; la app genera el PDF de la orden y la lista para el laboratorio aliado.
2. El resultado entra **estructurado** (valor + unidad + fecha + laboratorio) además del PDF. Sin estructura no hay tendencias ni PhenoAge.
3. **El paciente ve el resultado solo después de la lectura del médico**, o con un aviso explícito de "pendiente de lectura". Esto es una decisión del director médico; ver la pregunta 2.

## Preguntas para el director médico antes de firmar

1. ¿El Panel A completo es para todos, o se separa en un esencial y un ampliado por precio?
2. ¿El paciente ve sus resultados crudos antes de la lectura médica?
3. ¿Cuál es el laboratorio aliado? Hace falta para integrar el envío de resultados.
4. Definir el Panel C.
