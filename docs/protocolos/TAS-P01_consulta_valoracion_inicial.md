# TAS-P01 · Consulta de valoración inicial

**Versión:** 0.1 · 11-dic-2026 · **Estado:** 🔴 BORRADOR, pendiente de firma del director médico (Dr. Milton Lara).
**Fuentes:** Protocolo GLP-1 para pacientes v1 (Dr. Lara), guía "Los 8 exámenes antes de los 40", motor Elevia (intake v3, SCOFF, FINDRISC, cintura PURE, red flags), Plan Centro de Longevidad (06-nov-2026).
**Regla de versión:** si cambia una pregunta, un umbral o un paso después de la firma, sube la versión y la firma anterior deja de cubrirlo. Es la misma regla que `clinical_approval.ts` en Elevia.

---

## 1. Propósito

Toda relación con The Age Society empieza aquí: *"Se entra por una consulta de valoración. De ella sale un perfil que decide qué es indicación clínica y qué es bienestar"* (Plan Centro, §1). Esta consulta produce cuatro cosas:

1. Una **historia clínica** completa y firmada.
2. Una **estratificación de riesgo** con instrumentos validados.
3. Las **órdenes de laboratorio** del panel que corresponda al motivo (ver TAS-P03).
4. Un **perfil del miembro** que separa:
   - **indicación clínica** (lo que solo se hace con orden médica: sueros, hiperbárica, Thermage, GLP-1);
   - **bienestar** (lo que puede usar libremente: contraste, crio, luz roja, masaje, compresión);
   - **no apto**: servicios contraindicados para esta persona.

## 2. Modalidad

| | Presencial (sede Medellín, apertura estimada en el 1.er trimestre de 2028) | Telemedicina (puede arrancar antes de la sede) |
|---|---|---|
| Signos vitales | Medidos en el consultorio | Presión arterial con tensiómetro de brazo validado en casa (protocolo de 3 tomas); peso en ayunas; cintura con instrucciones en video |
| Composición y función | InBody, dinamómetro, batería funcional | Diferidas a la primera visita presencial o a un aliado |
| Examen físico | Completo | Limitado e inspección por video. **Se deja constancia del límite** |

**Pasa a presencial** (o a un aliado presencial) cuando:
- la PA en casa es ≥160/100;
- hay síntomas cardiovasculares o neurológicos;
- se necesita un examen físico dirigido;
- se planea un procedimiento médico (sueros, hiperbárica, Thermage).

🔴 *Requiere validación externa:* la habilitación de la modalidad de telemedicina en REPS, el consentimiento específico para telemedicina y la figura del prestador (IPS o profesional independiente; Plan Centro §10, decisión 1).

## 3. Antes de la consulta (en la app del paciente)

1. **Autorización de datos sensibles** (Ley 1581/2012) y **consentimiento de telemedicina**, versionados, *antes* de la primera pregunta clínica.
2. **Preconsulta digital:** el intake v3 de Elevia adaptado. Incluye:
   - perfil, nutrición, entrenamiento y salud;
   - SCOFF;
   - las 4 preguntas FINDRISC;
   - GLP-1 actual o previo, cirugía bariátrica y medicación de alto riesgo;
   - hipoglucemia;
   - **motivo de consulta** (selección múltiple): peso y composición · longevidad / chequeo preventivo · energía, sueño y estrés · hormonal · piel (Thermage) · rendimiento físico;
   - metas en las palabras del paciente.
3. **Carga de documentos:** exámenes previos (PDF) y lista de medicamentos.
4. **El motor corre las reglas** y entrega al médico un **resumen de preconsulta**: banderas por nivel, FINDRISC calculado, cintura frente al umbral PURE, cruces de seguridad (por ejemplo, GLP-1 no declarado).

   🔴 **Una bandera bloqueante no cancela la cita.** La convierte en prioritaria y avisa al médico según el SLA del protocolo de escalamiento.

## 4. Estructura de la consulta (lo que guía la app del médico)

| Bloque | Contenido mínimo | Ayuda del motor |
|---|---|---|
| 4.1 Motivo y expectativas | Motivo, metas, qué ha intentado antes | Resumen de la preconsulta |
| 4.2 Enfermedad actual | Por motivo | — |
| 4.3 Antecedentes | Personales, quirúrgicos, ginecoobstétricos, familiares (enfermedad CV temprana, DM2, cáncer, **carcinoma medular de tiroides / MEN2**), alergias | Precarga desde el intake |
| 4.4 Medicamentos y suplementos | Estructurado: nombre, dosis, desde cuándo | Alerta de alto riesgo: insulina, sulfonilurea, corticoide sistémico, diurético |
| 4.5 Hábitos | Sueño, alcohol, tabaco/vapeo, actividad (minutos de fuerza y aeróbico), estrés, alimentación | — |
| 4.6 Revisión por sistemas | Con énfasis cardiometabólico, digestivo, tiroideo, ánimo y TCA | SCOFF positivo destacado |
| 4.7 Examen físico | PA, FC, peso, talla, IMC, **cintura**, examen dirigido | IMC, cintura frente a PURE ♂89/♀86 |
| 4.8 Medición funcional (presencial) | InBody, agarre, pruebas funcionales | Línea base guardada |
| 4.9 Estratificación | FINDRISC, cintura, banderas | Cálculo automático. **El médico confirma** |
| 4.10 Análisis | Impresión diagnóstica con códigos CIE-10 y razonamiento | — |
| 4.11 Plan | Órdenes de laboratorio (TAS-P03), perfil indicación/bienestar/no apto, prescripción si aplica, plan de nutrición y entrenamiento, educación (guías del Dr. Lara), próximo control | Borrador de metas: kcal, proteína sobre peso ajustado, fuerza. **El médico lo edita** |
| 4.12 Cierre | Lo que el paciente se lleva, señales de alarma, canal de contacto | — |

## 5. Reglas que la app hace cumplir

1. **La nota se firma** con nombre, registro ReTHUS y fecha. Después de firmada no se edita: las correcciones van como adenda.
2. **La IA no prescribe, no dosifica y no interpreta laboratorios.** La prescripción es texto del médico. El motor no sugiere fármacos ni dosis.
3. **Lo desconocido bloquea:** sin PA no se habilita la hiperbárica ni los sueros; sin un resultado de laboratorio requerido no se calcula la edad biológica.
4. **Nada llega al paciente sin firma:** plan, órdenes, fórmula y lectura de resultados.
5. **Cero PHI en canales externos:** WhatsApp y correo solo llevan "tienes una actualización" y un enlace a la app.

## 6. Salidas registradas

`encounter` firmado · `risk_profile` (FINDRISC, cintura, banderas, versión del motor) · `lab_orders` · `member_profile` (indicación / bienestar / no apto, con vigencia) · `care_plan` en borrador o firmado · `next_appointment`.

## 7. Preguntas para el director médico antes de firmar

1. ¿El umbral para pasar a presencial (≥160/100) es el correcto, o se usa otro?
2. ¿Cuál es la vigencia del perfil de bienestar? Se propone 12 meses o hasta un cambio clínico.
3. ¿Quién puede hacer la valoración previa a los sueros: solo el médico, o enfermería con orden?
4. Umbral femenino de cintura: 86 (PURE, implementado) o 80 (IDF). Es la pregunta M de Elevia que sigue abierta.
