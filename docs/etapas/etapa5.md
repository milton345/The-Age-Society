# Etapa 5 · Videoconsulta (solo preparada)

Por instrucción, **no se eligió proveedor**: CLAUDE.md dice "se decide antes de construir".

## Qué hay
- **Interfaz `ProveedorVideo`** (`lib/video/tipos.ts`): `crearSala(cita)`, idempotente por cita, y `urlEntrada(sala, rol, participante)`.
- **Reglas de entrada** (`puedeEntrar`): solo citas de **telemedicina confirmadas** (pagadas), solo el paciente o el médico de la cita, y desde 15 min antes hasta 30 min después.
- **Proveedor `prueba`** (`lib/video/prueba.ts`): no transmite video. El id de sala es un hash de la cita, así que la URL no expone ids ni PHI. La página `/sala-prueba/[sala]` exige sesión.
- `VIDEO_PROVIDER` elige el proveedor. **Un nombre desconocido falla cerrado**: no hay proveedor por defecto.
- Entradas: `/m/citas/[id]/sala` (paciente, enlazada desde "Citas") y `/md/citas/[id]/sala` (médico, enlazada desde "Hoy"). Cuando entra el médico, queda en `access_logs`.

## Criterios para elegir el proveedor (pendiente; requiere validación externa)
1. DPA/BAA firmado y datos en una región aceptable para la Ley 1581.
2. Sin grabación por defecto, o grabación solo con consentimiento explícito.
3. Que cumpla lo que pida la habilitación de telemedicina en REPS.
4. Que se pueda embeber: hoy `next.config.ts` manda `X-Frame-Options: DENY` y hay que abrir solo el origen del proveedor.

## Cómo probarlo
`npm run verify` (26 suites; nueva: `test_video`). Manual: con una cita de telemedicina confirmada, "Entrar a la videoconsulta" lleva a la sala de prueba.
