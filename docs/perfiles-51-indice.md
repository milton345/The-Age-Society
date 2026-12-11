# Índice de los 51 perfiles de septiembre (P-H01 a P-H21, P-M01 a P-M23, P-T01 a P-T07)

**Generado el 11-dic-2026** a partir del banco de `milton-pro`, carpeta `Centro-Longevidad/`. Es
un índice de consulta para mapear estos 51 contra los 93 perfiles nuevos, que **los complementan
y no los reemplazan**. No es doctrina ni cambia ningún perfil: la fuente sigue siendo cada JSON.

## De dónde sale cada columna

- **ID y nombre:** campo `id` y `nombre_clinico` de cada `Centro-Longevidad/perfiles/P-*.json`.
- **Criterio de entrada:** el renglón de `Centro-Longevidad/perfiles/_LISTA-PERFILES.md` (contrato
  del 21-sep-2026). Es el resumen; la regla exacta que evalúa el motor está en
  `criterios_inclusion` de cada JSON, con los IDs de pregunta del catálogo (T1-02, R-08, HC-33…).
- **Ruta del clasificador:** lo que hace `Centro-Longevidad/motor/src/clasificador.ts` con el
  perfil:
  1. el **nivel de prioridad** (`nivel_prioridad`). Cuando un paciente encaja en varios, gana el de
     menor nivel; empate, más criterios cumplidos; después los siete desempates fijados a mano
     (`motor/src/desempates.ts`) y por último el orden de ID;
  2. el resultado real de correr `node motor casos` el 11-dic-2026 sobre el paciente sintético de
     ese perfil (`motor/test/casos/caso-P-XNN-*.json`): a qué perfil lo asigna el clasificador y qué
     otros perfiles «también encajan». **66 casos, 66 pasan, 0 en rojo; 51 perfiles y 13 servicios
     cargados;**
  3. en los niveles 1 a 4, de qué perfiles de nivel 5 **hereda** la estructura de entrenamiento y
     nutrición (`hereda_de`).

| Nivel | Qué es |
|---|---|
| 0 | No es perfil: alerta grave. Desde la firma del 22-sep-2026 (D2) el plan sale igual, marcado para lectura médica |
| 1 | Ruta médica con perfil propio |
| 2 | Situación clínica confirmada que cambia el plan de fondo |
| 3 | Fármaco o estado que cambia la base calórica |
| 4 | Función o contexto que reordena el plan |
| 5 | Perfil por objetivo y etapa |

Todos los JSON tienen `estado: "borrador"` en el campo; la doctrina que los sustenta se firmó el
22 y el 23-sep-2026.

## Los 51 perfiles

