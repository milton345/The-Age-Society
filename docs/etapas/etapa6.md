# Etapa 6 · Plan de acompañamiento por WhatsApp

**Decisión (Dr. Lara, 18-dic-2026):** el ingreso es por los formularios de la app; el seguimiento y los PDF van por WhatsApp, en un grupo por paciente donde responden el entrenador y el médico, porque así se cumple más. Se cambia la regla "cero PHI en WhatsApp" por una autorización aparte, firmada y revocable. Lo clínico (exámenes, fórmulas, órdenes, notas, historia) sigue solo en la app.

🔴 Requiere validación externa: Ley 1581/2012 (dato sensible por un canal de terceros), Res. 1644/2026 art. 24.5 (WhatsApp no es plataforma de telemedicina: por ahí no se presta el acto médico) y Meta como encargado del tratamiento.

## Entregas

| # | Qué | Estado |
|---|---|---|
| 1 | Regla nueva en la base, autorización `whatsapp_seguimiento`, rol entrenador (`/e`), PDF de nutrición + mercado y de entrenamiento desde el plan firmado | Este PR |
| 2 | Canal de WhatsApp: despacho de `whatsapp_outbox` (grupo activo o, sin grupos de Meta, chat 1:1), proveedor `prueba`, adaptador de Meta escrito y apagado, webhook de entrada con firma y `whatsapp_inbound` | PR apilado. Conectar el número espera el sí del Dr. Lara |
| 3 | Cuestionario del jueves (enlace al check-in de la app; aviso sin PHI a quien no autorizó), resumen del viernes para el médico (`/md/semana`) y alertas inmediatas desde el grupo | PR apilado. Resumidor por reglas; el de IA espera proveedor con acuerdo de datos |
| 4 | Ciclo semanal: viernes borradores del motor (`/md/semana` → Preparar borradores), nota del entrenador, firma por lote del médico, PDF al grupo el sábado 8 a. m. | PR apilado |
| 5 | Simulación de 4 semanas con datos sintéticos de punta a punta (`scripts/test_simulacion.ts`) | PR apilado |

## Entrega 1, en la base (`20261218120000`, `20261218120100`)

- `consent_documents.required`: las obligatorias (datos sensibles v0.2, telemedicina) siguen bloqueando preconsulta, cita y check-in; `whatsapp_seguimiento` no.
- `consent_revocations` + `has_whatsapp_consent()`: vigente si la última aceptación es posterior a la última revocación. Las fechas las pone la base.
- `trainers`, `trainer_assignments`, `is_trainer_of()`, `trainer_patients()` (solo id, nombre y si autorizó).
- `care_plans.weekly_plan`: el plan estructurado del motor que el médico firma; de ahí salen los PDF.
- `plan_documents` + bucket `planes`: PDF inmutables, solo de un plan firmado y estructurado.
- `whatsapp_groups`: un grupo por paciente; no se crea sin autorización; al revocar queda en `retiro_pendiente`.
- `whatsapp_outbox`: cuatro tipos (`plan_nutricion_pdf`, `plan_ejercicio_pdf`, `mensaje_entrenador`, `cuestionario`). El trigger exige autorización al encolar **y otra vez al enviar**, cuadra el PDF con el paciente, bloquea textos sobre medicamentos, dosis, exámenes o diagnósticos, registra en `access_logs` y no deja editar ni borrar. Al revocar, lo pendiente se cancela.

## Lo que sigue esperando el sí del Dr. Lara

- Conectar el número de WhatsApp Business API y pedir la verificación de Meta (los grupos por API exigen cuenta oficial).
- Contratar el proveedor de IA con acuerdo de tratamiento de datos.
- Elegir proveedor de video.

## Entrega 2, canal (`20261218130000`)

- `lib/whatsapp/`: interfaz `CanalWhatsApp`, canal `prueba` (no envía nada) y `CanalMeta` (Cloud API) escrito pero apagado: solo arranca con `WHATSAPP_PROVIDER=meta` y sus llaves. Elegir canal falla cerrado.
- `despachar()`: toma lo pendiente, busca destino (grupo activo, o el número del paciente mientras Meta no habilite grupos; nada si revocó), envía y marca. La base revisa la autorización otra vez al marcar `enviado`.
- `/api/whatsapp/despacho`: lo llama un cron con `Authorization: Bearer CRON_SECRET`; sin secreto no corre.
- `/api/whatsapp/webhook`: reto de verificación con `WHATSAPP_VERIFY_TOKEN` y firma `X-Hub-Signature-256` con `WHATSAPP_APP_SECRET`; sin ellos, no guarda nada.
- `whatsapp_inbound` + `register_whatsapp_inbound()` (solo service role): guarda los mensajes del grupo o del chat de pacientes con autorización vigente, con el rol del autor (paciente, entrenador, médico). Los leen el médico tratante y el entrenador; es la materia prima del resumen semanal de la entrega 3.

