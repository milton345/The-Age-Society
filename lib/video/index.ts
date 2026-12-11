import { ProveedorPrueba } from "./prueba";
import type { ProveedorVideo } from "./tipos";

/**
 * Elige el proveedor por VIDEO_PROVIDER. Falla CERRADO: un nombre desconocido no cae en
 * un proveedor por defecto (sería mandar una consulta médica por un canal no evaluado).
 */
export function proveedorVideo(nombre = process.env.VIDEO_PROVIDER ?? "prueba"): ProveedorVideo {
  switch (nombre) {
    case "prueba":
      return new ProveedorPrueba();
    default:
      throw new Error(`Proveedor de video no habilitado: "${nombre}". Ver lib/video/tipos.ts.`);
  }
}
export * from "./tipos";
