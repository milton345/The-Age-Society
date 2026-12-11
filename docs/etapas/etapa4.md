# Etapa 4 · Médico: seguimiento

## Qué funciona
- **Tablero de cohorte** (`/md/seguimiento`, `lib/seguimiento.ts`). Por paciente muestra:
  - la tendencia de peso EMA del motor y el ritmo en %/semana;
  - la adherencia media de las últimas 4 semanas;
  - el último check-in y si está vencido, según la frecuencia del plan firmado más 2 días de gracia;
  - la fase GLP-1 y las alertas sin acuse;
  - **señales para revisar**: ritmo rápido (>1 %/sem durante 2 semanas), caída de fuerza (≥10 % en 2 mediciones seguidas) y semana ruidosa en la báscula (no se sugiere ajuste).

  Lo ordena por alertas y señales. Cada paciente que aparece en la cohorte queda en `access_logs`.
- **Cola de red flags** (`/md/alertas`): ordenada por vencimiento del SLA, con icono, palabra de nivel y la marca "SLA VENCIDO", sin depender del color. El acuse y el cierre van por `ack_red_flag`, que registra quién, cuándo y qué se hizo. Arriba se ve el **cumplimiento del SLA** (acuses dentro del plazo sobre el total).
- **Hoy** (`/md`) avisa si hay alertas sin acuse.

## Cómo probarlo
```bash
npm run verify    # 25 suites (nueva: test_seguimiento)
```
Manual: con 3 check-ins sintéticos de peso que bajen más de 1 % por semana, el paciente aparece con la señal "riesgo de perder músculo". Un check-in con una señal urgente aparece en `/md/alertas`; al dar acuse queda registrado.

## Base de datos
Esta etapa no tiene migración: usa `red_flag_events`, `ack_red_flag`, `checkins` y `care_plans` de la etapa 3, cuyas políticas ya se probaron en staging (13 verificaciones).

## Pendiente
- Los cortes de las señales están pendientes de firma (Q9).
- Notificar al médico fuera de la app cuando una urgencia vence el SLA (Q8).
- Gráficas de tendencia (hoy es una tabla).
