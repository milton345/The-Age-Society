import Link from "next/link";
import { redirect } from "next/navigation";
import { abrirHistoria, ultimaPreconsulta } from "@/lib/md";
import { CONTRAINDICACIONES, INDICACION, LINEA_BASE, PRECAUCIONES, bloqueosFormulaGlp1, checklistVacio, type ChecklistGlp1, type EstadoContra } from "@/lib/protocolos/p04";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { fechaHora } from "@/lib/fechas";
import { Alerta } from "@/components/Alerta";

export const dynamic = "force-dynamic";

function leerChecklist(fd: FormData): ChecklistGlp1 {
  const c = checklistVacio();
  c.indicacion = fd.getAll("indicacion").map(String);
  for (const x of CONTRAINDICACIONES) {
    const v = String(fd.get(`contra_${x.id}`) ?? "sin_evaluar");
    c.contraindicaciones[x.id] = (["descartada", "presente"].includes(v) ? v : "sin_evaluar") as EstadoContra;
  }
  for (const p of PRECAUCIONES) c.precauciones[p.id] = { presente: fd.get(`prec_${p.id}`) === "on", nota: String(fd.get(`nota_${p.id}`) ?? "") };
  for (const l of LINEA_BASE) c.lineaBase[l.id] = fd.get(`lb_${l.id}`) === "on";
  c.motivoSinLineaBase = String(fd.get("motivo_lb") ?? "");
  return c;
}

async function guardar(fd: FormData) {
  "use server";
  const s = await requireRole(["physician"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/md");
  const pid = String(fd.get("patient_id"));
  const esGlp1 = fd.get("is_glp1") === "on";
  const checklist = esGlp1 ? leerChecklist(fd) : null;
  const firmar = fd.get("accion") === "firmar" && fd.get("confirmo") === "on";
  if (firmar && checklist) {
    const b = bloqueosFormulaGlp1(checklist);
    if (b.length > 0) redirect(`/md/pacientes/${pid}/formula?bloqueos=${encodeURIComponent(b.join("|"))}`);
  }
  // La fórmula es TEXTO DEL MÉDICO. La app no sugiere molécula ni dosis.
  const { error } = await sb.from("prescriptions").insert({
    patient_id: pid, physician_id: s.userId, text: String(fd.get("texto") ?? ""), is_glp1: esGlp1, glp1_checklist: checklist,
    status: firmar ? "firmado" : "borrador",
  });
  redirect(`/md/pacientes/${pid}/formula${error ? "?error=" + encodeURIComponent(error.message) : "?ok=1"}`);
}

export default async function Formula({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; bloqueos?: string; ok?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { sb, paciente } = await abrirHistoria(id, "formula");
  const pre = await ultimaPreconsulta(sb, id);
  const { data: formulas } = await sb.from("prescriptions").select("*").eq("patient_id", id).order("created_at", { ascending: false });
  return (
    <div className="stack" style={{ maxWidth: 900 }}>
      <p className="mono"><Link href={`/md/pacientes/${id}`}>← {paciente.full_name}</Link></p>
      <h1 style={{ fontSize: 20 }}>Fórmula médica</h1>
      <Alerta nivel="info" titulo="La fórmula la escribe el médico">
        <span style={{ fontSize: 13 }}>La app no sugiere molécula, dosis ni titulación. Para GLP-1, el checklist TAS-P04 bloquea la firma hasta descartar contraindicaciones. Indicaciones y contraindicaciones: requieren verificación contra ficha técnica INVIMA (validación externa).</span>
      </Alerta>
      {sp.bloqueos && <Alerta nivel="urgente" titulo="Firma bloqueada por TAS-P04"><ul style={{ fontSize: 13, margin: 0 }}>{sp.bloqueos.split("|").map((b) => <li key={b}>{b}</li>)}</ul></Alerta>}
      {sp.error && <Alerta nivel="urgente" titulo="La base rechazó la fórmula">{sp.error}</Alerta>}
      {sp.ok && <p role="status">Fórmula guardada.</p>}
      {pre && pre.resumen.contraindicacionesGlp1.length > 0 && (
        <Alerta nivel="prioritario" titulo="La preconsulta reporta">{pre.resumen.contraindicacionesGlp1.join(" · ")}</Alerta>
      )}
      <form action={guardar} className="card">
        <input type="hidden" name="patient_id" value={id} />
        <label htmlFor="texto">Fórmula (texto del médico)</label>
        <textarea id="texto" name="texto" required minLength={5} style={{ minHeight: 140 }} />
        <label className="check" style={{ marginTop: 12 }}><input type="checkbox" name="is_glp1" /> Es una fórmula de agonista GLP-1 (aplica checklist TAS-P04)</label>
        <details open>
          <summary>Checklist TAS-P04 (solo GLP-1)</summary>
          <fieldset><legend>Indicación (§2)</legend>
            {INDICACION.map((i) => <label key={i.id} className="check"><input type="checkbox" name="indicacion" value={i.id} /> {i.texto}</label>)}
          </fieldset>
          <fieldset><legend>Contraindicaciones: descartar explícitamente</legend>
            {CONTRAINDICACIONES.map((c) => (
              <div key={c.id} className="row" style={{ justifyContent: "space-between", fontSize: 13 }}>
                <span>{c.texto}</span>
                <select name={`contra_${c.id}`} defaultValue="sin_evaluar" style={{ width: 160 }}>
                  <option value="sin_evaluar">Sin evaluar</option><option value="descartada">Descartada</option><option value="presente">Presente</option>
                </select>
              </div>
            ))}
          </fieldset>
          <fieldset><legend>Precauciones (si están presentes, exigen nota)</legend>
            {PRECAUCIONES.map((p) => (
              <div key={p.id} style={{ fontSize: 13 }}>
                <label className="check"><input type="checkbox" name={`prec_${p.id}`} /> {p.texto}</label>
                <input name={`nota_${p.id}`} placeholder="Nota del médico" />
              </div>
            ))}
          </fieldset>
          <fieldset><legend>Línea base Fase 0 (§3.2)</legend>
            {LINEA_BASE.map((l) => <label key={l.id} className="check"><input type="checkbox" name={`lb_${l.id}`} /> {l.texto}</label>)}
            <label htmlFor="motivo_lb">Si falta algo: motivo (p. ej., InBody diferido por telemedicina)</label>
            <input id="motivo_lb" name="motivo_lb" />
          </fieldset>
        </details>
        <label className="check" style={{ marginTop: 12 }}><input type="checkbox" name="confirmo" /> Firmo esta fórmula como médico tratante.</label>
        <div className="row" style={{ marginTop: 8 }}>
          <button className="btn btn-dark" type="submit" name="accion" value="borrador">Guardar borrador</button>
          <button className="btn btn-primary" type="submit" name="accion" value="firmar">Firmar fórmula</button>
        </div>
      </form>
      <table className="dense">
        <thead><tr><th>Fecha</th><th>Tipo</th><th>Texto</th><th>Estado</th></tr></thead>
        <tbody>{(formulas ?? []).map((f) => (
          <tr key={f.id}><td>{f.created_at.slice(0, 10)}</td><td>{f.is_glp1 ? "GLP-1" : "General"}</td><td style={{ whiteSpace: "pre-wrap" }}>{f.text}</td><td>{f.status === "firmado" ? `Firmada · ReTHUS ${f.signed_rethus} · ${fechaHora(f.signed_at)}` : "Borrador"}</td></tr>
        ))}</tbody>
      </table>
    </div>
  );
}
