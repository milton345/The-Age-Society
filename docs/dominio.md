# Dominio: theagesociety.com (Porkbun → Vercel)

El dominio está comprado en **Porkbun** y la app se despliega en **Vercel**, equipo `EleviaCol` (slug `elevia1`), proyecto **`theagesociety`** (`prj_cieC0KJo9xWIBtj36lXZeFvtbZlr`), conectado a `milton345/The-Age-Society`.

## Estado al 11-dic-2026

### Vercel
- **`www.theagesociety.com` es el dominio principal.** `theagesociety.com` redirige a `www` (308). Milton lo dejó así en el panel.
- El dominio sirve la rama de **producción**, que es `main`. Hoy `main` solo tiene documentos: la app y el sitio están en los PR #1–#7 (borradores). Hasta fusionarlos, el dominio no muestra el sitio.
  - **Para verlo ya sin fusionar:** Settings → Domains → `www.theagesociety.com` → Edit → Git Branch = `claude/sitio-publico`. Cuando se fusione, se vuelve a dejar vacío.
- Framework: Next.js. Node: 22.x (igual que el CI).
- Protección: Vercel Authentication en todo **excepto los dominios propios**. Las vistas previas `*.vercel.app` piden iniciar sesión en Vercel.
- Variables:
  - `NEXT_PUBLIC_SITE_URL=https://www.theagesociety.com` (Production y Preview).
  - `NEXT_PUBLIC_SITE_INDEXABLE` **no existe** = `robots.txt` bloquea todo hasta el concepto legal (ver abajo).
  - **Sin llaves de Supabase a propósito.** Supabase hoy es staging y CLAUDE.md prohíbe datos reales ahí. Sin llaves, `/entrar` muestra "Falta configurar Supabase" y no deja registrarse. Se agregan cuando exista el proyecto de producción.
- Proyecto duplicado `the-age-society` (lo creé por error antes de ver el de Milton): tiene los builds apagados (`exit 0`) y hay que **borrarlo** desde el panel: Settings → General → Delete Project.

### Porkbun (DNS)
Registros actuales:

| Tipo | Nombre | Valor |
|---|---|---|
| A | `@` | `76.76.21.21` (Vercel) |
| CNAME | `www` | `cname.vercel-dns.com` (Vercel) |
| MX | `@` | `fwd1.porkbun.com` (10), `fwd2.porkbun.com` (20): reenvío de correo de Porkbun |
| TXT | `@` | `v=spf1 include:_spf.porkbun.com ~all` |
| TXT | `_acme-challenge` | 2 registros del certificado de Porkbun (inofensivos) |
| NS | | `curitiba`, `fortaleza`, `maceio`, `salvador`.porkbun.com |

**Antes del cambio** (para revertir) había, además de MX, TXT y NS:
- `ALIAS @ → uixie.porkbun.com` (página de estacionamiento), id 610542745.
- `CNAME * → uixie.porkbun.com` (comodín de estacionamiento), id 610542748.

Ambos se borraron y se crearon el `A` y el `CNAME www` de arriba. El certificado TLS lo emite Vercel solo cuando el DNS propaga (minutos a unas horas).

### Acceso por API a Porkbun
La sesión de Claude usó el **MCP alojado de Porkbun** (`mcp.porkbun.com`) con una llave guardada como secreto de red del entorno *Default* de Claude Code. La llave tiene **acceso total**: Milton decidió dejarla así mientras trabajamos el sitio y **limitarla al terminar** (porkbun.com/account/api → permisos `dns` + `read`, solo `theagesociety.com`). La llave guardada para `api.porkbun.com` no sirve (ese host no acepta el formato `pk1:sk1`) y se puede borrar del entorno.

## Pendiente

### Supabase Auth (cuando exista el proyecto de producción)
Authentication → URL Configuration:
- Site URL: `https://www.theagesociety.com`.
- Redirect URLs: `https://www.theagesociety.com/auth/callback`, y para staging la URL de preview de Vercel.

### Wompi
- El redirect del checkout se arma con `NEXT_PUBLIC_SITE_URL` (`/m/citas?pago=enviado`).
- URL de eventos (webhook) en Wompi: `https://www.theagesociety.com/api/wompi/webhook`. **Solo al pasar a producción**: hoy todo es sandbox.

### Correo
Hoy el MX es el reenvío de Porkbun. Cuando se elija el proveedor de correo transaccional, agregar en Porkbun sus registros SPF, DKIM y DMARC. Los correos solo dicen "Tienes una actualización" con un enlace (cero PHI).

## Antes de abrir el sitio al público
🔴 *Requiere validación externa*: la publicidad de servicios de salud y de procedimientos (sueros, hiperbárica, Thermage) tiene reglas propias en Colombia. El sitio **no** menciona medicamentos (ni GLP-1 ni marcas). Hasta tener el concepto, `NEXT_PUBLIC_SITE_INDEXABLE` queda vacío.
