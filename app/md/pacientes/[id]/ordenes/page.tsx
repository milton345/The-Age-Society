import Link from "next/link";
import { redirect } from "next/navigation";
import { abrirHistoria } from "@/lib/md";
import { ANALITO, ANALITOS, CONDICIONES_TOMA, PANELES, P03_VERSION, analitosDeOrden } from "@/lib/protocolos/p03";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { fecha, fechaHora } from "@/lib/fechas";
import { Alerta } from "@/components/Alerta";

export const dynamic = "force-dynamic";

async function crear(fd: FormData) {
  "use server";
  const s = await requireRole(["physician"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/md");
  const pid = String(fd.get("patient_id"));
  const paneles = fd.getAll("panel").map(String).filter((p) => p !== "C");
  const extras = fd.getAll("extra").map(String);
  let analitos: string[];
  try { analitos = analitosDeOrden(paneles, extras); } catch (e) { redirect(`/md/pacientes/${pid}/ordenes?error=${encodeURIComponent(String(e))}`); }
  if (analitos.length === 0) redirect(`/md/pacientes/${pid}/ordenes?error=${encodeURIComponent("Orden vacía")}`);
  const status = fd.get("accion") === "firmar" ? "firmado" : "borrador";
  const { error } = await sb.from("lab_orders").insert({ patient_id: pid, physician_id: s.userId, panels: paneles, analytes: analitos, protocol_version: P03_VERSION, notes: String(fd.get("notas") ?? ""), status });
  redirect(`/md/pacientes/${pid}/ordenes${error ? "?error=" + encodeURIComponent(error.message) : ""}`);
}

async function firmar(fd: FormData) {
  "use server";
  await requireRole(["physician"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/md");
  const pid = String(fd.get("patient_id"));
  const { error } = await sb.from("lab_orders").update({ status: "firmado" }).eq("id", String(fd.get("orden")));
  redirect(`/md/pacientes/${pid}/ordenes${error ? "?error=" + encodeURIComponent(error.message) : ""}`);
}

export default async function Ordenes({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { sb, paciente } = await abrirHistoria(id, "ordenes");
  const { data: ordenes } = await sb.from("lab_orders").select("*").eq("patient_id", id).order("created_at", { ascending: false });
  return (
    <div className="stack">
      <p className="mono"><Link href={`/md/pacientes/${id}`}>← {paciente.full_name}</Link></p>
      <h1 style={{ fontSize: 20 }}>Órdenes de laboratorio · TAS-P03 v{P03_VERSION}</h1>
      {sp.error && <Alerta nivel="urgente" titulo="No se pudo">{sp.error}</Alerta>}
      <form action={crear} className="card">
        <input type="hidden" name="patient_id" value={id} />
        <fieldset>
          <legend>Paneles</legend>
          {PANELES.map((p) => (
            <label key={p.id} className="check">
              <input type="checkbox" name="panel" value={p.id} disabled={!p.definido || p.id === "D"} defaultChecked={p.id === "A"} />
              <span><strong>Panel {p.id}</strong> · {p.nombre}{p.nota ? ` — ${p.nota}` : ""}</span>
            </label>
          ))}
        </fieldset>
        <details>
          <summary>Analitos individuales (Panel D / a criterio)</summary>
          <div className="grid-2">
            {ANALITOS.map((a) => <label key={a.codigo} className="check"><input type="checkbox" name="extra" value={a.codigo} /> {a.nombre} ({a.unidad})</label>)}
          </div>
        </details>
        <label htmlFor="notas">Notas para el laboratorio</label>
        <textarea id="notas" name="notas" />
        <p className="muted" style={{ fontSize: 12 }}>Condiciones de la toma que la app envía al paciente: {CONDICIONES_TOMA.join(" ")}</p>
        <div className="row">
          <button className="btn btn-dark" type="submit" name="accion" value="borrador">Guardar borrador</button>
          <button className="btn btn-primary" type="submit" name="accion" value="firmar">Firmar orden</button>
        </div>
      </form>
      <table className="dense">
        <thead><tr><th>Fecha</th><th>Paneles</th><th>Analitos</th><th>Estado</th><th></th></tr></thead>
        <tbody>
          {(ordenes ?? []).map((o) => (
            <tr key={o.id}>
              <td>{fecha(o.created_at)}</td><td>{o.panels.join("+") || "—"}</td>
              <td style={{ maxWidth: 420 }}>{(o.analytes as string[]).map((a) => ANALITO.get(a)?.nombre ?? a).join(", ")}</td>
              <td>{o.status === "firmado" ? `Firmada · ReTHUS ${o.signed_rethus} · ${fechaHora(o.signed_at)}` : "Borrador"}</td>
              <td>{o.status === "borrador" && <form action={firmar}><input type="hidden" name="patient_id" value={id} /><input type="hidden" name="orden" value={o.id} /><button className="btn" type="submit">Firmar</button></form>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
