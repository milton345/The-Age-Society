# CLAUDE.md — The Age Society

**Creado:** 11-dic-2026. **Dueño:** Dr. Milton Lara (director médico), con Nicolás Moreno y María Alejandra Cobos.

## Qué es
The Age Society (TAS) es un **centro de longevidad premium** en Medellín, con **telemedicina desde febrero de 2027** y una sede física que abre en **junio-julio de 2027, por fases**: fase 1, club de bienestar sin servicios que requieran habilitación; fase 2, IPS habilitada (MAESTRO 11-dic; el Plan Centro del 06-nov decía febrero de 2028). **Opera SALUTEC S.A.S.**, que también publica la app. Combina:
- **consulta médica seria**, con telemedicina;
- recuperación al estilo Remedy Place: crio y sauna (modelos por elegir; **sin tinas de frío**), cama de magnetoterapia con paneles de luz roja, láser terapéutico M8, hiperbárica, sueros en salas privadas y masaje; medición con escáner de composición corporal y VO2 máx;
- estética médica en la beauty room: láser CO2 fraccionado, Morpheus8 y Trinity, que se promociona **solo como "Liftoning"**, no depilación. **Thermage y el láser de picosegundos salieron** (MAESTRO 11-dic);
- una **aplicación** que acompaña al miembro entre visitas: seguimiento y planes de entrenamiento y nutrición.

Este repo es **la aplicación**: la app del médico y la app del paciente (miembro). **La app sale en febrero de 2027 con telemedicina**, antes que la sede: el MVP tiene que estar listo para eso.

**NO es Elevia/MedviCOl.** De Elevia se reutiliza el **motor** (copiado, no compartido en vivo). El Plan Básico automático de Elevia **no** vive aquí: en TAS ningún plan llega al paciente sin la firma de un médico.

## Lee primero
1. `docs/revision_motor_y_plan.md`: estado del motor reutilizado y arquitectura.
2. `docs/protocolos/TAS-P01…P04`: los protocolos que la app del médico ejecuta. **Son borradores sin firma.**
3. `docs/marca/README.md`: la marca de Nomádica traducida a la UI.

## No negociables
- **La IA no prescribe, no dosifica, no diagnostica y no interpreta laboratorios.** El motor calcula y propone borradores; el médico decide y firma.
- **Firma por acto:** nota de consulta, plan, orden de laboratorio, fórmula y lectura de resultados llevan `signed_by` (médico con ReTHUS) y `signed_at`. Lo firmado es inmutable; las correcciones van como adenda. **Firmar = reautenticarse + hash del contenido firmado** (MAESTRO 11-dic; 🔴 pendiente de implementar).
- **Gate de protocolos:** `lib/clinical_approval.ts` (patrón de Elevia) registra la versión de cada protocolo y de cada artefacto del motor firmada por el director médico. Si cambias un umbral, una pregunta o un paso, **sube la versión y pon `approved: false`**. Se extiende, jamás se debilita.
- **Lo desconocido bloquea.** No se quitan red flags. A quien no cumplió no se le recorta. Con GLP-1 nunca hay déficit apilado. Nunca se prometen kilos ni plazos.
- **WhatsApp solo con autorización aparte, y nunca lo clínico** (regla del 18-dic-2026, decisión del director médico; antes era "cero PHI"). El PDF de nutrición (con lista de mercado), el de entrenamiento, el cuestionario semanal y los mensajes del entrenador van al grupo de WhatsApp del paciente **solo** con la autorización `whatsapp_seguimiento` vigente: voluntaria, revocable, aparte de las obligatorias. **Exámenes, resultados, fórmulas, órdenes, notas e historia nunca salen por WhatsApp ni por correo.** Un PDF solo sale de un plan **firmado**. La base lo impone (`whatsapp_outbox` + trigger `whatsapp_outbox_guard`; espejo en `lib/whatsapp_seguimiento.ts`) y cada envío queda en `access_logs`. Al revocar se cancela lo pendiente y el número sale del grupo. Sin autorización, todo sigue como antes: solo "tienes una actualización" y un enlace (`notifications_outbox`). 🔴 Requiere validación externa (Ley 1581/2012; Res. 1644/2026 art. 24.5).
- **Entrenador (`trainer`):** ve el nombre de sus pacientes, los PDF de su plan firmado y su grupo. No lee historia, exámenes, fórmulas, preconsulta ni check-ins; no firma; no entra a `/md`. Su app es `/e`.
- **RLS en todas las tablas** con PHI; un paciente solo ve lo suyo; el médico ve a sus pacientes; toda lectura de una historia se registra en `access_logs`.
- Toda conclusión legal o regulatoria se marca "requiere validación externa": habilitación REPS de telemedicina, HCE, prescripción, Ley 1581/2012, INVIMA.
- Nunca se usa contenido ni fotos de Remedy Place. Lo de marca viene de Nomádica.