| ID | Nombre | Criterio de entrada | Ruta del clasificador |
|---|---|---|---|
| P-H01 | Hombre 18 a 34, principiante, normopeso, quiere músculo | T1-02 Hombre · edad 18 a 34 · IMC 18,5 a 24,9 · T10-01 sin pesas o menos de 1 año · objetivo (T2-01) músculo | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-H01** |
| P-H02 | Hombre 18 a 34, entrenado, estancado en músculo | Pesas 2 años o más · progreso detenido 3 meses o más · objetivo músculo | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-H02** |
| P-H03 | Hombre 18 a 34, delgado con grasa, recomposición | IMC normal con cintura en o sobre el umbral (BM-14) o grasa alta · poco o ningún entrenamiento de fuerza | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-H03** |
| P-H04 | Hombre 18 a 34, sobrepeso u obesidad clase I, quiere perder grasa | IMC 25 a 34,9 · objetivo perder grasa | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-H04** |
| P-H05 | Hombre con obesidad clase II o más, cualquier edad (ruta médica) | IMC 35 o más | Nivel 1 · ruta médica con perfil propio · caso sintético → **P-H05** (también encaja: P-H07) · hereda de P-H04, P-H07, P-H14, P-H17 |
| P-H06 | Hombre 18 a 34, deportista amateur con evento | Vía P o T10-01 deporte · evento con fecha o marca | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-H06** |
| P-H07 | Hombre 35 a 49, grasa abdominal y estrés laboral, metabólico incipiente | Cintura en o sobre el umbral o IMC 25 a 34,9 · estrés o sueño alterado (T6) · sin diabetes ni hipertensión diagnosticadas | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-H07** |
| P-H08 | Hombre 35 a 49, descondicionado que vuelve a entrenar | T10-01 no entrena o menos de 6 meses · años sin entrenar | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-H08** |
| P-H09 | Hombre 35 a 49, entrenado, músculo y longevidad | Pesas 2 años o más · sin situación clínica | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-H09** |
| P-H10 | Hombre 35 a 64, prediabetes o diabetes tipo 2 sin insulina ni sulfonilureas | T3-01 diabetes o prediabetes · T4-01 sin insulina ni sulfonilureas (con ellas es bloqueante) | Nivel 2 · situación clínica confirmada que cambia el plan de fondo · caso sintético → **P-H10** (también encaja: P-H13) · hereda de P-H07, P-H09, P-H14, P-H13 |
| P-H11 | Hombre 35 a 49, dislipidemia, ApoB alto o Lp(a) alta | T3-01 colesterol · o laboratorio con ApoB o LDL alto · o T5-01 evento familiar precoz | Nivel 2 · situación clínica confirmada que cambia el plan de fondo · caso sintético → **P-H11** · hereda de P-H09, P-H08, P-H07 |
| P-H12 | Hombre 18 a 64, en GLP-1 (semaglutida, tirzepatida o liraglutida en curso) | R-08 semaglutida, tirzepatida o liraglutida en curso | Nivel 3 · fármaco o estado que cambia la base calórica · caso sintético → **P-H12** (también encaja: P-H07) · hereda de P-H04, P-H07, P-H14, P-H08 |
| P-H13 | Hombre 50 a 64, activo, longevidad | Edad 50 a 64 · entrena · sin situación clínica | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-H13** |
| P-H14 | Hombre 50 a 64, sedentario con sobrepeso, metabólico | No entrena · IMC 25 a 34,9 o cintura en o sobre el umbral | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-H14** |
| P-H15 | Hombre con hipogonadismo confirmado (puerta 2 del §9.6) | H-01 hombre · bioquímica alterada confirmada en dos mediciones con causas secundarias descartadas · o ya en terapia | Nivel 2 · situación clínica confirmada que cambia el plan de fondo · caso sintético → **P-H15** · hereda de P-H01, P-H02, P-H04, P-H07, P-H08, P-H09, P-H13, P-H14, P-H17 |
| P-H16 | Hombre 50 a 64, deportista máster con evento con fecha o marca | Vía P · edad 50 a 64 | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-H16** (también encaja: P-H13) |
| P-H17 | Hombre 65 o más, funcional (sarcopenia, caídas) | Edad 65 o más · sin enfermedad crónica que mande | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-H17** |
| P-H18 | Hombre 65 o más, con enfermedad crónica controlada (diabetes tipo 2 sin insulina, hipertensión o cardiopatía estable con aval del tratante) | Edad 65 o más · T3-01 diabetes tipo 2, hipertensión o cardiopatía estable con aval del tratante | Nivel 2 · situación clínica confirmada que cambia el plan de fondo · caso sintético → **P-H18** (también encaja: P-T05, P-H17) · hereda de P-H17 |
| P-H19 | Hombre con anabólicos o péptidos previos (puerta 2 del §9.6) | T4-04 no vacío | Nivel 2 · situación clínica confirmada que cambia el plan de fondo · caso sintético → **P-H19** · hereda de P-H02, P-H09, P-H13, P-H16, P-H08 |
| P-H20 | Hombre con dolor crónico o lesión que limita la progresión | T10-04 dolor que aparece con el movimiento y limita · o lesión declarada | Nivel 4 · función o contexto que reordena el plan · caso sintético → **P-H20** · hereda de P-H01, P-H02, P-H03, P-H04, P-H06, P-H07, P-H08, P-H09, P-H13, P-H14, P-H16, P-H17 |
| P-H21 | Hombre 18 a 49, años de dietas, reset metabólico (suelo bajo) | R-05 no vacío o historia de restricción sostenida · sin diabetes ni GLP-1 en curso | Nivel 3 · fármaco o estado que cambia la base calórica · caso sintético → **P-H21** (también encaja: P-H07) · hereda de P-H01, P-H03, P-H04, P-H07, P-H08, P-H09 |
| P-M01 | Mujer 18 a 34, sobrepeso u obesidad clase I, quiere perder grasa | T1-02 Mujer · edad 18 a 34 · IMC 25 a 34,9 · objetivo perder grasa | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-M01** |
| P-M02 | Mujer 18 a 34, normopeso, quiere fuerza y músculo | IMC 18,5 a 24,9 · objetivo fuerza o músculo | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-M02** |
| P-M03 | Mujer 18 a 34, delgada con grasa, recomposición | IMC normal con cintura en o sobre el umbral o grasa alta · poco entrenamiento de fuerza | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-M03** |
| P-M04 | Mujer 18 a 44, años de dietas, reset metabólico (suelo bajo, posible amenorrea) | R-05 no vacío o historia de restricción sostenida · ciclo irregular o ausente posible (H-15 si aplica) | Nivel 3 · fármaco o estado que cambia la base calórica · caso sintético → **P-M04** · hereda de P-M02, P-M11 |
| P-M05 | Mujer con obesidad clase II o más, cualquier edad (ruta médica) | IMC 35 o más | Nivel 1 · ruta médica con perfil propio · caso sintético → **P-M05** (también encaja: P-M10) · hereda de P-M01, P-M09 |
| P-M06 | Mujer 18 a 34, deportista amateur con evento | Vía P o T10-01 deporte · evento con fecha o marca | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-M06** |
| P-M07 | Mujer 18 a 44 con SOP o resistencia a la insulina diagnosticada | T3-01 SOP o resistencia a la insulina · o laboratorio compatible confirmado | Nivel 2 · situación clínica confirmada que cambia el plan de fondo · caso sintético → **P-M07** (también encaja: P-M01) · hereda de P-M01, P-M03, P-M09 |
| P-M08 | Mujer posparto (hasta 12 meses), venta cero | Bloque condicional de embarazos y posparto del formulario · parto en los últimos 12 meses | Nivel 1 · ruta médica con perfil propio · caso sintético → **P-M08** (también encaja: P-M01) · hereda de P-M10 |
| P-M09 | Mujer 35 a 44, fatiga, sueño malo y grasa abdominal | Edad 35 a 44 · cintura en o sobre el umbral · sueño o energía alterados (T6) · sin situación clínica | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-M09** |
| P-M10 | Mujer 35 a 44, descondicionada que vuelve a entrenar | T10-01 no entrena o menos de 6 meses | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-M10** |
| P-M11 | Mujer 35 a 44, entrenada, músculo y longevidad | Pesas 2 años o más · sin situación clínica | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-M11** |
| P-M12 | Mujer 18 a 64, en GLP-1 (semaglutida, tirzepatida o liraglutida en curso) | R-08 semaglutida, tirzepatida o liraglutida en curso | Nivel 3 · fármaco o estado que cambia la base calórica · caso sintético → **P-M12** (también encaja: P-M10) · hereda de P-M01, P-M09, P-M10, P-M15, P-M16 |
| P-M13 | Mujer con hipotiroidismo diagnosticado o eje tiroideo por estudiar (puerta 2 del área 5) | H-01 tiroides · T3-01 tiroides · o TSH alterada en laboratorio | Nivel 2 · situación clínica confirmada que cambia el plan de fondo · caso sintético → **P-M13** · hereda de P-M01, P-M09, P-M10, P-M11, P-M16, P-M19 |
| P-M14 | Mujer perimenopáusica con síntomas (vasomotores, sueño, ánimo) que cuestan la vida diaria: entra directo al área 5 | Edad 40 a 55 · H-15 ciclo irregular o ausente menos de 12 meses · síntomas que cuestan la vida diaria | Nivel 2 · situación clínica confirmada que cambia el plan de fondo · caso sintético → **P-M14** · hereda de P-M15, P-M10, P-M11 |
| P-M15 | Mujer perimenopáusica con cambio de composición corporal, sin síntomas vasomotores | Edad 40 a 55 · H-15 ciclo irregular · sin síntomas vasomotores · objetivo composición | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-M15** |
| P-M16 | Mujer posmenopáusica sin terapia hormonal, longevidad: hueso, músculo y riesgo cardiometabólico | H-15 sin ciclo 12 meses o más · sin terapia hormonal | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-M16** |
| P-M17 | Mujer posmenopáusica con terapia hormonal en curso: coordinación y seguimiento | T4-01 estrógenos o progesterona · H-15 posmenopausia | Nivel 2 · situación clínica confirmada que cambia el plan de fondo · caso sintético → **P-M17** · hereda de P-M16, P-M19, P-M21 |
| P-M18 | Mujer 35 a 64, prediabetes o diabetes tipo 2 sin insulina ni sulfonilureas | T3-01 diabetes o prediabetes · T4-01 sin insulina ni sulfonilureas | Nivel 2 · situación clínica confirmada que cambia el plan de fondo · caso sintético → **P-M18** · hereda de P-M09, P-M10, P-M11, P-M15, P-M16 |
| P-M19 | Mujer 65 o más, funcional: sarcopenia, caídas y osteoporosis | Edad 65 o más | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-M19** |
| P-M20 | Mujer con dolor crónico o lesión que limita la progresión de carga | T10-04 dolor que aparece con el movimiento y limita · o lesión declarada | Nivel 4 · función o contexto que reordena el plan · caso sintético → **P-M20** · hereda de P-M01, P-M02, P-M03, P-M06, P-M09, P-M10, P-M11, P-M15, P-M16, P-M19, P-M21 |
| P-M21 | Mujer 45 a 64, deportista máster con evento o marca | Vía P · edad 45 a 64 | Nivel 5 · perfil por objetivo y etapa · caso sintético → **P-M21** |
| P-M22 | Mujer 65 o más, con enfermedad crónica controlada (diabetes tipo 2 sin insulina, hipertensión tratada o cardiopatía estable con aval del tratante) | Edad 65 o más · T3-01 diabetes tipo 2, hipertensión o cardiopatía estable con aval del tratante | Nivel 2 · situación clínica confirmada que cambia el plan de fondo · caso sintético → **P-M22** (también encaja: P-T05, P-M19) · hereda de P-M19 |
| P-M23 | Mujer 35 a 64, dislipidemia, ApoB alto o Lp(a) alta | T3-01 colesterol · o laboratorio con ApoB o LDL alto · o T5-01 evento familiar precoz | Nivel 2 · situación clínica confirmada que cambia el plan de fondo · caso sintético → **P-M23** · hereda de P-M09, P-M10, P-M11, P-M15, P-M16 |
| P-T01 | Saliendo de GLP-1 (suspendido hace menos de 6 meses) | R-08 usó y suspendió · fecha de suspensión menor a 6 meses | Nivel 3 · fármaco o estado que cambia la base calórica · caso sintético → **P-T01** (también encaja: P-H07) · hereda de P-H04, P-H07, P-H14, P-H17, P-H08, P-M01, P-M09, P-M15, P-M16, P-M19, P-M10 |
| P-T02 | Alta demanda cognitiva, burnout y sueño roto (cortisol desregulado) | Sueño menor a 6 h o irregular · estrés alto · señales SU-18 y SU-19 · sin patología que mande | Nivel 4 · función o contexto que reordena el plan · caso sintético → **P-T02** (también encaja: P-H09) · hereda de P-H01, P-H04, P-H07, P-H08, P-H09, P-H13, P-H14, P-H17, P-M01, P-M02, P-M09, P-M10, P-M11, P-M15, P-M16, P-M19 |
| P-T03 | Apnea del sueño sospechada o diagnosticada | T6-03 ronquido o pausas · o diagnóstico declarado | Nivel 2 · situación clínica confirmada que cambia el plan de fondo · caso sintético → **P-T03** (también encaja: P-H07) · hereda de P-H04, P-H07, P-H08, P-H13, P-H14, P-H17, P-M01, P-M09, P-M10, P-M15, P-M16, P-M19 |
| P-T04 | Hígado graso metabólico (MASLD) diagnosticado | T3-01 hígado graso · o ecografía declarada | Nivel 2 · situación clínica confirmada que cambia el plan de fondo · caso sintético → **P-T04** · hereda de P-H04, P-H07, P-H08, P-H13, P-H14, P-H17, P-M01, P-M09, P-M10, P-M15, P-M16, P-M19 |
| P-T05 | Hipertensión arterial diagnosticada o hallada, cualquier objetivo | T3-01 hipertensión · o presión en consulta 140/90 o más confirmada | Nivel 2 · situación clínica confirmada que cambia el plan de fondo · caso sintético → **P-T05** · hereda de P-H01, P-H04, P-H07, P-H08, P-H09, P-H13, P-H14, P-H16, P-M01, P-M02, P-M09, P-M10, P-M11, P-M15, P-M16, P-M19, P-M21 |
| P-T06 | Turno nocturno u horarios rotativos | T1-04b o T1-06c: trabaja de noche o el horario cambia cada día | Nivel 4 · función o contexto que reordena el plan · caso sintético → **P-T06** (también encaja: P-H01) · hereda de P-H01, P-H02, P-H04, P-H06, P-H07, P-H08, P-H09, P-H13, P-H14, P-H16, P-H17, P-M01, P-M02, P-M06, P-M09, P-M10, P-M11, P-M15, P-M16, P-M19, P-M21 |
| P-T07 | Cirugía bariátrica previa (ruta médica con perfil) | T3-01 o antecedente quirúrgico declarado | Nivel 1 · ruta médica con perfil propio · caso sintético → **P-T07** · hereda de P-H04, P-H07, P-H08, P-H14, P-H17, P-M01, P-M09, P-M10, P-M15, P-M19 |

