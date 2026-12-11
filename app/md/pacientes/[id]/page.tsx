import Link from "next/link";
import { redirect } from "next/navigation";
import { abrirHistoria, ultimaPreconsulta } from "@/lib/md";
import { ResumenPreconsulta } from "@/components/ResumenPreconsulta";
import { fecha, fechaHora } from "@/lib/fechas";
import { PLANTILLAS } from "@/lib/protocolos";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function nuevaConsulta(fd: FormData) {
  "use server";
  const s = await requireRole(["physician"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/md");
  const patientId = String(fd.get("patient_id"));
  const protocolo = String(fd.get("protocolo")) === "TAS-P02" ? "TAS-P02" : "TAS-P01";
  const modality = String(fd.get("modality")) === "presencial" ? "presencial" : "telemedicina";
  const cita = String(fd.get("cita") || "") || null;
  const { data, error } = await sb.from("encounters").insert({
    patient_id: patientId, physician_id: s.userId, appointment_id: cita, protocol_id: protocolo,
    protocol_version: PLANTILLAS[protocolo].version, modality,
  }).select("id").single();
  if (error || !data) redirect(`/md/pacientes/${patientId}?error=nota`);
  redirect(`/md/pacientes/${patientId}/consulta/${data.id}`);
}

export default async function Ficha({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cita?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { sb, paciente } = await abrirHistoria(id, "ficha");
  const pre = await ultimaPreconsulta(sb, id);
  const [{ data: notas }, { data: docs }, { data: ordenes }, { data: lecturas }, { data: formulas }, { data: citas }] = await Promise.all([
    sb.from("encounters").select("id, protocol_id, protocol_version, modality, status, signed_at, created_at").eq("patient_id", id).order("created_at", { ascending: false }),
    sb.from("documents").select("id, filename, storage_path, created_at").eq("patient_id", id).order("created_at", { ascending: false }),
    sb.from("lab_orders").select("id, panels, status, signed_at, created_at").eq("patient_id", id).order("created_at", { ascending: false }),
    sb.from("lab_readings").select("id, taken_on, status, phenoage").eq("patient_id", id).order("taken_on", { ascending: false }),
    sb.from("prescriptions").select("id, is_glp1, status, signed_at, created_at").eq("patient_id", id).order("created_at", { ascending: false }),
    sb.from("appointments").select("id, modality, starts_at, status, kind").eq("patient_id", id).order("starts_at", { ascending: false }).limit(5),
  ]);
  const urls = await Promise.all((docs ?? []).map((d) => sb.storage.from("documentos").createSignedUrl(d.storage_path, 300)));
  const citaActual = (citas ?? []).find((c) => c.id === sp.cita) ?? (citas ?? [])[0];
  const hayInicialFirmada = (notas ?? []).some((n) => n.protocol_id === "TAS-P01" && n.status === "firmado");
  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div>
          <h1 style={{ fontSize: 22, margin: 0 }}>{paciente.full_name ?? "Paciente"}</h1>
          <p className="mono muted" style={{ margin: 0 }}>Nacimiento {paciente.birth_date ?? "—"} · sexo {paciente.sex ?? "—"} · lectura registrada en access_logs</p>
        </div>
        <nav className="row mono" style={{ gap: 12 }}>
          <Link href={`/md/pacientes/${id}/ordenes`}>Órdenes</Link>
          <Link href={`/md/pacientes/${id}/resultados`}>Resultados</Link>
          <Link href={`/md/pacientes/${id}/formula`}>Fórmula</Link>
          <Link href={`/md/pacientes/${id}/plan`}>Plan</Link>
        </nav>
      </div>
      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="stack">
          {pre ? <ResumenPreconsulta r={pre.resumen} fecha={fecha(pre.submittedAt)} /> : <p className="muted">Sin preconsulta.</p>}
        </div>
        <div className="stack">
          <form action={nuevaConsulta} className="card">
            <input type="hidden" name="patient_id" value={id} />
            <input type="hidden" name="cita" value={citaActual?.id ?? ""} />
            <p className="mono">Nueva nota</p>
            <div className="grid-2">
              <div>
                <label htmlFor="protocolo">Protocolo</label>
                <select id="protocolo" name="protocolo" defaultValue={hayInicialFirmada ? "TAS-P02" : "TAS-P01"}>
                  <option value="TAS-P01">TAS-P01 · Valoración inicial</option>
                  <option value="TAS-P02">TAS-P02 · Control</option>
                </select>
              </div>
              <div>
                <label htmlFor="modality">Modalidad</label>
                <select id="modality" name="modality" defaultValue={citaActual?.modality ?? "telemedicina"}>
                  <option value="telemedicina">Telemedicina</option><option value="presencial">Presencial</option>
                </select>
              </div>
            </div>
            <button className="btn btn-primary" type="submit" style={{ marginTop: 12 }}>Abrir nota guiada</button>
          </form>
          <section>
            <p className="mono">Notas</p>
            <table className="dense"><tbody>
              {(notas ?? []).map((n) => (
                <tr key={n.id}>
                  <td>{fecha(n.created_at)}</td><td>{n.protocol_id} v{n.protocol_version}</td><td>{n.modality}</td>
                  <td>{n.status === "firmado" ? <span className="chip">Firmada {n.signed_at ? fechaHora(n.signed_at) : ""}</span> : <span className="chip">Borrador</span>}</td>
                  <td><Link href={`/md/pacientes/${id}/consulta/${n.id}`}>Abrir</Link></td>
                </tr>
              ))}
            </tbody></table>
          </section>
          <section>
            <p className="mono">Documentos del paciente</p>
            <ul style={{ fontSize: 13 }}>
              {(docs ?? []).map((d, i) => <li key={d.id}>{urls[i].data?.signedUrl ? <a href={urls[i].data!.signedUrl} target="_blank" rel="noreferrer">{d.filename}</a> : d.filename} · {fecha(d.created_at)}</li>)}
              {(docs ?? []).length === 0 && <li className="muted">Ninguno</li>}
            </ul>
          </section>
          <section>
            <p className="mono">Actos</p>
            <table className="dense"><tbody>
              {(ordenes ?? []).map((o) => <tr key={o.id}><td>Orden</td><td>Paneles {o.panels.join("+") || "—"}</td><td>{o.status}</td><td>{fecha(o.created_at)}</td></tr>)}
              {(lecturas ?? []).map((l) => <tr key={l.id}><td>Lectura</td><td>Toma {l.taken_on}{l.phenoage ? " · PhenoAge" : ""}</td><td>{l.status}</td><td></td></tr>)}
              {(formulas ?? []).map((f) => <tr key={f.id}><td>Fórmula</td><td>{f.is_glp1 ? "GLP-1" : "General"}</td><td>{f.status}</td><td>{fecha(f.created_at)}</td></tr>)}
            </tbody></table>
          </section>
        </div>
      </div>
    </div>
  );
}
