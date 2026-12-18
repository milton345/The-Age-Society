# Etapa 6 · Plan de acompañamiento por WhatsApp

**Decisión (Dr. Lara, 18-dic-2026):** el ingreso es por los formularios de la app; el seguimiento y los PDF van por WhatsApp, en un grupo por paciente donde responden el entrenador y el médico, porque así se cumple más. Se cambia la regla "cero PHI en WhatsApp" por una autorización aparte, firmada y revocable. Lo clínico (exámenes, fórmulas, órdenes, notas, historia) sigue solo en la app.

🔴 Requiere validación externa: Ley 1581/2012 (dato sensible por un canal de terceros), Res. 1644/2026 art. 24.5 (WhatsApp no es plataforma de telemedicina: por ahí no se presta el acto médico) y Meta como encargado del tratamiento.

## Entregas

| # | Qué | Estado |
|---|---|---|
| 1 | Regla nueva en la base, autorización `whatsapp_seguimiento`, rol entrenador (`/e`), PDF de nutrición + mercado y de entrenamiento desde el plan firmado | Este PR |
| 2 | Canal de WhatsApp: despacho de `whatsapp_outbox` (grupo activo o, sin grupos de Meta, chat 1:1), proveedor `prueba`, adaptador de Meta escrito y apagado, webhook de entrada con firma y `whatsapp_inbound` | PR apilado. Conectar el número espera el sí del Dr. Lara |
| 3 | Cuestionario semanal por chat 1:1 (WhatsApp Flow) que escribe en `checkins`, y lector con IA del grupo (resumen para el médico; la IA no prescribe ni ajusta) | Pendiente. Proveedor de IA con acuerdo de datos espera su sí |
| 4 | Ciclo semanal: jueves cuestionario, viernes borrador del motor + revisión del entrenador + firma por lote del médico, sábado 8 a. m. envío | Pendiente |
| 5 | Simulación de 4 semanas con datos sintéticos de punta a punta | Pendiente |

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