🔴 Al conectar Meta: verificar la forma vigente del envío a grupos (Groups API), la versión de la Graph API y las plantillas para escribir fuera de la ventana de 24 h.

## Entrega 3, cuestionario y resumen (`20261218140000`)

- Jueves 6:00 p. m. (23:00 UTC): `/api/ciclo/cuestionario` encola el cuestionario al grupo de quien autorizó (uno por semana: `dedupe_key`) y el aviso sin PHI al check-in a quien no. El check-in sigue en la app para que la base dispare las alarmas. El formulario dentro de WhatsApp (Flow) queda para cuando Meta esté conectado.
- Viernes 6:00 a. m. (11:00 UTC): `/api/ciclo/resumen` arma un resumen por paciente (`weekly_digests`) con el check-in y los mensajes de la semana: adherencia, escalas, temas (meal prep, hambre, dolor, cansancio, sueño) y posibles alarmas como frases del paciente. Solo lo lee el médico tratante, en `/md/semana`. No diagnostica ni ajusta el plan.
- Lo urgente no espera al viernes: si el paciente escribe en el grupo algo que sugiere una alarma urgente del catálogo (vómito, dolor en el pecho, etc.) o una frase de autolesión, el webhook lo pone en la cola de alertas del médico con el SLA del catálogo (`flag_inbound_message`, solo si el autor es el paciente).
- Resumidor: hoy `reglas` (determinista, sin red). Uno con IA va detrás de la misma interfaz y falla cerrado hasta que haya proveedor con acuerdo de tratamiento de datos.
- Los crons no se activaron en Vercel: se activan con el canal.

### Preguntas abiertas para el director médico
- Una frase de autolesión hoy entra como "ánimo bajo" (prioritario, 48 h). ¿Se crea una alarma propia con SLA urgente? Es un cambio de protocolo: sube versión y queda `approved: false` hasta su firma.
- ¿Respuesta automática al paciente en ese caso, con las líneas 106 y 123, apenas escribe? Hoy no se responde nada automático.

## Entrega 4, firma por lote (`20261218150000`)

- `lib/ciclo/borrador.ts`: el borrador de la semana siguiente es el motor de siempre (`computeAdjustment` con la tendencia de peso y el check-in + `generateDraftPlan`). Si el motor bloquea por una señal clínica, no hay borrador: el caso va a revisión médica.
- `/md/semana`: "Preparar borradores" crea, con la sesión del médico, un borrador por paciente para la semana siguiente (`care_plans.cycle_week_of`, uno por semana) con `deliver_at` = sábado 8:00 a. m. Bogotá. La tabla muestra las notas del motor y la nota del entrenador. Los que traen notas del motor vienen sin marcar.
- "Firmar seleccionados" firma cada borrador (la base pone firma, ReTHUS y hora) y genera sus dos PDF. El PDF se encola para `deliver_at`, no para cuando se firma.
- Un borrador del ciclo se puede abrir en la ficha del paciente, editar y firmar ahí mismo.
- Entrenador: deja una nota interna por paciente y semana (`trainer_notes`). No va al grupo; la lee el médico tratante.

## Entrega 5, simulación (`scripts/test_simulacion.ts`)

Un paciente sintético recorre 4 semanas con las piezas reales de la app (motor, PDF, regla de WhatsApp, despacho, cuestionario, resumen) y un mundo en memoria que aplica las mismas reglas que la base:
- semana 0: consulta, plan firmado, los dos PDF salen al grupo;
- cada semana: cuestionario el jueves (uno solo), check-in, mensajes al grupo, resumen el viernes, borrador del motor, firma, y los PDF salen el sábado a las 8 a. m. (no antes);
- semana 3: escribe que vomitó; entra a la cola de alertas sin esperar al viernes y el resumen pide leerlo hoy;
- semana 4: revoca la autorización; lo pendiente se cancela y nada más sale por WhatsApp; el plan sigue en la app;
- en ningún momento sale un PDF de un plan sin firma ni un texto con temas clínicos.

## Para salir en vivo (espera el sí del Dr. Lara)

1. Mergear #10 → #13 en orden (las migraciones se aplican a staging al mergear; a producción, solo a mano).
2. Conectar el número de WhatsApp Business API, pedir la verificación de Meta y llenar `WHATSAPP_*`.
3. Activar los crons (`CRON_SECRET`): despacho cada 15 min, cuestionario jueves 23:00 UTC, resumen viernes 11:00 UTC.
4. Cambiar en el sitio la frase "tus datos de salud nunca viajan por WhatsApp".
5. Revisión jurídica de los consentimientos (datos sensibles v0.2, WhatsApp v0.1).
6. Proveedor de IA con acuerdo de datos, si se quiere el resumen con IA en vez del de reglas.
