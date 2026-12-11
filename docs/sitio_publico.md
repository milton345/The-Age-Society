# Sitio público: theagesociety.com

**Rama:** `claude/sitio-publico` · **Contenido:** `lib/sitio.ts` (un solo archivo) · **Test:** `scripts/test_sitio.ts`
**Dominio y DNS:** ver `docs/dominio.md`.

El sitio vive en `app/(sitio)`: `/`, `/agenda`, `/servicios` (carta), `/membresias`, `/medicina`, `/recuperacion`, `/la-sede` y `/preguntas`. Usa la marca de Nomádica (negro, blanco, Lab Grey y Signal Red solo como acento). Mientras no haya concepto legal sobre la publicidad no se indexa (`NEXT_PUBLIC_SITE_INDEXABLE` vacío).

## Qué se tomó de remedyplace.com (solo estructura)

El 11-dic-2026 una sesión auxiliar revisó 7 páginas del sitio con un navegador automatizado: home, membresías, comparador de niveles, pase de día, carta, reserva y clubes. **No se copió ningún texto, foto, nombre de producto ni el look** (su sitio es nocturno, con serif y fotografía; el nuestro es Nomádica). Se adaptaron estos patrones:

| Patrón | Cómo quedó en TAS |
|---|---|
| Franja de anuncio arriba del encabezado | "Telemedicina desde febrero de 2027 · Agenda tu valoración →" |
| Un solo CTA de entrada repetido en todo el sitio | **Agenda tu valoración** → `/agenda`. En su caso la entrada es un pase de día; aquí es la consulta médica. |
| Barra de reserva pegada al hero, estilo hotel | Modalidad (telemedicina / sede, lista de espera) · qué buscas (valoración / control / recuperación) → `/agenda`. **No pide motivo de consulta**: sería dato de salud antes del consentimiento. |
| Mosaico de servicios en la home (una pieza grande y cuatro chicas) | Valoración en grande; laboratorios, recuperación, "por indicación médica" y la app. Luz roja abstracta en lugar de fotos, hasta tener las de Nomádica. |
| Carta con dónde, duración, precio "desde" y botón, más "por consulta" en lo médico | `/servicios`: cada fila dice cómo se reserva. Lo que requiere indicación (hiperbárica, sueros, estética médica) dice **Por valoración** y lleva a la valoración, nunca a un pago. Duración y precio salen solos cuando dejen de ser `null`. |
| Tres puertas en la reserva: recomendado / sé lo que quiero / no estoy seguro | `/agenda`: valoración (recomendada), carta, y hablar con el concierge. Muestra el paso a paso real de la app (cuenta → consentimientos → preconsulta → hora y pago). |
| "No necesitas membresía para empezar" | Titular de `/membresias` y FAQ. La valoración se paga sola. |
| Niveles que se diferencian por créditos mensuales y tarifa en lo médico, con un comparador de filas fijas | Valoración · Medicina · Club · Club Plus. Lo que requiere indicación **nunca** viene incluido: solo tarifa de miembro y solo con indicación. Contraste y crio: "dentro de tu plan" (lo fija el plan firmado, no la membresía). |
| Recorrido guiado de primera visita | `/la-sede`, "Tu primera visita": recibimiento, contraste, luz roja, masaje. "El orden y lo que incluye lo define tu plan firmado." |
| Concierge flotante | Botón a WhatsApp que **solo aparece si hay número** (`NEXT_PUBLIC_WHATSAPP_CONCIERGE`). Mensaje precargado sin datos de salud; la puerta advierte no compartirlos. |
| Venta de membresía conversacional, lista de espera | Lista de espera = crear cuenta. El aviso de apertura llega dentro del espacio del miembro (cero PHI fuera). |
| Footer en columnas | Explorar · Empieza · Fechas · Importante (123 y datos). |

**Lo que no se tomó:** el posicionamiento como club social (TAS es médico primero), las celebridades y la prensa (no hay), los eventos, la tienda y otras líneas de negocio. Tampoco los invitados en la membresía: un invitado también necesitaría tamizaje, así que queda pendiente.

**Brechas de ellos que TAS sí cubre:** qué pasa después de la visita (sección "Después de la consulta" con la app), en qué nos apoyamos (médicos con ReTHUS, protocolos con versión, fórmulas publicadas, "sin suposiciones") y dirección médica visible. **Testimonios: no.** En salud son publicidad regulada y no hay pacientes aún.

## Decisiones pendientes de TAS (el sitio dice "por definir" hasta llenarlas en `lib/sitio.ts`)

| Qué | Dónde se llena |
|---|---|
| Precio de la consulta de longevidad y de cada membresía (COP) | `PLANES[].precio` |
| Nombres definitivos de los niveles (hoy: Medicina, Club, Club Plus) | `PLANES[].nombre` |
| Créditos mensuales de luz roja y masaje por nivel | `FILAS_COMPARADOR` |
| Tarifa de miembro (% o valor) en lo que requiere indicación | `FILAS_COMPARADOR` |
| Permanencia mínima | `FILAS_COMPARADOR` |
| Precio "desde" y duración de cada servicio | `SERVICIOS[].precioDesde`, `duracionMin` |
| ¿Cupo de miembros en la sede? | No está en el sitio. Se agrega si se decide. |
| Número de WhatsApp del concierge | `NEXT_PUBLIC_WHATSAPP_CONCIERGE` en Vercel |
| Autorización escrita de Nomádica y fotos en alta resolución; bio del director médico | `public/fotos` y `lib/fotos.ts` |

## Requiere validación externa