**Ojo con P-M12:** el renglón de la lista dice «R-08 … en curso», pero R-08 pregunta «¿has
usado?». En la pasada de cierre del 21-sep el JSON se corrigió para exigir el fármaco **activo**;
desde entonces P-M12 (en GLP-1) y P-T01 (saliendo de GLP-1) son mutuamente excluyentes.

## Casos de empate, composición y alerta que corre el clasificador

Además de un caso por perfil, el motor prueba estas rutas cruzadas. Sirven para ver cómo se
reparten los perfiles cuando un paciente encaja en varios.

| Situación | Asignado | También encaja |
|---|---|---|
| Testosterona alterada y anabólicos previos | P-H19 (gana a P-H15, desempate fijado) | P-H15, P-H09, P-H07 |
| SOP y diabetes tipo 2 a la vez | P-M18 (gana a P-M07, desempate fijado) | P-M07 |
| Hombre 40, IMC 37,6 y bypass hace 60 meses | P-T07 (gana a P-H05, desempate fijado) | P-H05, P-H07 |
| Turnos rotativos y estrés 9 | P-T06 (gana a P-T02, desempate fijado) | P-T02, P-H01 |
| GLP-1 en curso | P-M12; P-T01 ya no encaja | P-M10 |
| Composición GLP-1: gana P-M18 pero encaja P-M12 | P-M18, con el déficit apagado y la proteína arriba | P-M12 |
| Hombre 42 de P-H07 con presión 148/94 en consulta | P-T05 (ruteo por seguridad, sin bloquear) | P-H07 |
| Alerta: enfermedad del corazón sin aval (HC-39 vacío) | P-H17, con alerta grave | |
| Alerta: diabetes tipo 1 | P-H14, con alerta grave y plan adaptado | |
| Alerta: embarazo o búsqueda (T3-06) | P-M01, con alerta grave y plan adaptado | |
| Alerta: diabetes con insulina (T4-01) | P-H14, con alerta grave | |
| Alerta: menor de 18 | ningún perfil, alerta grave y sin plan | |
| Alerta: ítem 9 del PHQ-9 positivo (HC-30a) | P-T02, con alerta grave | P-H09 |
| Alerta: síntomas cardiovasculares al esfuerzo (HC-36) | P-H07, con alerta grave | |
| Alerta: dos casillas duras de R-07 | P-H04, con alerta grave y plan adaptado | |

