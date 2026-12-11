import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { ALARMA, slaVencido } from "@/lib/alarmas";
import { fechaHora } from "@/lib/fechas";
import { Alerta } from "@/components/Alerta";

export const dynamic = "force-dynamic";

async function acuse(fd: FormData) {
  "use server";
  await requireRole(["physician"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/md");
  const { error } = await sb.rpc("ack_red_flag", { p_event: String(fd.get("ev")), p_action: String(fd.get("accion") ?? ""), p_close: fd.get("cerrar") === "on" });
  redirect(`/md/alertas${error ? "?error=" + encodeURIComponent(error.message) : ""}`);
}

/** COLA DE RED FLAGS con SLA y acuse (P02 §4). El SLA se mide: queda quién, cuándo y qué. */
export default async function Alertas({ searchParams }: { searchParams: Promise<{ error?: string; ver?: string }> }) {
  await requireRole(["physician"]);
  const sp = await searchParams;
  const sb = await supabaseServer();
  if (!sb) return <p>Sin configuración.</p>;
  let q = sb.from("red_flag_events").select("*").order("sla_due_at").limit(200);
  if (sp.ver !== "todas") q = q.is("closed_at", null);
  const { data: eventos } = await q;
  const ids = [...new Set((eventos ?? []).map((e) => e.patient_id))];
  const { data: perfiles } = ids.length ? await sb.from("profiles").select("id, full_name").in("id", ids) : { data: [] };
  const nombre = new Map((perfiles ?? []).map((p) => [p.id, p.full_name]));
  const ahora = new Date();
  const cerradas = (eventos ?? []).filter((e) => e.acked_at);
  const cumplidas = cerradas.filter((e) => !slaVencido(e.detected_at, ALARMA.get(e.code)?.slaHoras ?? 4, e.acked_at)).length;
  return (
    <section className="stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 style={{ fontSize: 22 }}>Alertas</h1>
        <span className="mono">{cerradas.length ? `SLA cumplido ${cumplidas}/${cerradas.length}` : "Sin acuses aún"} · <Link href={sp.ver === "todas" ? "/md/alertas" : "/md/alertas?ver=todas"}>{sp.ver === "todas" ? "Solo abiertas" : "Ver todas"}</Link></span>
      </div>
      {sp.error && <Alerta nivel="info" titulo="No se registró el acuse">{sp.error}</Alerta>}
      {(eventos ?? []).length === 0 && <p className="muted">Sin alertas abiertas.</p>}
      {(eventos ?? []).map((e) => {
        const a = ALARMA.get(e.code);
        const vencido = slaVencido(e.detected_at, a?.slaHoras ?? 4, e.acked_at, ahora);
        return (
          <div key={e.id} className="card" style={{ padding: 0 }}>
            <Alerta nivel={e.level === "urgente" ? "urgente" : "prioritario"} titulo={`${nombre.get(e.patient_id) ?? "Paciente"} · ${a?.texto ?? e.code}`}>
              <span style={{ fontSize: 13 }}>
                Detectada {fechaHora(e.detected_at)} · SLA {a?.slaHoras ?? "?"} h (vence {fechaHora(e.sla_due_at)}){vencido && !e.acked_at ? " · ⚠ SLA VENCIDO" : ""}
                {e.acked_at ? ` · Acuse ${fechaHora(e.acked_at)}${vencido ? " (fuera de SLA)" : ""}` : ""}
                {e.closed_at ? ` · Cerrada ${fechaHora(e.closed_at)}` : ""}
              </span>
              {e.action_taken && <p style={{ whiteSpace: "pre-wrap", fontSize: 13, margin: "6px 0 0" }}>{e.action_taken}</p>}
            </Alerta>
            {!e.closed_at && (
              <form action={acuse} style={{ padding: "0 12px 12px" }}>
                <input type="hidden" name="ev" value={e.id} />
                <label htmlFor={`a${e.id}`}>Qué se hizo (queda registrado)</label>
                <input id={`a${e.id}`} name="accion" required minLength={5} placeholder="Ej.: llamada 14:20, remitida a urgencias" />
                <div className="row" style={{ marginTop: 6 }}>
                  <label className="check" style={{ margin: 0 }}><input type="checkbox" name="cerrar" /> Cerrar</label>
                  <button className="btn btn-primary" type="submit">{e.acked_at ? "Registrar acción" : "Dar acuse"}</button>
                  <Link href={`/md/pacientes/${e.patient_id}`}>Ficha →</Link>
                </div>
              </form>
            )}
          </div>
        );
      })}
    </section>
  );
}
