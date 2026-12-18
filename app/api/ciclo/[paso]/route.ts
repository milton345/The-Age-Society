import { NextResponse, type NextRequest } from "next/server";
import { cronAutorizado } from "@/lib/cron";
import { siteUrl } from "@/lib/env";
import { resumidor } from "@/lib/ciclo/resumen";
import { encolarCuestionarios, generarResumenes } from "@/lib/ciclo/tareas";
import { supabaseServiceRole } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Pasos del ciclo semanal, cada uno lo llama un cron con `Authorization: Bearer CRON_SECRET`:
 *  - cuestionario (jueves 6:00 p. m. Bogotá = 23:00 UTC)
 *  - resumen      (viernes 6:00 a. m. Bogotá = 11:00 UTC)
 * La respuesta solo trae conteos (sin PHI).
 */
async function correr(req: NextRequest, { params }: { params: Promise<{ paso: string }> }) {
  if (!cronAutorizado(req.headers.get("authorization"))) return NextResponse.json({ ok: false }, { status: 401 });
  const { paso } = await params;
  const sb = supabaseServiceRole();
  if (!sb) return NextResponse.json({ ok: false, motivo: "sin configuración" }, { status: 503 });
  const ahora = new Date();
  switch (paso) {
    case "cuestionario":
      return NextResponse.json({ ok: true, paso, ...(await encolarCuestionarios(sb, ahora, siteUrl())) });
    case "resumen": {
      let r;
      try {
        r = resumidor();
      } catch (e) {
        return NextResponse.json({ ok: false, motivo: (e as Error).message }, { status: 503 });
      }
      return NextResponse.json({ ok: true, paso, ...(await generarResumenes(sb, ahora, r)) });
    }
    default:
      return NextResponse.json({ ok: false, motivo: "paso desconocido" }, { status: 404 });
  }
}

export const GET = correr;
export const POST = correr;