## Anexo · ante qué perfiles cede cada uno, y su archivo

`criterios_exclusion.perfiles_que_ganan` de cada JSON: si el paciente encaja también en uno de
estos, ese pasa por delante y este queda en «también encaja» (el médico ve todos).

| ID | Cede ante | Archivo fuente |
|---|---|---|
| P-H01 | P-T07, P-H05, P-H10, P-H11, P-H12, P-H15, P-H19, P-H20, P-T02, P-T03, P-T04, P-T05, P-T06, P-H03 | `Centro-Longevidad/perfiles/P-H01-hombre-18-34-principiante-musculo.json` |
| P-H02 | P-T07, P-H05, P-H10, P-H11, P-H12, P-H15, P-H19, P-H20, P-T02, P-T03, P-T04, P-T05, P-T06 | `Centro-Longevidad/perfiles/P-H02-hombre-18-34-entrenado-estancado-musculo.json` |
| P-H03 | P-T07, P-H10, P-H11, P-H12, P-H15, P-H19, P-H20, P-T02, P-T03, P-T04, P-T05, P-T06 | `Centro-Longevidad/perfiles/P-H03-hombre-18-34-delgado-con-grasa-recomposicion.json` |
| P-H04 | P-T07, P-H05, P-H10, P-H11, P-H12, P-H15, P-H19, P-H20, P-T02, P-T03, P-T04, P-T05, P-T06 | `Centro-Longevidad/perfiles/P-H04-hombre-18-34-sobrepeso-perder-grasa.json` |
| P-H05 | P-T07 | `Centro-Longevidad/perfiles/P-H05-hombre-obesidad-clase-2-ruta-medica.json` |
| P-H06 | P-T07, P-H05, P-H10, P-H11, P-H12, P-H15, P-H19, P-H20, P-T02, P-T03, P-T04, P-T05, P-T06 | `Centro-Longevidad/perfiles/P-H06-hombre-18-34-deportista-amateur-evento.json` |
| P-H07 | P-T07, P-H05, P-H10, P-H11, P-H12, P-H15, P-H19, P-H20, P-T02, P-T03, P-T04, P-T05, P-T06, P-H09 | `Centro-Longevidad/perfiles/P-H07-hombre-35-49-grasa-abdominal-estres-metabolico.json` |
| P-H08 | P-T07, P-H10, P-H11, P-H12, P-H15, P-H19, P-H20, P-T02, P-T03, P-T04, P-T05, P-T06, P-H07 | `Centro-Longevidad/perfiles/P-H08-hombre-35-49-descondicionado-vuelve-a-entrenar.json` |
| P-H09 | P-T07, P-H05, P-H10, P-H11, P-H12, P-H15, P-H19, P-H20, P-T02, P-T03, P-T04, P-T05, P-T06, P-H07 | `Centro-Longevidad/perfiles/P-H09-hombre-35-49-entrenado-musculo-longevidad.json` |
| P-H10 | P-T07, P-H05 | `Centro-Longevidad/perfiles/P-H10-hombre-35-64-prediabetes-diabetes-tipo-2-sin-insulina.json` |
| P-H11 | P-H05, P-T07, P-T05 | `Centro-Longevidad/perfiles/P-H11-dislipidemia-apob-lpa.json` |
| P-H12 | P-H05, P-T07, P-H10, P-T05, P-T04, P-T03, P-H11, P-H19 | `Centro-Longevidad/perfiles/P-H12-en-glp1.json` |
| P-H13 | P-H05, P-T07, P-H10, P-T05, P-T04, P-T03, P-H19, P-H15, P-H12, P-T01, P-H20, P-T02, P-T06, P-H16 | `Centro-Longevidad/perfiles/P-H13-50-64-activo-longevidad.json` |
| P-H14 | P-H05, P-T07, P-H10, P-T05, P-T04, P-T03, P-H19, P-H15, P-H12, P-T01, P-H20, P-T02, P-T06 | `Centro-Longevidad/perfiles/P-H14-50-64-sedentario-metabolico.json` |
| P-H15 | P-H05, P-T07, P-T05, P-H19 | `Centro-Longevidad/perfiles/P-H15-hipogonadismo-confirmado.json` |
| P-H16 | P-H05, P-T07, P-H10, P-T05, P-T04, P-T03, P-H19, P-H15, P-H12, P-T01, P-H20, P-T02, P-T06 | `Centro-Longevidad/perfiles/P-H16-50-64-deportista-master.json` |
| P-H17 | P-H05, P-T07, P-T05, P-H18, P-T04, P-T03, P-H19, P-H15, P-T01, P-H20, P-T06 | `Centro-Longevidad/perfiles/P-H17-65-mas-funcional.json` |
| P-H18 | P-H05, P-T07, P-T05 | `Centro-Longevidad/perfiles/P-H18-65-mas-cronica-controlada.json` |
| P-H19 | P-H05, P-T07, P-T05 | `Centro-Longevidad/perfiles/P-H19-anabolicos-peptidos-previos.json` |
| P-H20 | P-H05, P-T07, P-H10, P-H11, P-H15, P-H18, P-H19, P-T03, P-T04, P-T05, P-H12, P-T01 | `Centro-Longevidad/perfiles/P-H20-dolor-cronico-limita.json` |
| P-H21 | P-T07, P-H05, P-H10, P-H11, P-H15, P-H19, P-T03, P-T04, P-T05, P-H12, P-T01 | `Centro-Longevidad/perfiles/P-H21-hombre-anos-de-dietas-reset-metabolico.json` |
| P-M01 | P-M08, P-M05, P-T07, P-M07, P-M13, P-M18, P-T03, P-T04, P-T05, P-M17, P-M12, P-T01, P-M04, P-M20, P-T02, P-T06 | `Centro-Longevidad/perfiles/P-M01-mujer-18-34-sobrepeso-perder-grasa.json` |
| P-M02 | P-M08, P-M05, P-T07, P-M07, P-M13, P-M18, P-T03, P-T04, P-T05, P-M17, P-M12, P-T01, P-M04, P-M20, P-T02, P-T06 | `Centro-Longevidad/perfiles/P-M02-mujer-18-34-normopeso-fuerza-musculo.json` |
| P-M03 | P-M08, P-M05, P-T07, P-M07, P-M13, P-M18, P-T03, P-T04, P-T05, P-M17, P-M12, P-T01, P-M04, P-M20, P-T02, P-T06 | `Centro-Longevidad/perfiles/P-M03-mujer-18-34-delgada-con-grasa-recomposicion.json` |
| P-M04 | P-M08, P-M05, P-T07, P-M07, P-M13, P-M18, P-T03, P-T04, P-T05, P-M14, P-M17 | `Centro-Longevidad/perfiles/P-M04-mujer-anos-de-dietas-reset-metabolico.json` |
| P-M05 | P-M08, P-T07 | `Centro-Longevidad/perfiles/P-M05-mujer-obesidad-clase-2-ruta-medica.json` |
| P-M06 | P-M08, P-M05, P-T07, P-M07, P-M13, P-M18, P-T03, P-T04, P-T05, P-M17, P-M12, P-T01, P-M04, P-M20, P-T02, P-T06 | `Centro-Longevidad/perfiles/P-M06-mujer-18-34-deportista-amateur-evento.json` |
| P-M07 | P-M08, P-M05, P-T07 | `Centro-Longevidad/perfiles/P-M07-mujer-sop-resistencia-insulina.json` |
| P-M08 | P-M05, P-T07 | `Centro-Longevidad/perfiles/P-M08-mujer-posparto-venta-cero.json` |
| P-M09 | P-M08, P-M05, P-T07, P-M07, P-M13, P-M18, P-T03, P-T04, P-T05, P-M14, P-M17, P-M12, P-T01, P-M04, P-M20, P-T02, P-T06 | `Centro-Longevidad/perfiles/P-M09-mujer-35-44-fatiga-sueno-grasa-abdominal.json` |
| P-M10 | P-M08, P-M05, P-T07, P-M07, P-M13, P-M18, P-T03, P-T04, P-T05, P-M14, P-M17, P-M12, P-T01, P-M04, P-M20, P-T02, P-T06 | `Centro-Longevidad/perfiles/P-M10-mujer-35-44-descondicionada-vuelve-a-entrenar.json` |
| P-M11 | P-M08, P-M05, P-T07, P-M07, P-M13, P-M18, P-T03, P-T04, P-T05, P-M14, P-M17, P-M12, P-T01, P-M04, P-M20, P-T02, P-T06 | `Centro-Longevidad/perfiles/P-M11-mujer-35-44-entrenada-musculo-longevidad.json` |
| P-M12 | P-M05, P-M08, P-T07, P-M07, P-M13, P-M14, P-M17, P-M18, P-T03, P-T04, P-T05 | `Centro-Longevidad/perfiles/P-M12-mujer-en-glp1.json` |
| P-M13 | P-M05, P-M08, P-T07 | `Centro-Longevidad/perfiles/P-M13-mujer-eje-tiroideo.json` |
| P-M14 | P-M05, P-M08, P-T07 | `Centro-Longevidad/perfiles/P-M14-mujer-perimenopausia-con-sintomas.json` |
| P-M15 | P-M05, P-M08, P-T07, P-M07, P-M13, P-M14, P-M17, P-M18, P-T03, P-T04, P-T05, P-M04, P-M12, P-T01, P-M20, P-T02, P-T06 | `Centro-Longevidad/perfiles/P-M15-mujer-perimenopausia-composicion.json` |
| P-M16 | P-M05, P-M08, P-T07, P-M07, P-M13, P-M17, P-M18, P-T03, P-T04, P-T05, P-M04, P-M12, P-T01, P-M20, P-T02, P-T06 | `Centro-Longevidad/perfiles/P-M16-mujer-posmenopausia-longevidad.json` |
| P-M17 | P-M05, P-M08, P-T07 | `Centro-Longevidad/perfiles/P-M17-mujer-posmenopausia-terapia-hormonal.json` |
| P-M18 | P-M05, P-M08, P-T07 | `Centro-Longevidad/perfiles/P-M18-mujer-prediabetes-diabetes-2.json` |
| P-M19 | P-M05, P-M08, P-T07, P-M13, P-M17, P-T03, P-T04, P-T05, P-T01, P-M20, P-T02, P-T06 | `Centro-Longevidad/perfiles/P-M19-mujer-65-funcional.json` |
| P-M20 | P-M05, P-M08, P-T07, P-M07, P-M13, P-M14, P-M17, P-M18, P-T03, P-T04, P-T05, P-M04, P-M12, P-T01 | `Centro-Longevidad/perfiles/P-M20-mujer-dolor-que-limita.json` |
| P-M21 | P-M05, P-M08, P-T07, P-M13, P-M14, P-M17, P-M18, P-T03, P-T04, P-T05, P-M12, P-T01, P-M20, P-T02, P-T06 | `Centro-Longevidad/perfiles/P-M21-mujer-deportista-master.json` |
| P-M22 | P-M05, P-M08, P-T07 | `Centro-Longevidad/perfiles/P-M22-mujer-65-cronica-controlada.json` |
| P-M23 | P-M05, P-M08, P-T07 | `Centro-Longevidad/perfiles/P-M23-mujer-dislipidemia-apob-lpa.json` |
| P-T01 | P-H12, P-M12, P-H05, P-M05, P-T07, P-M08, P-T05, P-T04, P-T03, P-H10, P-M18 | `Centro-Longevidad/perfiles/P-T01-saliendo-de-glp1.json` |
| P-T02 | P-M08, P-T03, P-T05, P-M14, P-M13, P-T06, P-H20, P-M20 | `Centro-Longevidad/perfiles/P-T02-burnout-y-sueno-roto.json` |
| P-T03 | P-H05, P-M05, P-T07, P-M08, P-T05, P-H10, P-M18 | `Centro-Longevidad/perfiles/P-T03-apnea-del-sueno.json` |
| P-T04 | P-H05, P-M05, P-T07, P-M08, P-H10, P-M18, P-T05, P-T03 | `Centro-Longevidad/perfiles/P-T04-higado-graso-metabolico.json` |
| P-T05 | P-H05, P-M05, P-T07, P-M08, P-H18, P-H10, P-M18, P-T04, P-T03 | `Centro-Longevidad/perfiles/P-T05-hipertension-arterial.json` |
| P-T06 | P-H05, P-M05, P-T07, P-M08, P-T03, P-T05, P-T04, P-T01, P-T02, P-H20, P-M20 | `Centro-Longevidad/perfiles/P-T06-turno-nocturno.json` |
| P-T07 | P-H05, P-M05, P-M08 | `Centro-Longevidad/perfiles/P-T07-cirugia-bariatrica-previa.json` |
