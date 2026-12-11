import Link from "next/link";
import { redirect } from "next/navigation";
import { abrirHistoria } from "@/lib/md";
import { ANALITO, ANALITOS } from "@/lib/protocolos/p03";
import { edadEnFecha, phenoDesdeResultados } from "@/lib/edad_biologica";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { fechaHora } from "@/lib/fechas";
import { Alerta } from "@/components/Alerta";

export const dynamic = "force-dynamic";

async function cargar(fd: FormData) {
  "use server";
  await requireRole(["physician"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/md");
  const pid = String(fd.get("patient_id"));
  const taken = String(fd.get("taken_on"));
  const lab = String(fd.get("lab_name") ?? "").trim();
  const orden = String(fd.get("orden") || "") || null;
  const filas = ANALITOS.flatMap((a) => {
    const raw = String(fd.get(`v_${a.codigo}`) ?? "").replace(",", ".").trim();
    if (raw === "") return [];
    const v = Number(raw);
    return Number.isFinite(v) ? [{ patient_id: pid, order_id: orden, analyte: a.codigo, value: v, unit: a.unidad, taken_on: taken, lab_name: lab }] : [];
  });
  if (!taken || !lab || filas.length === 0) redirect(`/md/pacientes/${pid}/resultados?error=${encodeURIComponent("Fecha, laboratorio y al menos un valor")}`);
  const { error } = await sb.from("lab_results").insert(filas);
  redirect(`/md/pacientes/${pid}/resultados?toma=${taken}${error ? "&error=" + encodeURIComponent(error.message) : ""}`);
}

async function leer(fd: FormData) {
  "use server";
  const s = await requireRole(["physician"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/md");
  const pid = String(fd.get("patient_id"));
  const taken = String(fd.get("taken_on"));
  const lectura = String(fd.get("lectura") ?? "").trim();
  const firmar = fd.get("accion") === "firmar";
  // PhenoAge: se RECALCULA en el servidor desde los resultados guardados (no se confía en el formulario).
  const [{ data: res }, { data: pac }] = await Promise.all([
    sb.from("lab_results").select("id, analyte, value, unit, reading_id").eq("patient_id", pid).eq("taken_on", taken),
    sb.from("profiles").select("birth_date").eq("id", pid).single(),
  ]);
  const pend = (res ?? []).filter((r) => !r.reading_id);
  if (pend.length === 0) redirect(`/md/pacientes/${pid}/resultados?error=${encodeURIComponent("No hay resultados sin lectura en esa toma")}`);
  const pheno = phenoDesdeResultados(edadEnFecha(pac?.birth_date ?? null, taken), (res ?? []).map((r) => ({ codigo: r.analyte, valor: Number(r.value), unidad: r.unit })));
  if (firmar && pheno.estado === "calculado" && !/edad biol|phenoage/i.test(lectura)) {
    redirect(`/md/pacientes/${pid}/resultados?toma=${taken}&error=${encodeURIComponent("Hay PhenoAge: la lectura debe referirse explícitamente a la edad biológica (lectura obligatoria).")}`);
  }
  const { data: rd, error } = await sb.from("lab_readings").insert({
    patient_id: pid, physician_id: s.userId, taken_on: taken, reading: lectura,
    phenoage: pheno.estado === "calculado" ? { phenoAge: pheno.resultado.phenoAge, chronoAge: pheno.resultado.chronoAge, ageDelta: pheno.resultado.ageDelta, motor: "biological_age.ts (Levine 2018)" } : null,
    status: "borrador",
  }).select("id").single();
  if (error || !rd) redirect(`/md/pacientes/${pid}/resultados?toma=${taken}&error=${encodeURIComponent(error?.message ?? "lectura")}`);
  await sb.from("lab_results").update({ reading_id: rd.id }).in("id", pend.map((r) => r.id));
  if (firmar) {
    const f = await sb.from("lab_readings").update({ status: "firmado" }).eq("id", rd.id);
    if (f.error) redirect(`/md/pacientes/${pid}/resultados?toma=${taken}&error=${encodeURIComponent(f.error.message)}`);
  }
  redirect(`/md/pacientes/${pid}/resultados?toma=${taken}&ok=1`);
}

async function firmarLectura(fd: FormData) {
  "use server";
  await requireRole(["physician"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/md");
  const pid = String(fd.get("patient_id"));
  // La base exige que, si hay PhenoAge, la lectura hable de la edad biológica.
  const { error } = await sb.from("lab_readings").update({ status: "firmado", reading: String(fd.get("lectura") ?? "") }).eq("id", String(fd.get("rd")));
  redirect(`/md/pacientes/${pid}/resultados${error ? "?error=" + encodeURIComponent(error.message) : ""}`);
}

export default async function Resultados({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; toma?: string; ok?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { sb, paciente } = await abrirHistoria(id, "resultados");
  const [{ data: res }, { data: lecturas }, { data: ordenes }] = await Promise.all([
    sb.from("lab_results").select("id, analyte, value, unit, taken_on, lab_name, reading_id").eq("patient_id", id).order("taken_on", { ascending: false }),
    sb.from("lab_readings").select("*").eq("patient_id", id).order("taken_on", { ascending: false }),
    sb.from("lab_orders").select("id, created_at, panels").eq("patient_id", id).eq("status", "firmado").order("created_at", { ascending: false }),
  ]);
  const tomas = [...new Set((res ?? []).map((r) => r.taken_on))];
  const toma = sp.toma ?? tomas[0];
  const deToma = (res ?? []).filter((r) => r.taken_on === toma);
  const pheno = toma ? phenoDesdeResultados(edadEnFecha(paciente.birth_date, toma), deToma.map((r) => ({ codigo: r.analyte, valor: Number(r.value), unidad: r.unit }))) : null;
  const sinLectura = deToma.filter((r) => !r.reading_id);
  return (
    <div className="stack">
      <p className="mono"><Link href={`/md/pacientes/${id}`}>← {paciente.full_name}</Link></p>
      <h1 style={{ fontSize: 20 }}>Resultados estructurados</h1>
      {sp.error && <Alerta nivel="urgente" titulo="No se pudo">{sp.error}</Alerta>}
      {sp.ok && <p role="status">Lectura guardada.</p>}
      <form action={cargar} className="card">
        <input type="hidden" name="patient_id" value={id} />
        <p className="mono">Cargar resultados (valor + unidad + fecha + laboratorio)</p>
        <div className="grid-2">
          <div><label htmlFor="taken_on">Fecha de la toma</label><input id="taken_on" name="taken_on" type="date" required /></div>
          <div><label htmlFor="lab_name">Laboratorio</label><input id="lab_name" name="lab_name" required /></div>
          <div><label htmlFor="orden">Orden</label><select id="orden" name="orden"><option value="">—</option>{(ordenes ?? []).map((o) => <option key={o.id} value={o.id}>{o.panels.join("+")} · {o.created_at.slice(0, 10)}</option>)}</select></div>
        </div>
        <div className="grid-2" style={{ marginTop: 8 }}>
          {ANALITOS.map((a) => (
            <div key={a.codigo}>
              <label htmlFor={`v_${a.codigo}`}>{a.nombre} <span className="muted">({a.unidad}){a.pheno ? " · PhenoAge" : ""}</span></label>
              <input id={`v_${a.codigo}`} name={`v_${a.codigo}`} inputMode="decimal" />
            </div>
          ))}
        </div>
        <button className="btn btn-dark" type="submit" style={{ marginTop: 12 }}>Guardar resultados</button>
      </form>

      {toma && (
        <section className="stack">
          <p className="mono">Toma {toma} · {tomas.length > 1 && tomas.map((t) => <Link key={t} href={`?toma=${t}`} style={{ marginRight: 8 }}>{t}</Link>)}</p>
          <table className="dense">
            <thead><tr><th>Analito</th><th>Valor</th><th>Unidad</th><th>Objetivo de la guía (referencia)</th><th>Laboratorio</th><th>Lectura</th></tr></thead>
            <tbody>{deToma.map((r) => (
              <tr key={r.id}><td>{ANALITO.get(r.analyte)?.nombre ?? r.analyte}</td><td>{String(r.value)}</td><td>{r.unit}</td><td className="muted">{ANALITO.get(r.analyte)?.objetivoGuia ?? ""}</td><td>{r.lab_name}</td><td>{r.reading_id ? "✓" : "pendiente"}</td></tr>
            ))}</tbody>
          </table>
          <div className="card" style={{ background: "var(--tas-grey-100)", borderColor: "var(--tas-grey-100)" }}>
            <p className="mono">PhenoAge (motor) · solo para el médico</p>
            {pheno?.estado === "calculado" && <p style={{ fontSize: 28, margin: 0 }}>{pheno.resultado.phenoAge} años <span className="muted" style={{ fontSize: 14 }}>cronológica {pheno.resultado.chronoAge} · Δ {pheno.resultado.ageDelta}</span></p>}
            {pheno?.estado === "incompleto" && <p>No se calcula: faltan {pheno.faltan.join(", ")}. No se imputa.</p>}
            {pheno?.estado === "implausible" && <p>No se calcula: {pheno.problemas.join(" ")}</p>}
            {pheno?.estado === "sin_edad" && <p>No se calcula: falta la fecha de nacimiento del paciente.</p>}
            <p className="muted" style={{ fontSize: 12 }}>El paciente nunca ve este número sin tu lectura firmada.</p>
          </div>
          {sinLectura.length > 0 && (
            <form action={leer} className="card">
              <input type="hidden" name="patient_id" value={id} /><input type="hidden" name="taken_on" value={toma} />
              <label htmlFor="lectura">Lectura médica (obligatoria; es lo que el paciente verá)</label>
              <textarea id="lectura" name="lectura" required minLength={20} style={{ minHeight: 140 }} />
              <div className="row" style={{ marginTop: 8 }}>
                <button className="btn btn-dark" type="submit" name="accion" value="borrador">Guardar borrador</button>
                <button className="btn btn-primary" type="submit" name="accion" value="firmar">Firmar lectura</button>
              </div>
            </form>
          )}
        </section>
      )}
      <section>
        <p className="mono">Lecturas</p>
        {(lecturas ?? []).map((l) => (
          <div key={l.id} className="card" style={{ fontSize: 13, marginBottom: 8 }}>
            <p className="mono muted">Toma {l.taken_on} · {l.status === "firmado" ? `Firmada · ReTHUS ${l.signed_rethus} · ${fechaHora(l.signed_at)}` : "Borrador"}{l.phenoage ? ` · PhenoAge ${l.phenoage.phenoAge}` : ""}</p>
            {l.status === "firmado" ? <p style={{ whiteSpace: "pre-wrap" }}>{l.reading}</p> : (
              <form action={firmarLectura}>
                <input type="hidden" name="patient_id" value={id} /><input type="hidden" name="rd" value={l.id} />
                <textarea name="lectura" defaultValue={l.reading} required minLength={20} />
                <button className="btn btn-primary" type="submit" style={{ marginTop: 8 }}>Firmar lectura</button>
              </form>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
