# Origen del motor

| | |
|---|---|
| **Repo de origen** | `milton345/MedviCOl` (privado) |
| **Commit** | `fd39769` (04-sep-2026, "prospeccion 04-sep: contacto vivo…") |
| **Carpeta** | `09_APP/elevia/` |
| **Copiado el** | 11-dic-2026 |
| **Modo** | Copia, **no** dependencia en vivo. Dos productos con regulación distinta no deben romperse el uno al otro. |

## Qué se copió

| Origen (`09_APP/elevia/…`) | Destino (este repo) |
|---|---|
| `lib/engine/*` | `lib/motor/engine/*` |
| `lib/plans/*` | `lib/motor/plans/*` |
| `lib/questionnaires/*` | `lib/motor/questionnaires/*` |
| `lib/clinical_approval.ts` | `lib/motor/clinical_approval.ts` (gate de artefactos del motor; el gate TAS lo re-exporta en `lib/clinical_approval.ts`) |
| `lib/wompi.ts` | `lib/motor/wompi.ts` (checksum fail-closed del webhook) |
| `scripts/run_all.mjs`, `tsconfig.tests.json` | iguales |
| `scripts/test_{adjust,biological_age,findrisc,guardrail,intake_safety,plan_quality,preferences,protein,score,shopping,trend_glp1,waist,wiring,wompi}.ts` | `scripts/` con rutas `../lib/motor/…` |

No se copiaron los tests de piezas que no existen aquí (landing, waitlist, referidos, WhatsApp, reportes B2B, claims de la landing de Elevia). `scripts/test_claims.ts` es una versión nueva para TAS.

## Cambios respecto al origen (todos de texto o de ruta; ningún umbral)

1. `lib/motor/brand.ts` (nuevo): sustituye a `lib/brand.ts` de Elevia; solo `name` = "The Age Society" y `emergencyLine` = "123".
2. Comentarios "Elevia no prescribe…" → "El motor no prescribe…" (`engine/glp1.ts`, `engine/nutrition.ts`, `plans/generator.ts`, `plans/red_flags.ts`, `questionnaires/scoff.ts`, `clinical_approval.ts`). **La regla se mantiene: la IA no prescribe, no dosifica, no diagnostica.**
3. `plans/generator.ts`: el texto del borrador bloqueado dice "La app no atiende urgencias (línea 123)" en vez de "Elevia no atiende urgencias (línea 123)".
4. Ningún umbral, versión ni estado de firma cambió: `CLINICAL_APPROVAL` está igual que en `fd39769` (todo `approved: false`).

Al copiar, `npm test` daba 14 suites del motor en verde (445 asserts).

## Parches portados desde Elevia después de la copia

| Fecha | Commit de MedviCOl | Qué | Archivos |
|---|---|---|---|
| — | — | (ninguno todavía) | — |

Regla: un parche que llegue desde Elevia se anota aquí **antes** de mergearse, con su commit de origen. Si toca un umbral, sube la versión del artefacto en `lib/motor/clinical_approval.ts` y pon `approved: false`.