## Stack
Next.js 15 (App Router, TypeScript estricto) · Supabase (Postgres + Auth + Storage + RLS) · Wompi (pagos COP) · Vercel.
- **Supabase:** proyecto `the-age-society` (ref `zvmqinttoeowekojmced`, sa-east-1, plan gratis). Hoy es **desarrollo/staging**. Producción se crea cuando haya concepto legal (el plan gratis permite 2 proyectos y el otro es Elevia).
- **Las migraciones NO se auto-aplican a producción.** Se aplican a staging por CI y a producción solo con aprobación manual. Esto es lo contrario a Elevia, a propósito.
- **Sin datos reales de pacientes** en staging. Solo datos sintéticos.

## Motor (copiado de Elevia)
Origen: `milton345/MedviCOl` @ `fd39769`, carpeta `09_APP/elevia/lib/{engine,plans,questionnaires}` + `clinical_approval.ts`, **con sus tests**. Vive en `lib/motor/`. Cualquier parche que llegue desde Elevia se registra en `lib/motor/ORIGEN.md`. Los textos dirigidos al usuario que digan "Elevia" o "no somos médicos" se adaptan: aquí sí hay médico. **La regla de no prescribir se mantiene.**

## Orden de construcción (MVP)
0. Scaffold, CI (`npm run verify` = typecheck + tests del motor + build), tokens de marca, autenticación con roles (`patient`, `physician`, `staff`, `admin`, `trainer`).
1. **Paciente: agenda y pagos.** Registro, consentimientos versionados (datos sensibles + telemedicina), preconsulta (intake v3 adaptado), reservar cita, pagar con Wompi (sandbox), subir PDF de laboratorios.
2. **Médico: historia y consulta.** Agenda del día, ficha con resumen de preconsulta y banderas, nota guiada por TAS-P01/P02 con el panel del motor, órdenes por panel (TAS-P03), resultados estructurados, PhenoAge con lectura obligatoria, firma.
3. **Paciente: plan y check-in.** Plan firmado, protocolo GLP-1 por fases, guías del Dr. Lara, check-in semanal y señales de alarma.
4. **Médico: seguimiento.** Tablero de cohorte (tendencia, adherencia, fuerza, check-ins vencidos), cola de red flags con SLA y acuse.
5. Videoconsulta: sala embebida de un proveedor con DPA. Se decide antes de construir.
6. **Plan de acompañamiento por WhatsApp** (`docs/etapas/etapa6.md`): entrega 1 = regla nueva + entrenador + los dos PDF del plan firmado; luego canal de WhatsApp (número de prueba de Meta), cuestionario y lector con IA, ciclo semanal con firma por lote del médico, y simulación de 4 semanas con datos sintéticos.

## Verificación
`npm run verify` antes de dar por buena cualquier sesión. Si un test del motor, de claims o del guardrail falla, la respuesta **nunca** es relajar el test.
