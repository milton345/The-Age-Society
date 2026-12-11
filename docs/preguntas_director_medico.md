# Preguntas para el director médico (Dr. Milton Lara)

Ambigüedades clínicas que aparecieron al construir la app. **No se inventó la respuesta**: la app toma la opción más conservadora y la deja marcada hasta que el director médico decida. Las preguntas de §7 de cada protocolo (TAS-P01…P04) siguen abiertas además de estas.

| # | Fecha | Tema | Pregunta | Qué hace la app mientras tanto |
|---|---|---|---|---|
| Q1 | 11-dic-2026 | FINDRISC (P01 §4.9) | P01 dice "cálculo automático, el médico confirma", pero el artefacto `findrisc_score` del motor no está firmado y el motor **no computa** sin firma. ¿Se firma el artefacto (cortes 12/16, tabla original) antes de febrero? | Muestra "FINDRISC: pendiente de firma del artefacto" y no muestra puntaje. |
