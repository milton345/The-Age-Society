/**
 * Adaptador de WhatsApp Cloud API (Meta). ESCRITO, NO CONECTADO.
 *
 * Solo se activa con WHATSAPP_PROVIDER=meta y las llaves en el entorno, y conectar el
 * número espera el sí del Dr. Lara. 🔴 Antes de activarlo: verificar con la documentación
 * vigente de Meta la forma exacta del envío a grupos (Groups API, cuenta oficial), la
 * versión de la Graph API y las plantillas para escribir fuera de la ventana de 24 h.
 */
import type { CanalWhatsApp, Destino, Resultado } from "./tipos";

export type ConfigMeta = { token: string; phoneNumberId: string; version: string };

type Fetch = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

/** Arma el cuerpo de la petición. Separado para poder probarlo sin red. */
export function cuerpoMensaje(d: Destino, contenido: { tipo: "texto"; texto: string } | { tipo: "documento"; url: string; nombreArchivo: string; leyenda: string }) {
  const base =
    d.tipo === "grupo"
      ? { messaging_product: "whatsapp", recipient_type: "group", to: d.grupoId }
      : { messaging_product: "whatsapp", recipient_type: "individual", to: d.numero };
  return contenido.tipo === "texto"
    ? { ...base, type: "text", text: { body: contenido.texto, preview_url: false } }
    : { ...base, type: "document", document: { link: contenido.url, filename: contenido.nombreArchivo, caption: contenido.leyenda } };
}

export class CanalMeta implements CanalWhatsApp {
  readonly nombre = "meta";
  constructor(private cfg: ConfigMeta, private http: Fetch = fetch as unknown as Fetch) {}

  private async enviar(cuerpo: unknown): Promise<Resultado> {
    const url = `https://graph.facebook.com/${this.cfg.version}/${encodeURIComponent(this.cfg.phoneNumberId)}/messages`;
    try {
      const r = await this.http(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${this.cfg.token}`, "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo),
      });
      const j = (await r.json().catch(() => ({}))) as { messages?: { id?: string }[]; error?: { message?: string } };
      if (!r.ok) return { ok: false, error: `Meta ${r.status}: ${j.error?.message ?? "sin detalle"}` };
      const id = j.messages?.[0]?.id;
      return id ? { ok: true, idMensaje: id } : { ok: false, error: "Meta no devolvió id de mensaje" };
    } catch (e) {
      return { ok: false, error: `Red: ${(e as Error).message}` };
    }
  }

  enviarDocumento(d: Destino, doc: { url: string; nombreArchivo: string; leyenda: string }) {
    return this.enviar(cuerpoMensaje(d, { tipo: "documento", ...doc }));
  }

  enviarTexto(d: Destino, texto: string) {
    return this.enviar(cuerpoMensaje(d, { tipo: "texto", texto }));
  }
}
