# Preguntas para el director médico (Dr. Milton Lara)

Ambigüedades clínicas que aparecieron al construir la app. **No se inventó la respuesta**: la app toma la opción más conservadora y la deja marcada hasta que el director médico decida. Las preguntas de §7 de cada protocolo (TAS-P01…P04) siguen abiertas además de estas.

| # | Fecha | Tema | Pregunta | Qué hace la app mientras tanto |
|---|---|---|---|---|
| Q1 | 11-dic-2026 | FINDRISC (P01 §4.9) | P01 dice "cálculo automático, el médico confirma", pero el artefacto `findrisc_score` del motor no está firmado y el motor **no computa** sin firma. ¿Se firma el artefacto (cortes 12/16, tabla original) antes de febrero? | Muestra "FINDRISC: pendiente de firma del artefacto" y no muestra puntaje. |
| Q2 | 11-dic-2026 | Resultados crudos (P03 pregunta 2) | ¿El paciente ve sus resultados crudos antes de la lectura médica? | **No.** La base solo le muestra un resultado si está dentro de una lectura firmada (`lab_results` → `lab_readings.status = 'firmado'`). |
| Q3 | 11-dic-2026 | Lectura con PhenoAge (P02 §5.4) | "Lectura obligatoria" ¿qué mínimo exige? | La base exige ≥20 caracteres y, si hay PhenoAge, que el texto mencione "edad biológica" o "PhenoAge". Es un mínimo formal, no un criterio clínico. |
| Q4 | 11-dic-2026 | MEN2 "no sé" (P04 §2) | Si el paciente no sabe si tiene antecedente familiar de CMT/MEN2, ¿qué basta para "descartarlo"? | La preconsulta lo marca como bandera bloqueante y la fórmula GLP-1 no se firma hasta que el médico marca "descartada". La app no define cómo se descarta. |
| Q5 | 11-dic-2026 | Panel C hormonal (P03) | Sin definir. | No se puede ordenar el Panel C (la base lo rechaza). Se pueden pedir analitos sueltos a criterio. |
| Q6 | 11-dic-2026 | Objetivos de la guía (P03) | ¿Se muestran al médico los "objetivos de riesgo" de la guía junto a cada valor? | Sí, como referencia de texto. La app no clasifica el valor (no hay semáforo). Al paciente no se le muestran. |
| Q7 | 11-dic-2026 | SLA de atracones (P02 §4) | "Contacto el mismo día": ¿qué SLA en horas? | Se trata como urgente con SLA de 4 h. |
| Q8 | 11-dic-2026 | Fuera de horario (P02 pregunta 4) | ¿Quién recibe las urgentes de noche y en fin de semana? | Al paciente se le dice siempre "urgencias / 123". La alerta espera en la cola del médico y su SLA corre. No hay guardia ni localizador. |
| Q9 | 11-dic-2026 | "Ritmo rápido" y "caída de fuerza" (P02 preguntas 2 y 3) | ¿>1 %/semana durante 2 o 3 semanas? ¿−10 % de fuerza en 2 mediciones? | El tablero de seguimiento los muestra como **señales para revisar** (no como alertas al paciente), con el corte más sensible: 2 semanas y −10 %. Se ajustan al firmar. |
| Q10 | 11-dic-2026 | Escala del check-in (P02 pregunta 1) | ¿1–10 con conversión a 1–5? | Se pregunta en 1–10, igual que el motor (`scale10to5` del artefacto de ajuste). |
| Q11 | 11-dic-2026 | Recuperación en la sede (sitio público) | ¿Contraste, crio, luz roja y masaje requieren valoración médica previa para todos, o basta un tamizaje de contraindicaciones (cardiovascular, Raynaud, embarazo…)? | El sitio dice que **sí** se requiere valoración antes de usar la sede. Nada de la sede se agenda directo. |
| Q12 | 11-dic-2026 | Frecuencia de contraste y crio en membresía Club | ¿Hay frecuencia máxima por semana? ¿La fija el plan de cada paciente? | El comparador dice "dentro de tu plan" (lo fija el plan firmado). No se usa la palabra "ilimitado". |
| Q13 | 11-dic-2026 | Primera visita a la sede | ¿Qué orden y qué modalidades lleva el recorrido de primera visita? ¿Hay contraindicaciones de secuencia (p. ej., frío después de luz roja)? | El sitio muestra recibimiento → contraste → luz roja → masaje, con la nota "el orden y lo que incluye lo define tu plan firmado". |
