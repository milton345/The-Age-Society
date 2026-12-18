import { NextResponse, type NextRequest } from "next/server";
import { firmaValida, leerMensajes, respuestaVerificacion } from "@/lib/whatsapp/entrada";
import { alarmasInmediatas } from "@/lib/ciclo/resumen";
import { supabaseServiceRole } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Verificación del webhook por Meta. Sin WHATSAPP_VERIFY_TOKEN no responde el reto. */
export async function GET(req: NextRequest) {
  const reto = respuestaVerificacion(req.nextUrl.searchParams, process.env.WHATSAPP_VERIFY_TOKEN);
  return reto ? new NextResponse(reto, { status: 200, headers: { "content-type": "text/plain" } }) : NextResponse.json({ ok: false }, { status: 403 });
}

/**
 * Mensajes entrantes. Falla cerrado: sin WHATSAPP_APP_SECRET o con firma inválida no se
 * guarda nada. La base solo guarda lo de pacientes con autorización vigente.
 */
export async function POST(req: NextRequest) {
  const crudo = await req.text();
  if (!firmaValida(crudo, req.headers.get("x-hub-signature-256"), process.env.WHATSAPP_APP_SECRET)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  let payload: unknown;
  try {
    payload = JSON.parse(crudo);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const sb = supabaseServiceRole();
  if (!sb) return NextResponse.json({ ok: false }, { status: 503 });
  let guardados = 0;
  for (const m of leerMensajes(payload)) {
    const { data } = await sb.rpc("register_whatsapp_inbound", {
      p_wa_message_id: m.waMessageId, p_from: m.de, p_group_id: m.grupoId, p_type: m.tipo, p_body: m.texto, p_received_at: m.recibidoEn,
    });
    if (!data) continue;
    guardados++;
    // Lo urgente (o una frase de autolesión) entra ya a la cola de alertas del médico.
    // La base solo lo acepta si el autor es el paciente.
    for (const codigo of alarmasInmediatas(m.texto)) {
      await sb.rpc("flag_inbound_message", { p_inbound: data, p_code: codigo });
    }
  }
  return NextResponse.json({ ok: true, guardados });
}