- **Publicidad de servicios de salud** (normas colombianas de publicidad en salud; los equipos de estética médica son dispositivos médicos y su publicidad toca INVIMA): concepto legal antes de poner `NEXT_PUBLIC_SITE_INDEXABLE=true`.
- **Concierge por WhatsApp** (Ley 1581/2012): aunque el sitio advierte no compartir datos de salud, alguien puede escribirlos. Hace falta un protocolo para el equipo y un aviso de privacidad del canal.
- **Habilitación REPS de telemedicina** antes de abrir la agenda real.
- **Qué servicio cae en cada fase de la sede** (fase 1 sin habilitación; fase 2 con la IPS habilitada). El sitio pone en fase médica la consulta presencial, la medición funcional y todo lo que requiere indicación. Falta confirmar con el abogado sanitario la crio, la cama de magnetoterapia con luz roja y el masaje.
- **Fotos de las presentaciones de Nomádica:** Milton afirma que Nomádica autorizó su uso, y las publica como prueba asumiendo el riesgo. Falta la autorización por escrito con el origen y la licencia de cada foto (agencia, fotógrafo, modelo).

## Reglas que el test hace cumplir

`scripts/test_sitio.ts` falla si: aparece un medicamento o principio activo; algo de "indicación" se agenda directo o un nivel lo marca como incluido; aparece "ilimitado"; un precio, duración o crédito no es `null` o un entero positivo; hay promesas (kilos, plazos, "garantizado", "cura", "rejuvenece") o testimonios; se nombra a Remedy Place o se usan sus nombres de producto; hay imágenes externas o una foto sin crédito; falta el lenguaje del MAESTRO (consulta de longevidad, exámenes en la consulta, fases); el concierge lleva datos de salud o aparece sin número; o un enlace interno lleva a una página que no existe.

## Ronda 1 de cambios (11-dic)
- Logo oficial (estrella radial, apilado) y tipografía Instrument Sans. Ver `docs/marca/README.md`.
- Equipos según el MAESTRO del 11-dic y la sesión con los arquitectos (9-dic):
  - **Recuperación:** crio y sauna (modelos por elegir, **sin tinas de frío**), cama de magnetoterapia con paneles de luz roja, masaje.
  - **Medición:** composición corporal y VO2 máx.
  - **Por indicación:** láser terapéutico (M8), hiperbárica, sueros en salas privadas.
  - **Estética médica:** CO2 fraccionado, radiofrecuencia con microagujas y **Liftoning**. Trinity se promociona solo así, nunca como depilación.
  - **Salieron** Thermage y el láser de picosegundos. En el sitio van nombres genéricos, sin marcas.
- No se publica lo pendiente de decidir: rodillo, botas de compresión ni péptidos.
- Sede: **junio–julio de 2027, por fases** (primero el club de bienestar; después, los servicios médicos presenciales). La sede suma "Movimiento" y "Club social".
- Pie de página: "Operado por SALUTEC S.A.S."

## Ronda 1b: forma y lenguaje según Nomádica y el MAESTRO (11-dic)

**Forma.** Toma la Presentación 02 (propuestas de logotipo) y el moodboard aprobado ("The New Code — Ciencia contemporánea"):
- **Hero:** foto a sangre con luz roja sobre el rostro (lámina 21). Arriba, el folio en rojo: Medellín · The Age Society · 2027.
- **Titulares:** grandes, de peso medio, con la interletra apretada y el **punto final en rojo** (componente `Rotulo`).
- **Folio técnico** en cada bloque: "THE AGE SOCIETY · SECCIÓN" con el número de lámina ("02 / 09"). Es el componente `Folio`.
- **Bloques de la paleta:** el manifiesto va en Signal Red, "Cómo funciona" en Lab Grey, y las secciones claras en blanco. El cierre de cada página es un degradado de negro a rojo ("The future is now").
- **Mosaico de servicios:** una pieza con foto y cuatro en rojo, gris, blanco y negro, como las rejillas de aplicaciones del logo. Las etiquetas van en cajas negras, como el universo visual del moodboard.
- **Pie:** el logo horizontal a todo el ancho.
- **Fotos:** son las de las modelos de las presentaciones de Nomádica. Salen del moodboard "The New Code" y de la Presentación 02, recortadas sin textos. Por decisión de Milton se usan como prueba: él afirma que Nomádica lo autorizó y asume el riesgo. Fuente y pendientes en `public/fotos/CREDITOS.md`. Las láminas que traen pegado el logotipo de otra propuesta no se usan. Donde una foto se pueda confundir con la sede o con un equipo, lleva el pie "imagen de referencia".

**Lenguaje e información (MAESTRO 11-dic).**
- La puerta de entrada se llama **"Consulta de longevidad"**. Los botones dicen "Agenda tu consulta", no "valoración". El protocolo interno sigue siendo TAS-P01 (valoración inicial).
- **La primera consulta la hace el Dr. Milton Lara.** Lo dicen el servicio, la puerta de la agenda, el plan de entrada y las preguntas frecuentes.
- **Los exámenes se piden en la consulta**, no antes. Se quitó "panel base de longevidad" del plan de entrada: ahora dice "Orden de exámenes según tu caso". "Laboratorios" pasó a llamarse "exámenes".
- **Fases de la sede:** fase 1, club de bienestar; fase 2, servicios médicos con la IPS habilitada. Lo dicen la home, La sede, Recuperación, Membresías y la carta.
- "Médicos con registro" ya no dice "te atienden médicos": dice que **cada acto médico lo firma** un médico inscrito en el ReTHUS. Según el MAESTRO, el seguimiento lo hacen otras personas del equipo.
- El masaje se describe como "de recuperación", no "terapéutico".
- La app del paciente también usa "Consulta de longevidad" en sus etiquetas.
