# Revisión del motor Elevia + plan de construcción de The Age Society

**Fecha:** 11-dic-2026 · **Base revisada:** `milton345/MedviCOl` @ `fd39769` (04-sep-2026) + `milton345/doctormiltonlara` @ `8a1f51f` (23-oct-2026).
**Decisiones de Milton (11-dic):** The Age Society es la marca premium: consulta, laboratorios, acto médico y telemedicina. NO incluye el Plan Básico automático de Elevia, que se queda para otro proyecto. Va en un repo y un Supabase nuevos. Reutiliza el motor de Elevia. Los protocolos de consulta son los del Dr. Milton Lara. El diseño sigue la línea de "nomadica". El MVP incluye las cuatro superficies: historia y consulta (médico), seguimiento (médico), plan y check-in (paciente), agenda y pagos (paciente).

---

## 1. Resumen ejecutivo

1. **El motor de Elevia está sano.** `npm run verify` pasa hoy: typecheck limpio, **30 suites, ~982 asserts, 0 en rojo**, build OK. Los documentos de estado todavía dicen "514 asserts / 18 suites": están desactualizados, no rotos.
2. **El motor es TypeScript puro, sin Supabase ni Next.js dentro** (`lib/engine`, `lib/plans`, `lib/questionnaires`, `clinical_approval.ts`). Se puede copiar a otro repo sin reescribirlo. Es lo más valioso que hay.
3. **Cambia el rol del motor.** En Elevia el motor *era* el producto: generaba el plan y por eso necesitaba 10 firmas antes de publicar. En The Age Society el producto es **el médico**: el motor pasa a ser **apoyo a la decisión**. Calcula, propone un borrador y avisa de las banderas, y el médico edita y firma *cada plan de cada paciente*. Esto desbloquea el cuello de botella de Elevia (0 de 10 firmas) **sin debilitar el gate**: la firma pasa de ser por artefacto a ser por acto médico.
4. **Los "protocolos de consulta" no existen como protocolo clínico estructurado.** Hay tres cosas:
   - el **Protocolo GLP-1 para pacientes v1** (docx, Fase 0 → descenso, 5 pilares, tabla de monitoreo y señales de alarma);
   - el **protocolo de escalamiento de red flags v2** (borrador sin firma);
   - **6 protocolos educativos y unas 25 guías en PDF** de doctormiltonlara.com (metabolismo, sueño, creatina, cafeína, proteína, capacidad aeróbica; guías de prediabetes, presión alta, hígado graso, GLP-1, testosterona, menopausia…).

   Todo eso es contenido para el paciente. **Falta el protocolo de consulta del médico**: qué se pregunta, qué se examina, qué laboratorios se piden según el motivo, los criterios de inicio y de no inicio de GLP-1 y la frecuencia de controles. Es lo primero que hay que escribir, porque es lo que la app del médico va a guiar.
5. **El riesgo número 1 deja de ser técnico y pasa a ser regulatorio.** Telemedicina, historia clínica electrónica y prescripción en Colombia exigen una IPS o un prestador independiente **habilitado en REPS para la modalidad de telemedicina**, con HCE que cumpla la normativa. *Requiere validación externa* (abogado sanitario). Sin eso, la app puede construirse pero no operar.

---

## 2. Qué está hecho en el motor de Elevia (hechos verificados en código)

| Pieza | Archivo | Estado | Valor para The Age Society |
|---|---|---|---|
| Motor nutricional: Mifflin-St Jeor, déficit 15–25 %, pisos de 1200/1500 kcal, guard contra entrada corrupta | `lib/engine/nutrition.ts` | Probado | **Alto**: cálculo de metas en la consulta |
| Proteína sobre peso ajustado si el IMC es ≥30 | `lib/engine/protein.ts` | Probado, sin firma (`protein_basis`) | Alto |
| Track GLP-1: sin déficit apilado, proteína ×1,15, fuerza obligatoria | `lib/engine/glp1.ts` | Probado, sin firma | **Muy alto**: es el núcleo del protocolo GLP-1 del Dr. Lara |
| Tendencia de peso EMA (α 0,35; un salto de ≥1 kg no ajusta) | `lib/engine/weight_trend.ts` | Probado | Alto: tablero de seguimiento |
| Ajuste semanal (al no adherente no se le recorta; escala 1–10 a 1–5) | `lib/plans/adjust.ts` | Probado, bug de escala corregido el 01-sep | Alto: sugerencia al médico, no aplicación automática |
| Edad biológica PhenoAge (9 biomarcadores, bug de PCR corregido) | `lib/engine/biological_age.ts` | Probado, sin caller | **Muy alto**: es el número-ancla premium, dentro de la lectura médica |
| FINDRISC (cortes 12/16, validación Barranquilla) | `lib/engine/findrisc.ts` | Probado, sin cablear | Alto: tamizaje en la consulta inicial |
| Cintura PURE Colombia (♂89 / ♀86) | `lib/engine/waist.ts` | Probado | Alto |
| Score de adherencia | `lib/engine/score.ts` | Probado | Medio |
| Intake modular v3 + SCOFF + cruces de seguridad | `lib/questionnaires/*` | Probado | **Alto**: preconsulta del paciente |
| Red flags por niveles (21 reglas bloqueantes) | `lib/plans/red_flags.ts` | Probado, sin firma | **Muy alto**: alertas al médico |
| Generador de plan semanal + 45 recetas colombianas + lista de compras | `lib/plans/generator.ts`, `library*.ts`, `purchase.ts` | Probado | Alto, **solo como borrador que el médico edita** (no hay plan automático) |
| Gate clínico versionado | `lib/clinical_approval.ts` | 0/10 firmados | Se reutiliza el patrón; ver §4 |
| Celda mínima N≥10 | `lib/reports/aggregate.ts` | Probado | Bajo (es para B2B) |
| Pagos Wompi con checksum que falla cerrado | `lib/wompi.ts`, `app/api/wompi/webhook` | Probado, en sandbox | **Alto**: pagos de consulta |
| Consentimiento versionado, traza de eventos y de acceso a PHI | `lib/consent.ts`, `lib/log.ts` | En producción | Alto: patrón a copiar |
| Vista "User 360" del admin y cola `/admin/hoy` | `app/admin/*` | En producción | Medio: punto de partida de la vista del médico |

