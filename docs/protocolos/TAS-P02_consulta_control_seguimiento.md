# TAS-P02 · Consulta de control y seguimiento entre consultas

**Versión:** 0.1 · 11-dic-2026 · **Estado:** 🔴 BORRADOR, pendiente de firma del director médico.
**Fuentes:** Protocolo GLP-1 para pacientes v1 (§5 Monitoreo, §6 Alarmas), motor Elevia (`weight_trend`, `adjust`, `score`, `red_flags`), protocolo de escalamiento v2.

---

## 1. Dos ritmos

- **Entre consultas, en la app:** check-in semanal de 2 minutos. El motor calcula tendencias y alertas. El médico y el equipo lo ven en el tablero de seguimiento.
- **Consulta de control:** presencial o por telemedicina, con la frecuencia que fije el plan.

## 2. Frecuencia propuesta (la decide el médico en cada plan)

| Situación | Control médico | Check-in en la app |
|---|---|---|
| Inicio de GLP-1 o titulación | Cada 4 semanas | Semanal |
| GLP-1 estable | Cada 8–12 semanas | Semanal |
| Programa de composición corporal sin fármaco | Cada 6–8 semanas | Semanal |
| Longevidad / preventivo estable | Cada 3–6 meses | Quincenal |
| Después de nuevos laboratorios | Consulta de lectura (puede ser por telemedicina) | — |

## 3. Check-in semanal (app del paciente)

Peso (mismas condiciones) · cintura (cada 2–4 semanas) · fuerza en 2–3 ejercicios base (cada 2–4 semanas) · proteína diaria cumplida (sí/no/parcial) · adherencia a entrenamiento y nutrición (1–10) · energía, sueño, hambre y ánimo (1–10) · síntomas y efectos adversos (lista cerrada + texto) · si toma GLP-1: náusea, vómito, estreñimiento, dolor abdominal, mareo.

**El motor aplica las reglas firmadas de Elevia:**
- Tendencia EMA de peso. Si la báscula salta ≥1 kg en una semana, **no se sugiere ajuste**.
- **A quien no cumplió no se le recorta.**
- Con GLP-1 activo, **nunca hay déficit apilado**.
- Pérdida mayor de ~1 % del peso por semana de forma sostenida → alerta de "ritmo rápido" (riesgo de perder músculo; Protocolo GLP-1 §3).
- **Caída sostenida de la fuerza** → alerta (Protocolo GLP-1, "regla de oro").

El motor **sugiere**; el médico **decide**. Ningún ajuste del plan llega al paciente sin firma.

## 4. Señales de alarma en el check-in → escalamiento

| Señal (Protocolo GLP-1 §6 + escalamiento v2) | Nivel | Acción en la app |
|---|---|---|
| Dolor abdominal intenso irradiado a la espalda | **Urgente** | El paciente ve de inmediato: "acude a urgencias". Se avisa al médico. Acuse en ≤4 h |
| Vómito persistente o imposibilidad de hidratarse | **Urgente** | Igual |
| Dolor en hipocondrio derecho o ictericia | **Urgente** | Igual |
| Dolor torácico, disnea o síncope | **Urgente** | Igual |
| Atracones frecuentes o SCOFF ≥3 | **Urgente** | Contacto el mismo día |
| Hipoglucemia (si usa otros hipoglucemiantes) | Prioritario | ≤48 h |
| Mareo, debilidad o deshidratación | Prioritario | ≤48 h; educación de hidratación y electrolitos |
| Pérdida rápida de fuerza o masa | Prioritario | Revisar proteína, dosis y ritmo en el próximo control |
| Ánimo bajo persistente | Prioritario | Contacto humano |

Toda alerta queda con hora de detección, hora de acuse, quién la atendió y qué se hizo. **El SLA se mide.**

## 5. Estructura de la consulta de control

1. **Resumen automático** desde el último control: tendencia de peso y cintura, fuerza, adherencia, alertas y cómo se cerraron, laboratorios nuevos.
2. **Subjetivo:** cómo le fue, tolerancia y efectos adversos.
3. **Objetivo:** PA, peso, cintura y, en presencial, InBody y fuerza.
4. **Resultados:** lectura médica de los laboratorios. Si está el panel completo, PhenoAge con su lectura obligatoria. 🔴 La edad biológica **nunca** se muestra al paciente sin la lectura del médico.
5. **Análisis y decisión:**
   - continuar, ajustar o suspender;
   - si toma GLP-1, ¿la dosis sigue siendo la mínima efectiva? (decisión exclusiva del médico, ver TAS-P04);
   - fase del programa.
6. **Plan actualizado y firmado.** Se publica en la app.
7. **Próximo control** y siguientes laboratorios.

## 6. Preguntas para el director médico antes de firmar

1. Escala del check-in: se mantiene la de 1–10 con conversión a 1–5 (`scale10to5`), que es la pregunta M5 abierta en Elevia.
2. ¿Qué umbral de "ritmo rápido": >1 %/semana durante 2 semanas, o durante 3?
3. ¿Qué cuenta como "caída sostenida de fuerza": −10 % en 2 mediciones consecutivas?
4. Fuera del horario de atención, ¿quién recibe las urgentes? Hay que definir una guardia o un mensaje automático a urgencias.
