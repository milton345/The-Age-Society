# Etapa 1 · Paciente: agenda y pagos

## Qué funciona
- **Consentimientos versionados** (`/m/consentimientos`, `lib/consentimientos.ts`): datos sensibles (Ley 1581) y telemedicina. Cada texto tiene versión y hash SHA-256; la base (`consent_documents`) exige el mismo hash. *Los textos son borradores y requieren validación externa.* Sin consentimientos vigentes la base no deja guardar la preconsulta ni reservar.
- **Preconsulta** (`/m/preconsulta`, `lib/preconsulta.ts`): el intake v3 del motor **sin modificar** (5 módulos) más un módulo TAS con motivo de consulta, metas, MEN2/carcinoma medular, pancreatitis y PA en casa (P01 §3). Se guardan solo las respuestas; el resumen para el médico (banderas por nivel, SCOFF, IMC, cintura PURE, FINDRISC, PA, contraindicaciones GLP-1) **se recalcula en el servidor**. FINDRISC no muestra puntaje mientras el artefacto no esté firmado (pregunta Q1).
- **Agenda**: el médico, o el staff a nombre del médico, publica cupos (`/md/agenda`). El paciente reserva (`/m/citas/nueva`) con el RPC `book_slot`, que valida consentimientos y preconsulta, toma el precio de la base y agrega al médico al equipo de cuidado. Una bandera bloqueante **no cancela la cita: la marca prioritaria** (P01 §3.4).
- **Pagos Wompi solo sandbox** (`lib/pagos.ts`): la app rechaza llaves que no sean `pub_test_`. `start_payment` crea la referencia `TAS-…` con el monto de la cita. El webhook (`/api/wompi/webhook`) reutiliza la verificación del motor, que falla cerrada: firma, frescura, monto y transición de estado. Si el pago se aprueba, confirma la cita y encola un aviso.
- **PDF de laboratorios** (`/m/documentos`): bucket privado `documentos/{id_paciente}/…`. Los ven solo el paciente y su médico tratante.
- **Avisos sin PHI**: `notifications_outbox` solo admite el texto fijo "Tienes una actualización en The Age Society." y una ruta `/m/...` sin ids. La base lo impone con un `CHECK`. Todavía no hay envío real (no se integró WhatsApp ni correo).
- **Endurecimiento** (migración 0003): ninguna función `SECURITY DEFINER` la ejecuta `anon`; las funciones de trigger no se exponen por el API; todas las políticas aplican solo a `authenticated`.

## Cómo probarlo
```bash
npm run verify               # 20 suites, incluidas test_consentimientos, test_preconsulta y test_pagos
./scripts/db_test.sh         # RLS: 42 verificaciones
```
Recorrido manual con `.env.local` apuntando a staging:
1. Regístrate (queda como `patient`).
2. Acepta las autorizaciones, llena la preconsulta y sube un PDF.
3. Con un usuario médico (por SQL: `update profiles set role='physician'` + `insert into physicians`), publica cupos en `/md/agenda`.
4. Como paciente, reserva y paga con una tarjeta de prueba de Wompi sandbox. El webhook se apunta a `https://<host>/api/wompi/webhook` en el panel sandbox de Wompi.

## Verificado en staging
- Migraciones 0001 a 0003 aplicadas a `zvmqinttoeowekojmced`.
- Prueba de RLS de las secciones 0001 y 0002: **39 verificaciones en verde** en staging. Las 3 verificaciones de la 0003 pasan en local; en staging se corren con la etapa 2.
- El linter de Supabase deja advertencias esperadas: RPC que el usuario autenticado sí debe invocar, y `notifications_outbox` sin políticas, porque solo la lee el service role.

## Pendiente
- Envío real de avisos (WhatsApp Cloud API / correo) desde `notifications_outbox`.
- Precios reales (hoy son placeholders en `service_prices`).
- Reprogramar citas, y reembolsos en Wompi.
- Texto final de los consentimientos (abogado).
