/**
 * FOTOGRAFÍA DEL SITIO PÚBLICO.
 *
 * Dirección de arte: la de Nomádica (camino "The New Code", Presentación 02, lámina 21: rostro con
 * luz roja). Las fotos de las presentaciones de Nomádica son REFERENCIAS DE TERCEROS sin licencia:
 * no se publican. Mientras llega la sesión de fotos propia, el sitio usa fotos de stock con licencia
 * Unsplash (uso comercial permitido, sin atribución obligatoria; la damos igual).
 *
 * Reglas:
 *  - Solo archivos locales en public/fotos (nunca enlaces a servidores de terceros).
 *  - Cada archivo tiene su entrada en public/fotos/CREDITOS.md (lo verifica scripts/test_sitio.ts).
 *  - Ninguna foto se presenta como la sede, un equipo de la sede, un paciente o un miembro:
 *    donde se pueda confundir, lleva el pie "Imagen de referencia".
 *  - Unsplash no garantiza autorizaciones de modelo: antes de usarlas en pauta pagada, se
 *    reemplazan por fotos propias (*requiere validación externa*).
 */

export type FotoId = "rostro" | "panel" | "circulo" | "perfil";

export type Foto = {
  /** Anchos disponibles en public/fotos/<id>-<ancho>.webp, de mayor a menor. */
  anchos: number[];
  /** Proporción ancho/alto del original. */
  proporcion: number;
  alt: string;
  /** Punto focal para object-position. */
  foco: string;
  autor: string;
  fuente: string;
};

export const FOTOS: Record<FotoId, Foto> = {
  rostro: {
    anchos: [2000, 1000],
    proporcion: 3 / 2,
    alt: "Rostro de perfil iluminado por una luz roja, sobre fondo oscuro.",
    foco: "78% 40%",
    autor: "Butuza Gabriel",
    fuente: "https://unsplash.com/photos/z3_hizcdK7s",
  },
  panel: {
    anchos: [1600, 800],
    proporcion: 3 / 2,
    alt: "Silueta frente a un panel de luz roja.",
    foco: "60% 50%",
    autor: "Max Kolganov",
    fuente: "https://unsplash.com/photos/hGklpkQgbVM",
  },
  circulo: {
    anchos: [1200, 700],
    proporcion: 3 / 4,
    alt: "Una mano frente a un círculo de luz roja.",
    foco: "50% 45%",
    autor: "Mustafi Numann",
    fuente: "https://unsplash.com/photos/kww8nYXfiIc",
  },
  perfil: {
    anchos: [1600, 800],
    proporcion: 3 / 2,
    alt: "Persona pensativa bajo una luz roja, en penumbra.",
    foco: "45% 40%",
    autor: "Butuza Gabriel",
    fuente: "https://unsplash.com/photos/xgEK5TZ7rME",
  },
};

export function rutaFoto(id: FotoId, ancho: number): string {
  return `/fotos/${id}-${ancho}.webp`;
}

export function srcSetFoto(id: FotoId): string {
  return FOTOS[id].anchos.map((w) => `${rutaFoto(id, w)} ${w}w`).join(", ");
}
