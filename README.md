# The Age Society — aplicación

App del médico y app del miembro del centro de longevidad The Age Society (Medellín).
Ver `CLAUDE.md` para el contexto, las reglas y el orden de construcción.

- `docs/protocolos/`: protocolos de consulta TAS-P01…P04 (borradores pendientes de firma).
- `docs/marca/`: marca de Nomádica (camino "The New Code").
- `docs/revision_motor_y_plan.md`: revisión del motor de Elevia que se reutiliza.

## Estado del MVP (11-dic-2026)

| Etapa | Qué | Resumen |
|---|---|---|
| 0 | Scaffold, CI, marca, roles, motor | `docs/etapas/etapa0.md` |
| 1 | Paciente: consentimientos, preconsulta, agenda, pagos (sandbox), PDF | `docs/etapas/etapa1.md` |
| 2 | Médico: historia, nota guiada, firma por acto, órdenes, resultados/PhenoAge, fórmula | `docs/etapas/etapa2.md` |
| 3 | Paciente: plan firmado, GLP-1 por fases, check-in, alarmas | `docs/etapas/etapa3.md` |
| 4 | Médico: cohorte y cola de red flags con SLA | `docs/etapas/etapa4.md` |
| 5 | Videoconsulta: interfaz + proveedor de prueba | `docs/etapas/etapa5.md` |

Preguntas clínicas abiertas: `docs/preguntas_director_medico.md`.

```bash
npm ci && npm run verify     # typecheck + tests (motor y TAS) + build
./scripts/db_test.sh         # migraciones + prueba de RLS en Postgres efímero
```
