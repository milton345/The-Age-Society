/**
 * PDF MÍNIMO, SIN DEPENDENCIAS.
 *
 * Escribe un PDF 1.4 de texto con las fuentes estándar Helvetica y Helvetica-Bold
 * (WinAnsiEncoding: cubre tildes, ñ, ¿ y ¡). No incrusta fuentes ni imágenes, no usa
 * compresión y no pone fechas propias: la MISMA entrada da los MISMOS bytes, así que el
 * hash que se guarda en `plan_documents.sha256` identifica el documento.
 *
 * Se eligió esto en vez de una librería para no sumar dependencias a la app clínica por
 * dos documentos de texto. Si un día hace falta tipografía de marca o imágenes, se cambia
 * aquí sin tocar a quien lo usa.
 */

export type Bloque =
  | { t: "titulo"; texto: string }
  | { t: "subtitulo"; texto: string }
  | { t: "parrafo"; texto: string; gris?: boolean; tam?: number }
  | { t: "vineta"; texto: string }
  | { t: "dato"; etiqueta: string; valor: string }
  | { t: "separador" }
  | { t: "espacio"; alto?: number }
  | { t: "salto" };

export type DocumentoPdf = {
  /** Metadato /Title del PDF. */
  titulo: string;
  /** Línea pequeña en la banda negra de cada página. */
  encabezado: string;
  /** Pie de cada página (firma, advertencia). Se le suma "Página n de N". */
  pie: string;
  bloques: Bloque[];
};

const A4 = { w: 595.28, h: 841.89 };
const M = { izq: 48, der: 48, arriba: 96, abajo: 64 };
const ANCHO_UTIL = A4.w - M.izq - M.der;

// Colores de marca (Nomádica): negro, blanco, Signal Red y gris de laboratorio.
const NEGRO = "0 0 0";
const ROJO = "1 0.118 0";
const GRIS = "0.357 0.388 0.42";
const GRIS_CLARO = "0.784 0.82 0.855";

// Anchos AFM de Helvetica y Helvetica-Bold (32–126), en milésimas de em.
const W_REG = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const W_BOLD = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];

/** Unicode → byte WinAnsi. Lo que no existe en WinAnsi se aproxima o se cambia por "?". */
const ESPECIALES: Record<string, number> = {
  "€": 0x80, "‚": 0x82, "„": 0x84, "…": 0x85, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94,
  "•": 0x95, "–": 0x96, "—": 0x97, "™": 0x99,
};
const APROXIMAR: Record<string, string> = { "→": "->", "≈": "~", "≥": ">=", "≤": "<=", "✓": "-", "×": "x", "\u00a0": " " };

export function aWinAnsi(texto: string): number[] {
  const out: number[] = [];
  for (const ch of texto.normalize("NFC")) {
    const aprox = APROXIMAR[ch];
    if (aprox !== undefined) {
      for (const c of aprox) out.push(c.charCodeAt(0));
      continue;
    }
    const cp = ch.codePointAt(0) ?? 63;
    if (cp >= 32 && cp <= 126) out.push(cp);
    else if (cp >= 0xa0 && cp <= 0xff) out.push(cp);
    else if (ESPECIALES[ch] !== undefined) out.push(ESPECIALES[ch]);
    else if (ch === "\n" || ch === "\t") out.push(32);
    else if (cp >= 0x1f000 || (cp >= 0x2600 && cp <= 0x27bf)) continue; // emoji: fuera
    else out.push(63);
  }
  return out;
}

function anchoByte(b: number, negrita: boolean): number {
  const tabla = negrita ? W_BOLD : W_REG;
  if (b >= 32 && b <= 126) return tabla[b - 32];
  if (b >= 0xc0) return 600; // letras con tilde: ancho de la base, redondeado arriba
  return 556;
}

export function anchoTexto(texto: string, tam: number, negrita = false): number {
  return (aWinAnsi(texto).reduce((s, b) => s + anchoByte(b, negrita), 0) * tam) / 1000;
}

