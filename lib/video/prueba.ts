import { createHash } from "crypto";
import type { ProveedorVideo, Sala, RolSala } from "./tipos";

/**
 * Proveedor de PRUEBA: no transmite video ni audio. Sirve para recorrer el flujo
 * (cita confirmada → sala → nota) en staging. La sala es una página interna.
 * El id de sala es un hash de la cita: no expone el id ni datos del paciente.
 */
export class ProveedorPrueba implements ProveedorVideo {
  readonly nombre = "prueba";
  async crearSala(cita: { id: string; termina: string }): Promise<Sala> {
    const salaId = createHash("sha256").update(`tas-sala|${cita.id}`).digest("hex").slice(0, 16);
    return { proveedor: this.nombre, salaId, url: `/sala-prueba/${salaId}`, expiraEn: cita.termina };
  }
  async urlEntrada(sala: Sala, rol: RolSala): Promise<string> {
    return `${sala.url}?rol=${rol}`;
  }
}
