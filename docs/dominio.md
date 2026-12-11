# Dominio: theagesociety.com (Porkbun)

El dominio está comprado en **Porkbun**. La app se despliega en **Vercel**. Estos pasos los hace Milton (o quien tenga acceso a Porkbun y Vercel); desde el repo no se toca el DNS.

## 1. Vercel
1. Proyecto `the-age-society` → Settings → Domains → agregar `theagesociety.com` y `www.theagesociety.com`.
2. Elegir `theagesociety.com` como principal; `www` redirige a él (308).
3. Vercel muestra los registros exactos que espera. **Usar los que muestre Vercel**: los de abajo son los habituales, pero Vercel a veces asigna valores propios del proyecto.

## 2. Porkbun → DNS del dominio
| Tipo | Host | Valor habitual | Nota |
|---|---|---|---|
| A | (vacío / `@`) | `76.76.21.21` | Apex → Vercel |
| CNAME | `www` | `cname.vercel-dns.com` | |

- Borrar en Porkbun los registros por defecto que apunten a su página de estacionamiento (ALIAS/CNAME a `pixie.porkbun.com` o similares), o chocarán con los de Vercel.
- **No** tocar los registros MX/TXT si ya hay correo configurado.
- Vercel emite el certificado TLS solo, cuando el DNS propaga (minutos a unas horas).

## 3. Variables de entorno en Vercel (Production)
- `NEXT_PUBLIC_SITE_URL=https://theagesociety.com`
- `NEXT_PUBLIC_SITE_INDEXABLE` **vacío** hasta tener el concepto legal sobre publicidad de servicios de salud (ver abajo). Con vacío, `robots.txt` bloquea todo.
- En **Preview/Staging**, `NEXT_PUBLIC_SITE_URL` = la URL de preview, e `INDEXABLE` siempre vacío.

## 4. Supabase Auth
Authentication → URL Configuration:
- Site URL: `https://theagesociety.com` (en el proyecto de **producción**, cuando exista; el actual es staging).
- Redirect URLs: `https://theagesociety.com/auth/callback`, y para staging la URL de preview de Vercel.

## 5. Wompi
- El redirect del checkout se arma con `NEXT_PUBLIC_SITE_URL` (`/m/citas?pago=enviado`).
- La URL de eventos (webhook) en el panel de Wompi: `https://theagesociety.com/api/wompi/webhook`. **Solo cuando se pase a producción**; hoy todo es sandbox.

## 6. Correo (pendiente)
Cuando se elija el proveedor de correo transaccional, agregar en Porkbun sus registros SPF, DKIM y DMARC. Los correos solo dicen "Tienes una actualización" con un enlace (cero PHI).

## Antes de abrir el sitio al público
🔴 *Requiere validación externa*: la publicidad de servicios de salud y de procedimientos (sueros, hiperbárica, Thermage) tiene reglas propias en Colombia. El sitio **no** menciona medicamentos (ni GLP-1 ni marcas). Hasta tener el concepto, `NEXT_PUBLIC_SITE_INDEXABLE` queda vacío.
