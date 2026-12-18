import type { CanalWhatsApp, Destino, Resultado } from "./tipos";

/** Proveedor falso: guarda lo "enviado" en memoria. Nunca toca la red. */
export class CanalPrueba implements CanalWhatsApp {
  readonly nombre = "prueba";
  enviados: { destino: Destino; tipo: "documento" | "texto"; contenido: string }[] = [];
  private n = 0;

  async enviarDocumento(d: Destino, doc: { url: string; nombreArchivo: string; leyenda: string }): Promise<Resultado> {
    this.enviados.push({ destino: d, tipo: "documento", contenido: `${doc.nombreArchivo} · ${doc.leyenda}` });
    return { ok: true, idMensaje: `prueba-${++this.n}` };
  }

  async enviarTexto(d: Destino, texto: string): Promise<Resultado> {
    this.enviados.push({ destino: d, tipo: "texto", contenido: texto });
    return { ok: true, idMensaje: `prueba-${++this.n}` };
  }
}