/** Parte un texto en líneas que caben en `ancho` puntos. Una palabra más larga que la línea se corta. */
export function partir(texto: string, tam: number, ancho: number, negrita = false): string[] {
  const lineas: string[] = [];
  for (const parrafo of texto.split("\n")) {
    const palabras = parrafo.split(/\s+/).filter(Boolean);
    let linea = "";
    for (const p of palabras) {
      const prueba = linea ? `${linea} ${p}` : p;
      if (anchoTexto(prueba, tam, negrita) <= ancho) {
        linea = prueba;
        continue;
      }
      if (linea) lineas.push(linea);
      let resto = p;
      while (anchoTexto(resto, tam, negrita) > ancho) {
        let corte = resto.length - 1;
        while (corte > 1 && anchoTexto(resto.slice(0, corte), tam, negrita) > ancho) corte--;
        lineas.push(resto.slice(0, corte));
        resto = resto.slice(corte);
      }
      linea = resto;
    }
    lineas.push(linea);
  }
  return lineas;
}

/** Cadena literal PDF en ASCII puro: paréntesis y barra escapados; bytes altos en octal. */
function literal(texto: string): string {
  let s = "(";
  for (const b of aWinAnsi(texto)) {
    if (b === 0x28 || b === 0x29 || b === 0x5c) s += "\\" + String.fromCharCode(b);
    else if (b < 32 || b > 126) s += "\\" + b.toString(8).padStart(3, "0");
    else s += String.fromCharCode(b);
  }
  return s + ")";
}

const n2 = (x: number) => (Math.round(x * 100) / 100).toString();

type Pagina = string[];

class Maquetador {
  paginas: Pagina[] = [];
  y = 0;
  /** Texto plano renderizado, en orden: sirve a las pruebas y a quien audite el contenido. */
  lineas: string[] = [];

  constructor() {
    this.nueva();
  }

  private get actual(): Pagina {
    return this.paginas[this.paginas.length - 1];
  }

  nueva() {
    this.paginas.push([]);
    this.y = A4.h - M.arriba;
  }

  asegurar(alto: number) {
    if (this.y - alto < M.abajo) this.nueva();
  }

  texto(x: number, y: number, s: string, tam: number, negrita: boolean, color: string) {
    this.actual.push(`BT ${color} rg /${negrita ? "F2" : "F1"} ${n2(tam)} Tf ${n2(x)} ${n2(y)} Td ${literal(s)} Tj ET`);
  }

  rect(x: number, y: number, w: number, h: number, color: string) {
    this.actual.push(`${color} rg ${n2(x)} ${n2(y)} ${n2(w)} ${n2(h)} re f`);
  }

  linea(x1: number, y1: number, x2: number, y2: number, color: string, grosor = 0.5) {
    this.actual.push(`${color} RG ${n2(grosor)} w ${n2(x1)} ${n2(y1)} m ${n2(x2)} ${n2(y2)} l S`);
  }

  escribir(texto: string, tam: number, negrita: boolean, color: string, sangria = 0, interlineado = 1.35) {
    const alto = tam * interlineado;
    for (const l of partir(texto, tam, ANCHO_UTIL - sangria, negrita)) {
      this.asegurar(alto);
      this.y -= alto;
      this.texto(M.izq + sangria, this.y, l, tam, negrita, color);
      this.lineas.push(l);
    }
  }

