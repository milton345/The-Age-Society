# Etapa 2 · Médico: historia y consulta

## Qué funciona
- **Protocolos como plantillas estructuradas y versionadas** (`lib/protocolos/`). P01 tiene los 12 bloques del §4 y P02 los 7 del §5; P03 tiene los paneles A/B/C/D, el catálogo de analitos con la unidad del laboratorio colombiano y los 9 biomarcadores de PhenoAge; P04 tiene indicación, contraindicaciones, precauciones y línea base. No se cambió el contenido clínico de los `.md`. `test_gate` exige que la versión de cada plantilla coincida con la registrada en el gate (`lib/clinical_approval.ts`). Los cuatro protocolos siguen en v0.1 sin firma, y la app lo avisa con un banner.
- **Hoy** (`/md`): agenda del día con las citas prioritarias primero; una bandera de preconsulta prioriza la cita, no la cancela.
- **Ficha** (`/md/pacientes/[id]`): resumen de preconsulta recalculado en el servidor, con alertas por nivel (icono + palabra + borde, nunca solo rojo), PDF del paciente con URL firmada de 5 minutos, notas y actos. **Cada pantalla de historia registra la lectura en `access_logs`**; si no puede registrarla, no muestra nada (`test_acceso`).
- **Nota guiada** (`/md/pacientes/[id]/consulta/[enc]`): bloques del protocolo y, al lado, el **panel del motor** (IMC, cintura PURE, borrador de kcal y proteína sobre peso ajustado, con GLP-1 sin déficit apilado). Cada número muestra si su artefacto está firmado. En telemedicina se salta el bloque 4.8 y se exige dejar constancia del límite del examen. Al firmar se guarda una instantánea del panel.
- **Firma por acto en la base** (migración `clinica`). Un trigger pone `signed_by`, `signed_rethus` y `signed_at` desde `auth.uid()`; lo que mande el cliente en esos campos se ignora. Solo firma un médico activo con ReTHUS que sea el autor del acto. Lo firmado no se edita ni se borra; las correcciones van como **adenda** firmada.
- **Órdenes por panel** (TAS-P03): A y B se pueden pedir; C queda bloqueado en la UI y en la base; D son analitos sueltos. Al firmar una orden se encola un aviso sin PHI.
- **Resultados estructurados** (valor + unidad + fecha + laboratorio) y **PhenoAge**: se calcula solo con los 9 biomarcadores de la misma toma, con las unidades esperadas y valores plausibles. No se imputa nada. El número lo ve solo el médico. La **lectura es obligatoria para firmar** y, si hay PhenoAge, tiene que referirse a la edad biológica (lo impone un `CHECK` en la base). El paciente ve un resultado solo dentro de una lectura firmada (Q2).
- **Fórmula**: es texto del médico; la app no sugiere molécula ni dosis. Para GLP-1, el checklist de TAS-P04 bloquea la firma en la app (`bloqueosFormulaGlp1`) y en la base (`glp1_checklist_ok`): una contraindicación sin evaluar bloquea igual que una presente, y una línea base incompleta exige registrar el motivo.

## Cómo probarlo
```bash
npm run verify            # 23 suites: test_protocolos, test_panel_motor, test_acceso, test_gate…
./scripts/db_test.sh      # RLS + firma: 68 verificaciones
```
Recorrido manual: con un médico sintético (SQL de admin), abre la ficha desde `/md`, crea una nota P01, guarda el borrador, fírmala (si falta un campo requerido, la app lo lista) y agrega una adenda. Luego crea y firma una orden del Panel A, carga los 9 biomarcadores, revisa PhenoAge, firma la lectura y prueba la fórmula GLP-1 con el checklist incompleto.

## Verificado en staging
- Migración `20261211182413_clinica` aplicada.
- Prueba de RLS completa en staging (0001 a 0004): **68 verificaciones en verde**. La corrida se revierte y no deja datos.

## Pendiente
- PDF de la orden de laboratorio para el laboratorio aliado (P03 regla 1), que aún no está definido (P03 pregunta 3).
- Panel C (Q5) y las preguntas abiertas de `docs/preguntas_director_medico.md`.
- Precargar la nota desde el intake (P01 §4.3 dice "precarga"): hoy el médico ve el resumen al lado, pero no se copia al formulario.
- CIE-10 como catálogo; hoy es texto libre.
