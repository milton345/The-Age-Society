import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { abrirHistoria, ultimaPreconsulta } from "@/lib/md";
import { PLANTILLAS, camposFaltantes } from "@/lib/protocolos";
import type { Campo, PlantillaConsulta } from "@/lib/protocolos/tipos";
import { panelMotor } from "@/lib/panel_motor";
import { PanelMotor } from "@/components/PanelMotor";
import { Alerta } from "@/components/Alerta";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { fechaHora } from "@/lib/fechas";
import { isProtocolApproved } from "@/lib/clinical_approval";

export const dynamic = "force-dynamic";

function leer(p: PlantillaConsulta, fd: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const b of p.bloques) for (const c of b.campos) {
    const v = fd.get(c.id);
    if (v !== null) out[c.id] = String(v).slice(0, 8000);
  }
  return out;
}

async function guardar(fd: FormData) {
  "use server";
  await requireRole(["physician"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/md");
  const enc = String(fd.get("enc"));
  const pid = String(fd.get("patient_id"));
  const { data: nota } = await sb.from("encounters").select("protocol_id, modality, status").eq("id", enc).single();
  if (!nota || nota.status !== "borrador") redirect(`/md/pacientes/${pid}/consulta/${enc}`);
  const p = PLANTILLAS[nota.protocol_id as "TAS-P01" | "TAS-P02"];
  const contenido = leer(p, fd);
  const firmar = fd.get("accion") === "firmar";
  if (firmar) {
    const faltan = camposFaltantes(p, contenido, nota.modality as "telemedicina" | "presencial");
    if (faltan.length > 0 || fd.get("confirmo") !== "on") {
      await sb.from("encounters").update({ content: contenido, updated_at: new Date().toISOString() }).eq("id", enc);
      redirect(`/md/pacientes/${pid}/consulta/${enc}?faltan=${encodeURIComponent(faltan.join("|") || "confirmación de firma")}`);
    }
    // Instantánea de lo que mostraba el motor al firmar (auditable).
    const pre = await ultimaPreconsulta(sb, pid);
    const snapshot = pre ? panelMotor(pre.unidas, { peso_kg: contenido.peso_kg, talla_cm: contenido.talla_cm, cintura_cm: contenido.cintura_cm }) : null;
    const { error } = await sb.from("encounters").update({ content: contenido, motor_snapshot: snapshot, status: "firmado", updated_at: new Date().toISOString() }).eq("id", enc);
    if (error) redirect(`/md/pacientes/${pid}/consulta/${enc}?error=${encodeURIComponent(error.message)}`);
  } else {
    await sb.from("encounters").update({ content: contenido, updated_at: new Date().toISOString() }).eq("id", enc);
  }
  redirect(`/md/pacientes/${pid}/consulta/${enc}?ok=${firmar ? "firmada" : "guardada"}`);
}

async function adenda(fd: FormData) {
  "use server";
  const s = await requireRole(["physician"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/md");
  const enc = String(fd.get("enc"));
  const pid = String(fd.get("patient_id"));
  const { error } = await sb.from("encounter_addenda").insert({ encounter_id: enc, patient_id: pid, physician_id: s.userId, text: String(fd.get("texto") ?? "") });
  redirect(`/md/pacientes/${pid}/consulta/${enc}${error ? "?error=" + encodeURIComponent(error.message) : ""}`);
}

function Input({ c, v, ro }: { c: Campo; v: string; ro: boolean }) {
  const id = c.id;
  if (c.tipo === "texto_largo") return <textarea id={id} name={id} defaultValue={v} readOnly={ro} />;
  if (c.tipo === "si_no") return (
    <select id={id} name={id} defaultValue={v} disabled={ro}><option value="">—</option><option value="si">Sí</option><option value="no">No</option></select>
  );
  if (c.tipo === "seleccion") return (
    <select id={id} name={id} defaultValue={v} disabled={ro}><option value="">—</option>{c.opciones?.map((o) => <option key={o} value={o}>{o}</option>)}</select>
  );
  return <input id={id} name={id} type={c.tipo === "numero" ? "number" : "text"} step="any" defaultValue={v} readOnly={ro} />;
}

export default async function Consulta({ params, searchParams }: { params: Promise<{ id: string; enc: string }>; searchParams: Promise<{ faltan?: string; ok?: string; error?: string }> }) {
  const { id, enc } = await params;
  const sp = await searchParams;
  const { sb, paciente } = await abrirHistoria(id, `consulta:${enc}`);
  const { data: nota } = await sb.from("encounters").select("*").eq("id", enc).eq("patient_id", id).maybeSingle();
  if (!nota) notFound();
  const p = PLANTILLAS[nota.protocol_id as "TAS-P01" | "TAS-P02"];
  const contenido = (nota.content ?? {}) as Record<string, string>;
  const firmada = nota.status === "firmado";
  const pre = await ultimaPreconsulta(sb, id);
  const panel = pre ? panelMotor(pre.unidas, { peso_kg: contenido.peso_kg, talla_cm: contenido.talla_cm, cintura_cm: contenido.cintura_cm }) : null;
  const { data: adendas } = await sb.from("encounter_addenda").select("id, text, signed_at, signed_rethus").eq("encounter_id", enc).order("created_at");
  const { data: firmante } = nota.signed_by ? await sb.from("physicians").select("signature_name").eq("id", nota.signed_by).maybeSingle() : { data: null };
  return (
    <div className="stack">
      <p className="mono"><Link href={`/md/pacientes/${id}`}>← {paciente.full_name}</Link></p>
      <h1 style={{ fontSize: 20 }}>{p.id} · {p.titulo} <span className="chip">v{nota.protocol_version}</span> <span className="chip">{nota.modality}</span></h1>
      {!isProtocolApproved(p.id) && <Alerta nivel="info" titulo={`${p.id} es un BORRADOR sin firma del director médico`} />}
      {sp.faltan && <Alerta nivel="prioritario" titulo="No se firmó: falta información"><span style={{ fontSize: 13 }}>{sp.faltan.split("|").join(" · ")}</span></Alerta>}
      {sp.error && <Alerta nivel="urgente" titulo="La base rechazó la operación"><span style={{ fontSize: 13 }}>{sp.error}</span></Alerta>}
      {sp.ok && <p role="status">Nota {sp.ok}.</p>}
      {firmada && (
        <Alerta nivel="info" titulo={`Firmada por ${firmante?.signature_name ?? "médico"} · ReTHUS ${nota.signed_rethus} · ${fechaHora(nota.signed_at)}`}>
          <span style={{ fontSize: 13 }}>Inmutable. Las correcciones van como adenda.</span>
        </Alerta>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 2fr) minmax(260px, 1fr)", gap: 20, alignItems: "start" }}>
        <form action={guardar}>
          <input type="hidden" name="enc" value={enc} />
          <input type="hidden" name="patient_id" value={id} />
          {p.bloques.filter((b) => !(b.soloPresencial && nota.modality === "telemedicina")).map((b) => (
            <fieldset key={b.id}>
              <legend>{b.id} · {b.titulo}</legend>
              <p className="muted" style={{ fontSize: 12, margin: "0 0 4px" }}>Mínimo: {b.contenidoMinimo}{b.ayudaMotor ? ` · Motor: ${b.ayudaMotor}` : ""}</p>
              {b.campos.map((c) => (
                <div key={c.id}>
                  <label htmlFor={c.id}>{c.etiqueta}{c.unidad ? ` (${c.unidad})` : ""}{c.requerido ? " *" : ""}</label>
                  <Input c={c} v={contenido[c.id] ?? ""} ro={firmada} />
                  {c.ayuda && <p className="muted" style={{ fontSize: 11, margin: 0 }}>{c.ayuda}</p>}
                </div>
              ))}
            </fieldset>
          ))}
          {!firmada && (
            <div className="card stack">
              <button className="btn btn-dark" type="submit" name="accion" value="guardar">Guardar borrador</button>
              <label className="check"><input type="checkbox" name="confirmo" /> Confirmo que revisé la nota y la firmo como médico tratante. Después de firmar no se puede editar.</label>
              <button className="btn btn-primary" type="submit" name="accion" value="firmar">Firmar nota</button>
            </div>
          )}
        </form>
        <div className="stack">
          {panel ? <PanelMotor p={panel} /> : <p className="muted">Sin preconsulta: el panel del motor no tiene datos.</p>}
          <section className="card" style={{ fontSize: 12 }}>
            <p className="mono">Reglas del protocolo</p>
            <ul style={{ paddingLeft: 16 }}>{p.reglas.map((r) => <li key={r}>{r}</li>)}</ul>
          </section>
        </div>
      </div>
      {firmada && (
        <section className="stack">
          <p className="mono">Adendas</p>
          {(adendas ?? []).map((a) => <div key={a.id} className="card" style={{ fontSize: 13 }}><p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{a.text}</p><p className="mono muted">Firmada · ReTHUS {a.signed_rethus} · {a.signed_at ? fechaHora(a.signed_at) : ""}</p></div>)}
          <form action={adenda} className="card">
            <input type="hidden" name="enc" value={enc} /><input type="hidden" name="patient_id" value={id} />
            <label htmlFor="texto">Nueva adenda (se firma al guardar)</label>
            <textarea id="texto" name="texto" required minLength={5} />
            <button className="btn btn-dark" type="submit" style={{ marginTop: 8 }}>Firmar adenda</button>
          </form>
        </section>
      )}
    </div>
  );
}
