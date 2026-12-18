/**
 * DESPACHO DE LA BANDEJA `whatsapp_outbox`.
 *
 * Toma lo pendiente cuya hora ya llegó, busca el destino (grupo activo o, mientras Meta no
 * habilite grupos, el número del paciente), envía y marca. La base vuelve a revisar la
 * autorización al marcar `enviado`: si el paciente revocó entre medio, marcar falla y el
 * envío queda en error en vez de salir dos veces o quedar colgado.
 *
 * Puro respecto a la base: recibe un `Repositorio` (Supabase en producción, uno falso en
 * las pruebas) y un `CanalWhatsApp`.
 */
import { leyendaPdf, type TipoEnvio } from "../whatsapp_seguimiento";
import type { CanalWhatsApp, Destino, Resultado } from "./tipos";

export type Pendiente = {
  id: string;
  patient_id: string;
  kind: TipoEnvio;
  plan_document_id: string | null;
  body: string | null;
};

export interface Repositorio {
  pendientes(limite: number, ahora: Date): Promise<Pendiente[]>;
  destino(patientId: string): Promise<Destino | null>;
  /** Enlace firmado y corto al PDF, con la semana del plan para la leyenda. */
  pdf(planDocumentId: string): Promise<{ url: string; semana: number; nombreArchivo: string } | null>;
  marcarEnviado(id: string, idMensaje: string): Promise<{ ok: boolean; error?: string }>;
  marcarError(id: string, error: string): Promise<void>;
}

export type Resumen = { revisados: number; enviados: number; errores: number; detalle: { id: string; estado: "enviado" | "error"; motivo?: string }[] };

export async function despachar(repo: Repositorio, canal: CanalWhatsApp, opciones: { limite?: number; ahora?: Date } = {}): Promise<Resumen> {
  const pendientes = await repo.pendientes(opciones.limite ?? 50, opciones.ahora ?? new Date());
  const r: Resumen = { revisados: pendientes.length, enviados: 0, errores: 0, detalle: [] };

  for (const p of pendientes) {
    const fallar = async (motivo: string) => {
      await repo.marcarError(p.id, motivo);
      r.errores++;
      r.detalle.push({ id: p.id, estado: "error", motivo });
    };

    const destino = await repo.destino(p.patient_id);
    if (!destino) {
      await fallar("Sin destino: ni grupo activo ni número válido del paciente.");
      continue;
    }

    let res: Resultado;
    if (p.kind === "plan_nutricion_pdf" || p.kind === "plan_ejercicio_pdf") {
      const doc = p.plan_document_id ? await repo.pdf(p.plan_document_id) : null;
      if (!doc) {
        await fallar("No se encontró el PDF del plan.");
        continue;
      }
      res = await canal.enviarDocumento(destino, { url: doc.url, nombreArchivo: doc.nombreArchivo, leyenda: leyendaPdf(p.kind, doc.semana) });
    } else {
      res = await canal.enviarTexto(destino, p.body ?? "");
    }

    if ("error" in res) {
      await fallar(res.error);
      continue;
    }
    const m = await repo.marcarEnviado(p.id, res.idMensaje);
    if (m.ok === false) {
      // Salió por el canal pero la base no lo aceptó (p. ej., revocó en ese instante).
      await fallar(`Enviado por el canal, pero la base lo rechazó: ${m.error ?? "sin detalle"}`);
      continue;
    }
    r.enviados++;
    r.detalle.push({ id: p.id, estado: "enviado" });
  }
  return r;
}