**Lo que NO existe en Elevia y The Age Society necesita:** roles de médico y paciente separados (hoy solo `user`/`admin`), agenda, videollamada, nota clínica (evolución), órdenes de laboratorio, carga e interpretación de resultados, fórmula médica, adjuntos (PDF de laboratorios), notificaciones al paciente, RIPS/facturación electrónica y una HCE con su estructura legal.

**Deuda que no debe copiarse:**
- dev = prod en un solo Supabase, y migraciones que se auto-aplican al hacer push a main. En el nuevo proyecto debe haber staging desde el día 1.
- La operación por WhatsApp es manual. La integración (Cloud API de Meta) no existe; `02_TECH/whatsapp_integracion.md` describe código que nunca se escribió.
- El texto de producto de Elevia ("no diagnostica, no prescribe") está escrito para un producto **no médico**. En The Age Society el médico sí diagnostica y prescribe, así que hay que reescribir consentimientos, TyC y claims. Lo que se mantiene es la regla de que **la IA no prescribe**.

## 3. Protocolos: inventario y qué falta

| Protocolo | Dónde | Para quién | Estado |
|---|---|---|---|
| GLP-1 para pacientes v1 (Dr. Lara) | `MedviCOl/03_LEGAL_CLINICAL/Protocolo_GLP1_pacientes_v1_Dr_Lara.docx` | Paciente | Completo |
| Escalamiento de red flags v2 | `MedviCOl/03_LEGAL_CLINICAL/protocolo_escalamiento_red_flags.md` | Equipo | Borrador; asume que Milton opera y que el médico es "in-house". Hay que adaptarlo a la clínica |
| Matriz de decisión (nutrición, ejercicio, conducta) | `MedviCOl/03_LEGAL_CLINICAL/protocol_decision_matrix.md` | Médico | Borrador |
| Nutrición y entrenamiento | `MedviCOl/02_TECH/protocolo_nutricion.md`, `protocolo_entrenamiento.md` | Motor | Borrador |
| Protocolos 001–006 y unas 25 guías | `doctormiltonlara/public/descargas/*.pdf` | Paciente | Publicados |
| **Protocolo de consulta inicial** | — | Médico | **Falta** |
| **Protocolo de control (seguimiento)** | — | Médico | **Falta** |
| **Panel de laboratorios por motivo de consulta** (peso/GLP-1, longevidad/edad biológica, hormonal) | Parcial en el docx GLP-1 §2.2 y en `guia-examenes-antes-de-los-40.pdf` | Médico | **Falta formalizar** |
| **Criterios de inicio, no inicio y suspensión de GLP-1** | Contraindicaciones listadas en el docx §2.2 | Médico | **Falta formalizar** |

**Propuesta:** escribir los cuatro que faltan como **plantillas estructuradas** (JSON/TS versionados, igual que el intake), no como documentos sueltos. Así la app del médico los ejecuta paso a paso y cada cambio sube de versión, con el mismo gate de `clinical_approval`.

## 4. Arquitectura propuesta de The Age Society

**Stack:** Next.js 15 (App Router) + Supabase (Postgres + Auth + Storage + RLS) + Wompi + Vercel. Es el mismo stack de Elevia, así que el motor y los patrones se copian sin fricción.

**Repo:** `the-age-society` (nuevo). Dos proyectos de Supabase: `tas-staging` y `tas-prod`. Las migraciones se aplican a staging en cada PR y a producción solo con aprobación manual.

