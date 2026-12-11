import { redirect } from "next/navigation";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { fechaHora } from "@/lib/fechas";
import { Alerta } from "@/components/Alerta";

export const dynamic = "force-dynamic";

async function crearCupos(fd: FormData) {
  "use server";
  const s = await requireRole(["physician", "staff", "admin"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/md/agenda");
  const medico = s.role === "physician" ? s.userId : String(fd.get("medico") ?? "");
  const dia = String(fd.get("dia") ?? "");
  const desde = String(fd.get("desde") ?? "08:00");
  const n = Math.min(Math.max(Number(fd.get("n") ?? 1), 1), 16);
  const dur = Math.min(Math.max(Number(fd.get("dur") ?? 40), 15), 120);
  const modality = String(fd.get("modality")) === "presencial" ? "presencial" : "telemedicina";
  // Hora de Bogotá (UTC-5).
  const inicio = new Date(`${dia}T${desde}:00-05:00`);
  if (Number.isNaN(inicio.getTime())) redirect("/md/agenda?error=fecha");
  const filas = Array.from({ length: n }, (_, i) => {
    const a = new Date(inicio.getTime() + i * dur * 60000);
    return { physician_id: medico, starts_at: a.toISOString(), ends_at: new Date(a.getTime() + dur * 60000).toISOString(), modality };
  });
  const { error } = await sb.from("physician_slots").insert(filas);
  redirect(error ? "/md/agenda?error=" + encodeURIComponent(error.message) : "/md/agenda");
}

export default async function Agenda({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const s = await requireRole(["physician", "staff", "admin"]);
  const sp = await searchParams;
  const sb = await supabaseServer();
  if (!sb) return <p>Sin configuración.</p>;
  let q = sb.from("appointments").select("id, patient_id, physician_id, kind, modality, starts_at, status, priority, priority_reason").gte("starts_at", new Date(Date.now() - 86400000).toISOString()).order("starts_at").limit(100);
  if (s.role === "physician") q = q.eq("physician_id", s.userId);
  const [{ data: citas }, { data: medicos }] = await Promise.all([q, sb.from("physicians").select("id, signature_name").eq("active", true)]);
  const pids = [...new Set((citas ?? []).map((c) => c.patient_id))];
  const { data: pacientes } = pids.length ? await sb.from("profiles").select("id, full_name").in("id", pids) : { data: [] };
  const nombreP = new Map((pacientes ?? []).map((p) => [p.id, p.full_name]));
  const nombreM = new Map((medicos ?? []).map((m) => [m.id, m.signature_name]));
  return (
    <section className="stack">
      <h1 style={{ fontSize: 22 }}>Agenda</h1>
      {sp.error && <Alerta nivel="info" titulo="No se pudo crear los cupos">{sp.error}</Alerta>}
      <table className="dense">
        <thead><tr><th>Fecha</th><th>Paciente</th><th>Tipo</th><th>Modalidad</th><th>Estado</th>{s.role !== "physician" && <th>Médico</th>}<th>Prioridad</th></tr></thead>
        <tbody>
          {(citas ?? []).map((c) => (
            <tr key={c.id}>
              <td>{fechaHora(c.starts_at)}</td>
              <td>{s.role === "physician" ? <a href={`/md/pacientes/${c.patient_id}`}>{nombreP.get(c.patient_id) ?? "—"}</a> : nombreP.get(c.patient_id) ?? "—"}</td>
              <td>{c.kind}</td><td>{c.modality}</td><td>{c.status}</td>
              {s.role !== "physician" && <td>{nombreM.get(c.physician_id)}</td>}
              <td>{c.priority ? <span className="chip">▲ Prioritaria</span> : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <form action={crearCupos} className="card" style={{ maxWidth: 520 }}>
        <h2 style={{ fontSize: 16 }}>Publicar disponibilidad</h2>
        {s.role !== "physician" && (
          <>
            <label htmlFor="medico">Médico</label>
            <select id="medico" name="medico" required>{(medicos ?? []).map((m) => <option key={m.id} value={m.id}>{m.signature_name}</option>)}</select>
          </>
        )}
        <div className="grid-2">
          <div><label htmlFor="dia">Día</label><input id="dia" name="dia" type="date" required /></div>
          <div><label htmlFor="desde">Desde (hora Bogotá)</label><input id="desde" name="desde" type="time" defaultValue="08:00" required /></div>
          <div><label htmlFor="n">Número de cupos</label><input id="n" name="n" type="number" min={1} max={16} defaultValue={4} /></div>
          <div><label htmlFor="dur">Duración (min)</label><input id="dur" name="dur" type="number" min={15} max={120} defaultValue={40} /></div>
        </div>
        <label htmlFor="modality">Modalidad</label>
        <select id="modality" name="modality"><option value="telemedicina">Telemedicina</option><option value="presencial">Presencial (sede desde jun–ago 2027)</option></select>
        <button className="btn btn-primary" type="submit" style={{ marginTop: 12 }}>Crear cupos</button>
      </form>
    </section>
  );
}
