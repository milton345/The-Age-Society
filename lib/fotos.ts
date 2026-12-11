/**
 * FOTOGRAFÍA DEL SITIO PÚBLICO.
 *
 * Fuente: las presentaciones de Nomádica (moodboard aprobado "The New Code" y Presentación 02,
 * propuestas de logotipo). El 11-dic-2026 Milton Lara afirmó que Nomádica le confirmó que puede
 * usar las fotos de esas modelos, y pidió usarlas como prueba asumiendo el riesgo.
 * 🔴 Pedir a Nomádica la autorización por escrito (origen y licencia de cada foto) y los
 * archivos en alta resolución: las de aquí se sacaron de los PDF (≤ 1680 px).
 *
 * Reglas:
 *  - Solo archivos locales en public/fotos (nunca enlaces a servidores de terceros).
 *  - Cada archivo tiene su entrada en public/fotos/CREDITOS.md (lo verifica scripts/test_sitio.ts).
 *  - Ninguna foto se presenta como la sede, un equipo de la sede, un paciente o un miembro:
 *    donde se pueda confundir, lleva el pie "imagen de referencia".
 *  - No se usan las láminas que traen un logotipo de otra propuesta pegado encima.
 */

export type FotoId = "luz" | "panel" | "precision" | "capucha" | "tela" | "perfil" | "trio";

export type Foto = {
  /** Anchos disponibles en public/fotos/<id>-<ancho>.webp, de mayor a menor. */
  anchos: number[];
  /** Proporción ancho/alto del archivo. */
  proporcion: number;
  alt: string;
  /** Punto focal para object-position. */
  foco: string;
  /** De qué presentación de Nomádica y de qué lámina sale. */
  fuente: string;
};

const MOODBOARD = "Nomádica · Moodboard clínica de longevidad, camino 01 \"The New Code\"";
const LOGOS = "Nomádica · Presentación 02, propuestas de logotipo";

export const FOTOS: Record<FotoId, Foto> = {
  luz: {
    anchos: [697, 400],
    proporcion: 697 / 900,
    alt: "Rostro de una mujer con puntos de luz roja sobre la piel.",
    foco: "50% 35%",
    fuente: `${MOODBOARD}, láminas 2 y 3`,
  },
  panel: {
    anchos: [736, 400],
    proporcion: 736 / 1096,
    alt: "Rostro con los ojos cerrados junto a un panel de luz roja.",
    foco: "45% 40%",
    fuente: `${MOODBOARD}, láminas 2 y 3`,
  },
  precision: {
    anchos: [1080, 600],
    proporcion: 1080 / 1350,
    alt: "Cabeza de perfil con una retícula de cruces de luz roja proyectada sobre el rostro.",
    foco: "50% 40%",
    fuente: `${MOODBOARD}, lámina 3`,
  },
  capucha: {
    anchos: [640, 360],
    proporcion: 640 / 815,
    alt: "Rostro con los ojos cerrados, iluminado de rojo, sobre fondo negro.",
    foco: "50% 30%",
    fuente: `${MOODBOARD}, lámina 3`,
  },
  tela: {
    anchos: [1680, 900],
    proporcion: 1680 / 825,
    alt: "Figura envuelta en tela roja contra un cielo claro.",
    foco: "45% 40%",
    fuente: `${LOGOS}, láminas 16, 17 y 19 (recortada sin textos)`,
  },
  perfil: {
    anchos: [1200, 640],
    proporcion: 1200 / 1555,
    alt: "Mujer de perfil con la cabeza hacia atrás y luz roja sobre el cuello.",
    foco: "50% 40%",
    fuente: `${MOODBOARD}, lámina 3`,
  },
  trio: {
    anchos: [960, 520],
    proporcion: 960 / 1194,
    alt: "Tres mujeres abrazadas, retrato editorial sobre fondo claro.",
    foco: "50% 40%",
    fuente: `${MOODBOARD}, lámina 3`,
  },
};

export function rutaFoto(id: FotoId, ancho: number): string {
  return `/fotos/${id}-${ancho}.webp`;
}

export function srcSetFoto(id: FotoId): string {
  return FOTOS[id].anchos.map((w) => `${rutaFoto(id, w)} ${w}w`).join(", ");
}
