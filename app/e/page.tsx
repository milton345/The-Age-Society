import { redirect } from "next/navigation";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { fechaHora } from "@/lib/fechas";
import { MAX_LARGO_MENSAJE, puedeEncolar } from "@/lib/whatsapp_seguimiento";
import { Alerta } from "@/components/Alerta";
import { lunesDe } from "@/lib/ciclo/semana";

export const dynamic = "force-dynamic";

type Paciente = { patient_id: string; full_name: string | null; whatsapp_autorizado: boolean };

async function enviar(fd: FormData) {
  "use server";
  const s = await requireRole(["trainer"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/e");
  const pid = String(fd.get("patient_id"));
  const texto = String(fd.get("body") ?? "").trim();
  const v = puedeEncolar({ tipo: "mensaje_entrenador", autorizacionVigente: fd.get("autorizado") === "1", texto });
  if (!v.ok) redirect(`/e?error=${encodeURIComponent(v.motivo)}`);
  // La base vuelve a revisar todo: autorización vigente, paciente asignado y tema.
  const { error } = await sb.from("whatsapp_outbox").insert({ patient_id: pid, kind: "mensaje_entrenador", body: texto, created_by: s.userId });
  redirect(error ? `/e?error=${encodeURIComponent(error.message)}` : "/e?ok=1");
}

async function anotar(fd: FormData) {
  "use server";
  const s = await requireRole(["trainer"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/e");
  const note = String(fd.get("note") ?? "").trim().slice(0, 1000);
  // Nota interna para el médico: no va por WhatsApp. RLS: solo a sus pacientes.
  const { error } = await sb.from("trainer_notes").upsert(
    { patient_id: String(fd.get("patient_id")), week_of: lunesDe(new Date()), trainer_id: s.userId, note, updated_at: new Date().toISOString() },
    { onConflict: "patient_id,week_of,trainer_id" },
  );
  redirect(error ? `/e?error=${encodeURIComponent(error.message)}` : "/e?nota=1");
}

export default async function Entrenador({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string; nota?: string }> }) {
  await requireRole(["trainer"]);
  const sp = await searchParams;
  const sb = await supabaseServer();
  if (!sb) return <p>Sin configuración.</p>;
  const { data } = await sb.rpc("trainer_patients");
  const pacientes = (data ?? []) as Paciente[];
  const ids = pacientes.map((p) => p.patient_id);
  const semana = lunesDe(new Date());
  const [{ data: docs }, { data: envios }, { data: notas }] = ids.length
    ? await Promise.all([
        sb.from("plan_documents").select("patient_id, kind, storage_path, created_at").in("patient_id", ids).order("created_at", { ascending: false }),
        sb.from("whatsapp_outbox").select("patient_id, kind, status, created_at").in("patient_id", ids).order("created_at", { ascending: false }).limit(200),
        sb.from("trainer_notes").select("patient_id, note").eq("week_of", semana).in("patient_id", ids),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];
  const miNota = new Map((notas ?? []).map((n) => [n.patient_id as string, n.note as string]));
  // Abrir el plan de un paciente queda en access_logs, como cualquier lectura de su información.
  await Promise.all(ids.map((pid) => sb.rpc("log_access", { p_patient: pid, p_resource: "plan_documents", p_action: "read" })));
  const ultimo = new Map<string, { kind: string; storage_path: string; created_at: string }>();
  for (const d of docs ?? []) if (!ultimo.has(`${d.patient_id}|${d.kind}`)) ultimo.set(`${d.patient_id}|${d.kind}`, d);
  const enlaces = new Map<string, string>();
  await Promise.all([...ultimo.entries()].map(async ([k, d]) => {
    const u = (await sb.storage.from("planes").createSignedUrl(d.storage_path, 300)).data?.signedUrl;
    if (u) enlaces.set(k, u);
  }));

  return (
    <div className="stack">
      <h1 style={{ fontSize: 22 }}>Tus pacientes</h1>
      <p className="muted" style={{ fontSize: 13 }}>
        Aquí ves su plan firmado y le escribes al grupo. Medicamentos, dosis, exámenes y diagnósticos no van por WhatsApp: si salen en el grupo, remítelos a la app con su médico.
      </p>
      {sp.error && <Alerta nivel="prioritario" titulo="No se envió">{sp.error}</Alerta>}
      {sp.ok && <p role="status">Mensaje en cola para el grupo.</p>}
      {sp.nota && <p role="status">Nota guardada para el médico.</p>}
      {pacientes.length === 0 && <p className="muted">Aún no tienes pacientes asignados.</p>}
      {pacientes.map((p) => {
        const ult = (envios ?? []).filter((e) => e.patient_id === p.patient_id).slice(0, 3);
        return (
          <article key={p.patient_id} className="card">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <h2 style={{ fontSize: 18, margin: 0 }}>{p.full_name ?? "Paciente"}</h2>
              <span className="chip">{p.whatsapp_autorizado ? "WhatsApp autorizado" : "Sin autorización de WhatsApp"}</span>
            </div>
            <div className="row" style={{ gap: 12, margin: "12px 0" }}>
              {(["ejercicio", "nutricion"] as const).map((k) => {
                const u = enlaces.get(`${p.patient_id}|${k}`);
                return u ? (
                  <a key={k} className="btn" href={u} target="_blank" rel="noopener noreferrer">{k === "ejercicio" ? "PDF de entrenamiento" : "PDF de nutrición"}</a>
                ) : (
                  <span key={k} className="muted" style={{ fontSize: 12 }}>{k === "ejercicio" ? "Sin PDF de entrenamiento" : "Sin PDF de nutrición"}</span>
                );
              })}
            </div>
            {p.whatsapp_autorizado ? (
              <form action={enviar}>
                <input type="hidden" name="patient_id" value={p.patient_id} />
                <input type="hidden" name="autorizado" value="1" />
                <label htmlFor={`m-${p.patient_id}`}>Mensaje al grupo</label>
                <textarea id={`m-${p.patient_id}`} name="body" required maxLength={MAX_LARGO_MENSAJE} style={{ minHeight: 80 }} />
                <button className="btn btn-dark" type="submit" style={{ marginTop: 8 }}>Enviar al grupo</button>
              </form>
            ) : (
              <p className="muted" style={{ fontSize: 12 }}>Su plan queda solo en la app hasta que autorice el seguimiento por WhatsApp.</p>
            )}
            <form action={anotar} style={{ marginTop: 12 }}>
              <input type="hidden" name="patient_id" value={p.patient_id} />
              <label htmlFor={`n-${p.patient_id}`}>Nota para el médico sobre esta semana (no va al grupo)</label>
              <textarea id={`n-${p.patient_id}`} name="note" required minLength={3} maxLength={1000} defaultValue={miNota.get(p.patient_id) ?? ""} style={{ minHeight: 60 }} />
              <button className="btn" type="submit" style={{ marginTop: 8 }}>Guardar nota</button>
            </form>
            {ult.length > 0 && (
              <p className="mono muted" style={{ fontSize: 11 }}>
                {ult.map((e) => `${e.kind} · ${e.status} · ${fechaHora(e.created_at)}`).join("  |  ")}
              </p>
            )}
          </article>
        );
      })}
    </div>
  );
}
