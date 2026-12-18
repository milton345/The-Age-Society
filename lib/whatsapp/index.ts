import { CanalMeta } from "./meta";
import { CanalPrueba } from "./prueba";
import type { CanalWhatsApp } from "./tipos";

/**
 * Elige el canal por WHATSAPP_PROVIDER. Falla CERRADO: un nombre desconocido, o `meta`
 * sin sus llaves, no cae en otro canal.
 */
export function canalWhatsApp(env: Record<string, string | undefined> = process.env): CanalWhatsApp {
  const nombre = env.WHATSAPP_PROVIDER ?? "prueba";
  switch (nombre) {
    case "prueba":
      return new CanalPrueba();
    case "meta": {
      const token = (env.WHATSAPP_TOKEN ?? "").trim();
      const phoneNumberId = (env.WHATSAPP_PHONE_NUMBER_ID ?? "").trim();
      const version = (env.WHATSAPP_GRAPH_VERSION ?? "").trim();
      if (!token || !phoneNumberId || !/^v\d+\.\d+$/.test(version)) {
        throw new Error("WhatsApp Meta sin configurar: faltan WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID o WHATSAPP_GRAPH_VERSION.");
      }
      return new CanalMeta({ token, phoneNumberId, version });
    }
    default:
      throw new Error(`Canal de WhatsApp no habilitado: "${nombre}". Ver lib/whatsapp/tipos.ts.`);
  }
}
export * from "./tipos";
