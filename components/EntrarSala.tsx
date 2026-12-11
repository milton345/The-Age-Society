import Link from "next/link";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { proveedorVideo, puedeEntrar, type CitaParaSala } from "@/lib/video";
import { Alerta } from "@/components/Alerta";
import type { Sesion } from "@/lib/session";

/** Lógica común de entrada a la sala (paciente y médico). RLS decide si la cita es visible. */
export async function EntrarSala({ citaId, s, volver }: { citaId: string; s: Sesion; volver: string }) {
  const sb = await supabaseServer();
  if (!sb) redirect(volver);
  const { data: cita } = await sb.from("appointments").select("id, patient_id, physician_id, modality, status, starts_at, ends_at").eq("id", citaId).maybeSingle<CitaParaSala>();
  if (!cita) redirect(volver);
  const r = puedeEntrar(cita, s.userId);
  if (!r.ok) {
    return (
      <section className="stack">
        <Alerta nivel="info" titulo="Aún no puedes entrar a la videoconsulta">{r.motivo}</Alerta>
        <Link href={volver}>Volver</Link>
      </section>
    );
  }
  if (r.rol === "medico") await sb.rpc("log_access", { p_patient: cita.patient_id, p_resource: `videoconsulta:${cita.id}`, p_action: "read" });
  const prov = proveedorVideo();
  const sala = await prov.crearSala({ id: cita.id, termina: cita.ends_at });
  redirect(await prov.urlEntrada(sala, r.rol, s.userId));
}
