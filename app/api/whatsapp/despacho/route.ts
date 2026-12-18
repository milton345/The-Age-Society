import { NextResponse, type NextRequest } from "next/server";
import { cronAutorizado } from "@/lib/cron";
import { canalWhatsApp } from "@/lib/whatsapp";
import { despachar } from "@/lib/whatsapp/despacho";
import { repositorioSupabase } from "@/lib/whatsapp/repositorio_supabase";
import { supabaseServiceRole } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Despacha la bandeja de WhatsApp. Lo llama un cron con `Authorization: Bearer CRON_SECRET`. La respuesta no lleva PHI. */
async function correr(req: NextRequest) {
  if (!cronAutorizado(req.headers.get("authorization"))) return NextResponse.json({ ok: false }, { status: 401 });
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
