import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "crypto";
import { canalWhatsApp } from "@/lib/whatsapp";
import { despachar } from "@/lib/whatsapp/despacho";
import { repositorioSupabase } from "@/lib/whatsapp/repositorio_supabase";
import { supabaseServiceRole } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Despacha la bandeja de WhatsApp. Lo llama un cron con `Authorization: Bearer CRON_SECRET`.
 * Falla cerrado: sin secreto configurado, nadie despacha. La respuesta no lleva PHI.
 */
function autorizado(req: NextRequest): boolean {
  const s = (process.env.CRON_SECRET ?? "").trim();
  const dado = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!s || dado.length !== s.length) return false;
  return timingSafeEqual(Buffer.from(dado), Buffer.from(s));
}

async function correr(req: NextRequest) {
  if (!autorizado(req)) return NextResponse.json({ ok: false }, { status: 401 });
  const sb = supabaseServiceRole();
  if (!sb) return NextResponse.json({ ok: false, motivo: "sin configuración" }, { status: 503 });
  let canal;
  try {
    canal = canalWhatsApp();
  } catch (e) {
    return NextResponse.json({ ok: false, motivo: (e as Error).message }, { status: 503 });
  }
  const r = await despachar(repositorioSupabase(sb), canal);
  return NextResponse.json({ ok: true, canal: canal.nombre, revisados: r.revisados, enviados: r.enviados, errores: r.errores });
}

export const GET = correr;
export const POST = correr;