**Motor:** se copia `lib/engine`, `lib/plans`, `lib/questionnaires` y `clinical_approval.ts` a `packages/motor/` (o a `lib/motor/`) **junto con sus tests**, que se corren en CI. Se registra de qué commit de MedviCOl salió, para poder portar correcciones. No se comparte en vivo entre repos: dos productos con regulación distinta no deben romperse el uno al otro.

**Gate clínico, nueva capa:** se mantiene el gate por artefacto (los cálculos del motor siguen necesitando la firma del Dr. Lara como director médico) **y se añade** una firma por acto. Ningún plan, fórmula u orden llega al paciente sin `signed_by` (médico con registro ReTHUS) y `signed_at`. Un borrador del motor es siempre un borrador.

**Modelo de datos (borrador):**
- `profiles` (rol: `patient` | `physician` | `staff` | `admin`), `physicians` (registro ReTHUS, especialidad, firma)
- `appointments` (presencial / telemedicina, estado, enlace de la sala, pago)
- `encounters`: la consulta, con `protocol_id` y `protocol_version`, anamnesis, examen, análisis, plan, y `signed_at` (inmutable tras firmar; las correcciones van como adenda)
- `lab_orders`, `lab_results` (valores estructurados + PDF en Storage), `bio_age_results`
- `prescriptions` (la escribe el médico; la IA nunca la propone)
- `care_plans` (borrador del motor → editado → firmado → publicado), `checkins`, `measurements` (peso, cintura, fuerza, composición corporal)
- `red_flag_events` con SLA y acuse, `consents` versionados, `access_logs` (quién leyó qué)
- `payments` (Wompi)

**Telemedicina:** para empezar, una sala de video de un proveedor con BAA/DPA y datos en la región (por ejemplo Daily o Whereby), embebida en la cita. *Requiere validación externa*: la habilitación de telemedicina define requisitos de plataforma, consentimiento y registro.

## 5. Las dos apps (MVP)

**App del médico**
1. Agenda del día, y en cada cita la ficha del paciente con el resumen de la preconsulta y las banderas.
2. Consulta guiada por protocolo (inicial o control), con los cálculos del motor en un panel lateral: metas, proteína, FINDRISC, cintura y PhenoAge cuando haya laboratorios.
3. Órdenes de laboratorio por panel, carga de resultados y PhenoAge con un campo obligatorio de "lectura médica".
4. Plan: borrador del motor, edición y firma; luego la publicación al paciente.
5. Seguimiento: cohorte con tendencia de peso, adherencia, fuerza, check-ins vencidos y la cola de red flags con SLA.

**App del paciente** (web móvil primero; app nativa después si hace falta)
1. Registro, consentimiento y preconsulta (intake v3 adaptado).
2. Agendar y pagar con Wompi; entrar a la videoconsulta.
3. Ver el plan firmado, el protocolo GLP-1 por fase y las guías del Dr. Lara que correspondan.
4. Check-in semanal (peso, cintura, fuerza, adherencia, síntomas). Las señales de alarma disparan el escalamiento.
5. Resultados: laboratorios y edad biológica, siempre junto a la lectura del médico.

## 6. Riesgos (críticos)

| Riesgo | Por qué importa | Mitigación |
|---|---|---|
| Habilitación REPS de telemedicina y HCE | Sin eso no se puede operar legalmente | Concepto legal **antes** de abrir agenda. Ir al tracker legal |
| Autofirma: el fundador es firmante y operador | Pasa en una consulta 1:1, pero no en una due diligence | Director médico con registro visible y, después, un segundo médico revisor |
| Copiar la deuda de Elevia (dev = prod) | Un error en una migración toca PHI real | Staging desde el día 1 y aplicación manual a producción |
| PHI en WhatsApp y correo | Es una regla de MedviCOl y se mantiene | Notificaciones sin datos clínicos, con enlace a la app |
| El diseño de "nomadica" | No hay referencia en ningún repo, artefacto ni archivo | Pedir el enlace o los archivos a Milton |
| Divergencia del motor copiado | Las correcciones de un repo no llegan al otro | Registro del commit de origen y lista de parches portados |

## 7. Próximos pasos

1. **Milton:** crear el repo vacío `the-age-society` en GitHub; mandar la referencia de nomadica; confirmar en qué organización de Supabase y Vercel se crea el proyecto.
2. **Sesión de código (nueva):** scaffold del repo, copia del motor con sus tests y CI verde, esquema en staging, autenticación por roles, y luego las superficies en el orden agenda/pago → consulta → plan → seguimiento.
3. **Dr. Lara:** redactar o validar los 4 protocolos que faltan (§3). Puedo entregar los borradores estructurados para su firma.
4. **Abogado:** habilitación de telemedicina, HCE, prescripción electrónica, consentimiento de telemedicina, Ley 1581. Se agrega al tracker.