  bloque(b: Bloque) {
    switch (b.t) {
      case "titulo":
        this.asegurar(40);
        this.y -= 8;
        this.escribir(b.texto, 20, true, NEGRO, 0, 1.2);
        this.y -= 6;
        return;
      case "subtitulo":
        this.asegurar(44);
        this.y -= 10;
        this.rect(M.izq, this.y - 13, 3, 11, ROJO);
        this.escribir(b.texto, 12, true, NEGRO, 10, 1.3);
        this.y -= 4;
        return;
      case "parrafo":
        this.escribir(b.texto, b.tam ?? 10, false, b.gris ? GRIS : NEGRO);
        this.y -= 3;
        return;
      case "vineta": {
        const tam = 10;
        const lineas = partir(b.texto, tam, ANCHO_UTIL - 14, false);
        lineas.forEach((l, i) => {
          this.asegurar(tam * 1.35);
          this.y -= tam * 1.35;
          if (i === 0) this.texto(M.izq + 2, this.y, "•", tam, true, NEGRO);
          this.texto(M.izq + 14, this.y, l, tam, false, NEGRO);
          this.lineas.push(i === 0 ? `• ${l}` : l);
        });
        this.y -= 1;
        return;
      }
      case "dato": {
        const tam = 10;
        this.asegurar(tam * 1.5);
        this.y -= tam * 1.5;
        this.texto(M.izq, this.y, b.etiqueta, 8, true, GRIS);
        const valor = partir(b.valor, tam, ANCHO_UTIL - 150, false);
        this.texto(M.izq + 150, this.y, valor[0] ?? "", tam, false, NEGRO);
        this.lineas.push(`${b.etiqueta}: ${b.valor}`);
        for (const l of valor.slice(1)) {
          this.asegurar(tam * 1.35);
          this.y -= tam * 1.35;
          this.texto(M.izq + 150, this.y, l, tam, false, NEGRO);
        }
        return;
      }
      case "separador":
        this.asegurar(14);
        this.y -= 7;
        this.linea(M.izq, this.y, A4.w - M.der, this.y, GRIS_CLARO);
        this.y -= 7;
        return;
      case "espacio":
        this.y -= b.alto ?? 8;
        return;
      case "salto":
        this.nueva();
        return;
    }
  }
}

/** Arma el PDF. Devuelve los bytes y las líneas de texto que quedaron escritas. */
export function construirPdf(doc: DocumentoPdf): { bytes: Uint8Array; lineas: string[]; paginas: number } {
  const m = new Maquetador();
  for (const b of doc.bloques) m.bloque(b);
  // Una página que quedó vacía al final (por un "salto" al cierre) no se imprime.
  if (m.paginas.length > 1 && m.paginas[m.paginas.length - 1].length === 0) m.paginas.pop();

  const total = m.paginas.length;
  const contenidos = m.paginas.map((ops, i) => {
    const marco: string[] = [];
    // Banda negra superior con el nombre y el encabezado del documento.
    marco.push(`${NEGRO} rg 0 ${n2(A4.h - 56)} ${n2(A4.w)} 56 re f`);
    marco.push(`BT ${"1 1 1"} rg /F2 11 Tf ${M.izq} ${n2(A4.h - 33)} Td ${literal("THE AGE SOCIETY")} Tj ET`);
    marco.push(`${ROJO} rg ${n2(A4.w - M.der - 6)} ${n2(A4.h - 34)} 6 6 re f`);
    marco.push(`BT ${GRIS_CLARO} rg /F1 8 Tf ${M.izq} ${n2(A4.h - 47)} Td ${literal(doc.encabezado)} Tj ET`);
    // Pie.
    const pie = partir(doc.pie, 7, ANCHO_UTIL - 70, false);
    pie.forEach((l, j) => {
      marco.push(`BT ${GRIS} rg /F1 7 Tf ${M.izq} ${n2(36 - j * 9)} Td ${literal(l)} Tj ET`);
    });
    marco.push(`BT ${GRIS} rg /F1 7 Tf ${n2(A4.w - M.der - 60)} 36 Td ${literal(`Página ${i + 1} de ${total}`)} Tj ET`);
    marco.push(`${GRIS_CLARO} RG 0.5 w ${M.izq} 46 m ${n2(A4.w - M.der)} 46 l S`);
    return [...marco, ...ops].join("\n");
  });

  // Objetos: 1 catálogo, 2 páginas, 3–4 fuentes, 5 info, luego (página, contenido) × N.
  const objs: string[] = [];
  const kids = contenidos.map((_, i) => `${6 + i * 2} 0 R`).join(" ");
  objs.push("<< /Type /Catalog /Pages 2 0 R >>");
  objs.push(`<< /Type /Pages /Kids [${kids}] /Count ${total} >>`);
  objs.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  objs.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  objs.push(`<< /Title ${literal(doc.titulo)} /Producer (The Age Society) >>`);
  contenidos.forEach((c, i) => {
    objs.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n2(A4.w)} ${n2(A4.h)}] ` +
        `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`,
    );
    objs.push(`<< /Length ${c.length} >>\nstream\n${c}\nendstream`);
  });

  // Todo es ASCII: la longitud en caracteres es la longitud en bytes.
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) out += `${String(off).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i);
  return { bytes, lineas: m.lineas, paginas: total };
}
