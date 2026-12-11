# Etapa 3 · Paciente: plan y check-in

## Qué funciona
- **Plan firmado** (`/md/pacientes/[id]/plan` → `/m/plan`). El motor genera un **borrador** (`generateDraftPlan`) que el médico edita. Si el intake tiene banderas bloqueantes, el motor no genera borrador y lo dice. Las notas internas del motor nunca se publican. El plan se firma con la misma firma por acto que el resto de los actos y el paciente solo ve planes firmados (RLS). Al firmarse se encola un aviso sin PHI.
- **Protocolo GLP-1 por fases** (`lib/glp1_fases.ts`): Fase 0, inicio, seguimiento (5 pilares) y descenso. Las fija el médico en el plan. Al paciente no se le muestran dosis ni promesas de kilos o plazos (`test_alarmas` lo vigila).
- **Guías del Dr. Lara**: catálogo de títulos (`lib/guias.ts`, sin enlaces inventados) que el médico asigna en el plan.
- **Fórmulas y órdenes firmadas** visibles en `/m/plan`, con las condiciones de la toma de P03.
- **Resultados** (`/m/resultados`): solo lecturas firmadas. La edad biológica sale en número grande, **siempre dentro de la lectura del médico**.
- **Check-in semanal** (`/m/checkin`): peso, cintura, fuerza (3 ejercicios), proteína, adherencia y escalas de 1 a 10, síntomas GLP-1 y **señales de alarma** de P02 §4.
- **Escalamiento en la base**: el trigger `checkin_alarms` crea un `red_flag_event` por cada señal, con SLA de 4 h (urgente) o 48 h (prioritario), y rechaza códigos desconocidos. El paciente no puede crear, borrar ni dar acuse a una alerta. El acuse (`ack_red_flag`) solo lo da el médico tratante, y queda quién, cuándo y qué se hizo.
- **Al paciente**, una alarma urgente le muestra arriba, con icono y texto, **"Acude a urgencias ahora o llama al 123"**. Ánimo bajo y atracones incluyen la línea 106.

## Cómo probarlo
```bash
npm run verify          # 24 suites (nueva: test_alarmas)
./scripts/db_test.sh    # 81 verificaciones
```
Manual: firma un plan con fase GLP-1 → mira `/m/plan` como paciente → haz un check-in marcando "vómito persistente" → la pantalla dice urgencias/123 y `/md` muestra "alerta sin acuse".

## Verificado en staging
- Migración `20261211184337_plan_checkin` aplicada.
- Sección 0005 de la prueba de RLS: **13 verificaciones en verde** en staging. La corrida se revierte.

## Pendiente
- Aviso al médico fuera de la app (localizador o guardia): pregunta Q8.
- Contenido real de las guías (PDF o URL).
- Ajuste semanal (`computeAdjustment`) como **sugerencia** en la consulta de control. Hoy se ve la tendencia en la etapa 4, pero el ajuste no se precalcula en la nota.
