import { redirect } from "next/navigation";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { ALARMA, CATALOGO_ALARMAS, SINTOMAS_GLP1, evaluarCheckin } from "@/lib/alarmas";
import { Alerta } from "@/components/Alerta";
import { fecha } from "@/lib/fechas";

export const dynamic = "force-dynamic";

function n(fd: FormData, k: string, min: number, max: number): number | null {
  const raw = String(fd.get(k) ?? "").replace(",", ".").trim();
  if (raw === "") return null;
  const v = Number(raw);
  return Number.isFinite(v) && v >= min && v <= max ? v : null;
}

async function enviar(fd: FormData) {
  "use server";
  const s = await requireRole(["patient"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/m");
  const alarmas = fd.getAll("alarma").map(String).filter((c) => ALARMA.has(c));
  const fuerza = [1, 2, 3].map((i) => ({ ejercicio: String(fd.get(`f_ej_${i}`) ?? "").trim().slice(0, 60), kg: n(fd, `f_kg_${i}`, 0, 500), reps: n(fd, `f_rep_${i}`, 1, 100) })).filter((x) => x.ejercicio && x.kg !== null);
  const { error } = await sb.from("checkins").insert({
    patient_id: s.userId,
    week_of: new Date().toISOString().slice(0, 10),
    weight_kg: n(fd, "peso", 30, 300), waist_cm: n(fd, "cintura", 50, 200), strength: fuerza,
    protein: ["si", "no", "parcial"].includes(String(fd.get("proteina"))) ? String(fd.get("proteina")) : null,
    adherence_training: n(fd, "adh_ent", 1, 10), adherence_nutrition: n(fd, "adh_nut", 1, 10),
    energy: n(fd, "energia", 1, 10), sleep: n(fd, "sueno", 1, 10), hunger: n(fd, "hambre", 1, 10), mood: n(fd, "animo", 1, 10),
    alarm_codes: alarmas, glp1_symptoms: fd.getAll("glp1").map(String).filter((x) => (SINTOMAS_GLP1 as readonly string[]).includes(x)),
    notes: String(fd.get("notas") ?? "").slice(0, 2000),
  });
  if (error) redirect("/m/checkin?error=" + encodeURIComponent("No se pudo guardar. Si es una urgencia, llama al 123."));
  redirect(`/m/checkin?ok=1${alarmas.length ? "&a=" + alarmas.join(",") : ""}`);
}

function Escala({ name, label }: { name: string; label: string }) {
  return (
    <div><label htmlFor={name}>{label} (1–10)</label><input id={name} name={name} type="number" min={1} max={10} inputMode="numeric" /></div>
  );
}

export default async function Checkin({ searchParams }: { searchParams: Promise<{ ok?: string; a?: string; error?: string }> }) {
  const s = await requireRole(["patient"]);
  const sp = await searchParams;
  const disparadas = evaluarCheckin((sp.a ?? "").split(",").filter(Boolean));
  const sb = await supabaseServer();
  const { data: previos } = sb ? await sb.from("checkins").select("id, week_of, weight_kg").eq("patient_id", s.userId).order("week_of", { ascending: false }).limit(6) : { data: [] };
  return (
    <section className="stack">
      {/* Lo urgente va ARRIBA, con icono y texto: no depende del color. */}
      {disparadas.urgentes.map((a) => (
        <Alerta key={a.codigo} nivel="urgente" titulo={a.texto}><p style={{ margin: "4px 0 0", fontSize: 16 }}><strong>{a.accionPaciente}</strong></p></Alerta>
      ))}
      {disparadas.prioritarias.map((a) => <Alerta key={a.codigo} nivel="prioritario" titulo={a.texto}><p style={{ margin: "4px 0 0" }}>{a.accionPaciente}</p></Alerta>)}
      {sp.ok && disparadas.urgentes.length + disparadas.prioritarias.length === 0 && <p role="status">Check-in recibido. Gracias.</p>}
      {sp.error && <Alerta nivel="urgente" titulo="No se guardó tu check-in">{sp.error}</Alerta>}
      <p className="mono muted">Check-in · 2 minutos</p>
      <h1 style={{ fontSize: 36, fontWeight: 400 }}>¿Cómo va tu semana?</h1>
      <form action={enviar} className="stack">
        <fieldset>
          <legend>Señales de alarma: marca si te pasa ahora o te pasó esta semana</legend>
          {CATALOGO_ALARMAS.map((a) => <label key={a.codigo} className="check"><input type="checkbox" name="alarma" value={a.codigo} /> {a.texto}</label>)}
        </fieldset>
        <div className="grid-2">
          <div><label htmlFor="peso">Peso (kg) · mismas condiciones cada semana</label><input id="peso" name="peso" inputMode="decimal" /></div>
          <div><label htmlFor="cintura">Cintura (cm) · cada 2–4 semanas</label><input id="cintura" name="cintura" inputMode="decimal" /></div>
        </div>
        <fieldset>
          <legend>Fuerza (cada 2–4 semanas): tus ejercicios base</legend>
          {[1, 2, 3].map((i) => (
            <div key={i} className="grid-2" style={{ gridTemplateColumns: "2fr 1fr 1fr" }}>
              <input name={`f_ej_${i}`} placeholder="Ejercicio" aria-label={`Ejercicio ${i}`} />
              <input name={`f_kg_${i}`} placeholder="kg" inputMode="decimal" aria-label={`Kilos ${i}`} />
              <input name={`f_rep_${i}`} placeholder="reps" inputMode="numeric" aria-label={`Repeticiones ${i}`} />
            </div>
          ))}
        </fieldset>
        <fieldset>
          <legend>¿Cumpliste tu proteína diaria?</legend>
          {[["si", "Sí"], ["parcial", "Parcial"], ["no", "No"]].map(([v, l]) => <label key={v} className="check"><input type="radio" name="proteina" value={v} /> {l}</label>)}
        </fieldset>
        <div className="grid-2">
          <Escala name="adh_ent" label="Entrenamiento cumplido" />
          <Escala name="adh_nut" label="Nutrición cumplida" />
          <Escala name="energia" label="Energía" />
          <Escala name="sueno" label="Sueño" />
          <Escala name="hambre" label="Hambre" />
          <Escala name="animo" label="Ánimo" />
        </div>
        <fieldset>
          <legend>Si tomas GLP-1: síntomas esta semana</legend>
          {[["nausea", "Náusea"], ["vomito", "Vómito"], ["estrenimiento", "Estreñimiento"], ["dolor_abdominal", "Dolor abdominal"], ["mareo", "Mareo"]].map(([v, l]) => <label key={v} className="check"><input type="checkbox" name="glp1" value={v} /> {l}</label>)}
        </fieldset>
        <label htmlFor="notas">¿Algo más para tu médico?</label>
        <textarea id="notas" name="notas" />
        <button className="btn btn-primary" type="submit">Enviar check-in</button>
      </form>
      <p className="muted" style={{ fontSize: 12 }}>La app no atiende urgencias. Ante una urgencia, llama al 123.</p>
      {(previos ?? []).length > 0 && (
        <table className="dense"><thead><tr><th>Semana</th><th>Peso</th></tr></thead>
          <tbody>{(previos ?? []).map((c) => <tr key={c.id}><td>{fecha(c.week_of)}</td><td>{c.weight_kg ?? "—"}</td></tr>)}</tbody></table>
      )}
    </section>
  );
}
