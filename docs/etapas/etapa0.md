# Etapa 0 · Scaffold, CI, marca y roles

## Qué funciona
- **Next.js 15** (App Router, TypeScript estricto) con dos zonas: `/m` (miembro, editorial) y `/md` (médico, blanca y densa). Login y registro con Supabase Auth (`/entrar`).
- **Roles** `patient`, `physician`, `staff`, `admin` (`lib/roles.ts`). El registro siempre crea `patient` (trigger en la base); solo un admin cambia roles; solo un médico con ReTHUS firma.
- **Motor copiado** de `MedviCOl@fd39769` en `lib/motor/` con 14 suites de tests en verde. Ver `lib/motor/ORIGEN.md`.
- **Gate de protocolos** `lib/clinical_approval.ts`: TAS-P01…P04 en v0.1 sin firma + re-exporta los artefactos del motor. La app del médico muestra un banner mientras haya borradores.
- **Tokens de marca** en `app/globals.css`: Signal Red solo como acento, negro, blanco, Lab Grey. Tipografía sustituta **Outfit** (OFL) en un solo token, `--tas-font-sans`. La estrella es una aproximación provisional (`components/Estrella.tsx`) hasta que llegue el SVG de Nomádica.
- **Alertas** (`components/Alerta.tsx`): icono + palabra de nivel + borde/posición; nunca solo rojo.
- **Base de datos**: migración `20261211175843_base.sql` (perfiles, médicos, equipo de cuidado, `access_logs`, `log_access`). Aplicada al proyecto de desarrollo `zvmqinttoeowekojmced`.
- **RLS probado**: `supabase/tests/rls_test.sql` (12 verificaciones). En verde local (Postgres 16 efímero) y en staging (se revierte, no deja datos).
- **CI**: `verify.yml` (typecheck + tests + build, y migraciones + RLS en un Postgres de servicio). `migraciones.yml`: staging al mergear a main; producción solo a mano con aprobación del environment `production`.

## Cómo probarlo
```bash
npm ci
npm run verify            # typecheck + 17 suites + build
./scripts/db_test.sh      # migraciones + RLS en Postgres local efímero
./scripts/rls_staging_sql.sh   # SQL para correr la prueba de RLS en staging (SQL editor)
cp .env.example .env.local     # llenar NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run dev
```

## Pendiente
- Secretos de GitHub para `migraciones.yml` (`SUPABASE_ACCESS_TOKEN`, `STAGING_DB_PASSWORD`, `STAGING_PROJECT_REF`) y crear los environments `staging` y `production` con revisor.
- SVG del logo y tipografía definitiva (Nomádica).
- Cómo se nombra a un médico: hoy es SQL de admin (insert en `physicians` + `role = 'physician'`).
