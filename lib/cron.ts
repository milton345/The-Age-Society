import { timingSafeEqual } from "crypto";

/**
 * Las rutas que corren solas (despacho, ciclo semanal) exigen `Authorization: Bearer
 * CRON_SECRET`. Falla cerrado: sin secreto configurado, nadie las corre.
 */
export function cronAutorizado(cabecera: string | null, secreto = process.env.CRON_SECRET): boolean {
  const s = (secreto ?? "").trim();
  const dado = (cabecera ?? "").replace(/^Bearer\s+/i, "");
  if (!s || dado.length !== s.length) return false;
  return timingSafeEqual(Buffer.from(dado), Buffer.from(s));
}
