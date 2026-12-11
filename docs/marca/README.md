# Marca The Age Society → interfaz

**Fuente:** el estudio Nomádica (Catalina Rubio, Ana Rubio). El manual de marca **todavía no está entregado** (entrega prevista: 2.ª–3.ª semana de diciembre de 2026). Nomádica también diseña **las aplicaciones de UI** que Milton pidió el 26-nov. Lo que sigue es lo aprobado hasta el 9-dic-2026. **Cuando llegue el manual, este archivo se reemplaza por él.**

## Lo aprobado

- **Nombre:** The Age Society (green light del 9-nov, con concepto de registrabilidad de BrandOn). Sigla: **TAS**.
- **Camino creativo:** *The New Code — Ciencia contemporánea*. Personalidad: **precisa, contemporánea, técnica, sofisticada**. Universo: ciencia, precisión, innovación, tecnología, fotografía editorial, rojo como acento. "Alejándose de los códigos clínicos tradicionales."
- **Logo:** **estrella radial** (convergencia de letras "A"; brújula y activación vital) + "The Age Society" en una sans geométrica de trazo uniforme. Elegido el 2-dic y confirmado el 9-dic con su tipografía. Ver `logo_elegido_2026-12-02.jpg` y `logo_estrella_radial-*.png`.
- **Paleta:**

| Token | Hex | Uso en la UI |
|---|---|---|
| `--tas-red` (Signal Red) | `#FF1E00` | **Solo acento**: un CTA principal por pantalla, el indicador activo, la estrella. Nunca en fondos grandes de la app clínica. Milton: "rojo es too much" (para uniformes); en la UI, el rojo dosificado |
| `--tas-black` | `#000000` | Fondo del modo oscuro (app del paciente, momentos "club") y texto principal |
| `--tas-white` | `#FFFFFF` | Fondo de la app del médico y de las vistas de datos |
| `--tas-lab-grey` (Lab Grey) | `#C8D1DA` | Superficies, separadores, estados neutros |

## Traducción a producto (propuesta; validar con Nomádica)

- **App del paciente:** editorial, oscura en los momentos de marca (inicio, logros, edad biológica) y clara en los datos. "Números grandes como protagonistas" (edad biológica, fuerza, tendencia). Fotografía editorial, no stock médico.
- **App del médico:** blanca, densa, sobria y técnica; el rojo solo para alertas activas y la acción primaria. La legibilidad clínica manda sobre la marca.
- 🔴 **Conflicto a resolver:** el rojo de marca coincide con el rojo semántico de "alerta/urgente". En la app del médico, las alertas urgentes necesitan un tratamiento que no se confunda con la decoración de marca (icono + texto + posición, no solo color). Se le pregunta a Nomádica.
- **Interiores** (Plan Centro §7): concreto, inox, brutalismo japonés a la manera de Tadao Ando; "nada que parezca salud tradicional ni spa". La UI debe sentirse de la misma familia: aire, contraste y rigor.

## Pendiente de Nomádica

1. Archivos fuente del logo (SVG) y **nombre y licencia de la tipografía**.
2. Manual: tipografía secundaria y de texto, retícula, iconografía, fotografía.
3. Las piezas de UI que están diseñando (cuántas pantallas, en qué formato: Figma o PDF).

## Logo y tipografía (11-dic-2026)
- **Logo elegido: concepto 1, "Estrella radial"** (`Logos_TheAgeSociety_Nomadica.pdf`, p. 1–2). La versión principal es la **apilada** (estrella de molinete + "The Age / Society"); la de una línea queda como alternativa.
- El PDF de Nomádica es una imagen rasterizada (sin vectores). Los trazados de `lib/marca.ts` y `public/marca/*.svg` se calcaron con potrace a 11384 px. 🔴 **Pedir a Nomádica el SVG/AI fuente** y reemplazar los trazados (los componentes no cambian).
- Favicon: la estrella en Signal Red (`app/icon.svg`).
- **Tipografía:** "la misma del logo". Nomádica no dio el nombre. La sustituta libre más parecida es **Instrument Sans** (OFL), y está en el único token `--tas-font-sans`. 🔴 Confirmar con Nomádica el nombre real y su licencia web.

## Forma del sitio y fotografía (11-dic-2026, ronda 1b)
- El sitio sigue la **Presentación 02** y el moodboard aprobado. Los detalles están en `docs/sitio_publico.md`, sección "Ronda 1b".
- En el **sitio**, el rojo puede ser fondo de un bloque, como lo usa Nomádica. En la **app clínica** sigue siendo solo acento.
- El texto pequeño sobre rojo va en negro, porque el blanco sobre #FF1E00 no pasa AA. El texto blanco sobre rojo solo se usa en titulares grandes.
- **Fotografía:** son las de las modelos de las presentaciones de Nomádica (rostros con luz roja, retícula de cruces, tela roja). Milton afirma que Nomádica autorizó su uso y las publica como prueba. 🔴 **Pedir a Nomádica (sesión 15-dic) la autorización escrita y los archivos en alta resolución.** Hoy salen de los PDF y miden hasta 1680 px.
