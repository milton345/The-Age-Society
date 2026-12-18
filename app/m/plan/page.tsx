import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { FASES_GLP1, type FaseGlp1 } from "@/lib/glp1_fases";
import { GUIA } from "@/lib/guias";
import { fecha } from "@/lib/fechas";
import { ANALITO, CONDICIONES_TOMA } from "@/lib/protocolos/p03";

export const dynamic = "force-dynamic";

export default async function MiPlan() {
  const s = await requireRole(["patient"]);
  const sb = await supabaseServer();
  if (!sb) return <p>Sin configuración.</p>;
  // RLS: el paciente solo recibe filas FIRMADAS.
  const [{ data: planes }, { data: formulas }, { data: ordenes }] = await Promise.all([
    sb.from("care_plans").select("*").eq("patient_id", s.userId).order("signed_at", { ascending: false }).limit(1),
    sb.from("prescriptions").select("id, text, signed_at, signed_rethus, physician_id").eq("patient_id", s.userId).order("signed_at", { ascending: false }),
    sb.from("lab_orders").select("id, analytes, signed_at").eq("patient_id", s.userId).order("signed_at", { ascending: false }).limit(3),
  ]);
  const plan = (planes ?? [])[0];
  const { data: medico } = plan ? await sb.from("physicians").select("signature_name").eq("id", plan.physician_id).maybeSingle() : { data: null };
  // PDF del plan firmado (nutrición con lista de mercado, y entrenamiento). Enlaces de 5 min.
  const { data: pdfs } = plan ? await sb.from("plan_documents").select("kind, storage_path").eq("care_plan_id", plan.id) : { data: [] };
  const enlaces = await Promise.all((pdfs ?? []).map(async (d) => ({
    kind: d.kind as string,
    url: (await sb.storage.from("planes").createSignedUrl(d.storage_path, 300)).data?.signedUrl ?? null,
  })));
  if (!plan) {
    return (
      <section>
        <h1 style={{ fontSize: 36, fontWeight: 400 }}>Tu plan</h1>
        <p className="muted">Tu plan aparece aquí cuando tu médico lo firme después de la consulta.</p>
      </section>
    );
  }
  const fase = plan.glp1_phase as FaseGlp1 | null;
  return (
    <section className="stack">
      <p className="mono muted">Firmado por {medico?.signature_name ?? "tu médico"} · ReTHUS {plan.signed_rethus} · {fecha(plan.signed_at)}</p>
      <h1 style={{ fontSize: 36, fontWeight: 400 }}>Tu plan</h1>
      {fase && (
        <div style={{ background: "var(--tas-black)", color: "var(--tas-white)", padding: 24 }}>
          <p className="mono" style={{ color: "var(--tas-lab-grey)" }}>Protocolo GLP-1</p>
          <p style={{ fontSize: 32, margin: "4px 0 12px" }}>{FASES_GLP1[fase].titulo}</p>
          <ul>{FASES_GLP1[fase].queHacer.map((q) => <li key={q}>{q}</li>)}</ul>
        </div>
      )}
      {enlaces.length > 0 && (
        <div className="row" style={{ gap: 12 }}>
          {enlaces.filter((e) => e.url).map((e) => (
            <a key={e.kind} className="btn" href={e.url!} target="_blank" rel="noopener noreferrer">
              {e.kind === "nutricion" ? "PDF de nutrición y mercado" : "PDF de entrenamiento"}
            </a>
          ))}
        </div>
      )}
      <article className="card" style={{ whiteSpace: "pre-wrap", fontSize: 15 }}>{plan.content}</article>
      <div className="grid-2">
        <div className="card">
          <p className="mono">Check-in</p>
          <p style={{ fontSize: 28, margin: 0 }}>{plan.checkin_every_days === 14 ? "Cada 2 semanas" : "Cada semana"}</p>
          {plan.next_control && <p className="muted">Próximo control: {plan.next_control}</p>}
        </div>
        {plan.guides.length > 0 && (
          <div className="card">
            <p className="mono">Guías del Dr. Lara para ti</p>
            <ul>{(plan.guides as string[]).map((g) => <li key={g}>{GUIA.get(g) ?? g}</li>)}</ul>
            <p className="muted" style={{ fontSize: 12 }}>Te las entrega el equipo.</p>
          </div>
        )}
      </div>
      {(formulas ?? []).length > 0 && (
        <section>
          <p className="mono">Fórmulas firmadas</p>
          {(formulas ?? []).map((f) => <article key={f.id} className="card" style={{ whiteSpace: "pre-wrap" }}>{f.text}<p className="mono muted">ReTHUS {f.signed_rethus} · {fecha(f.signed_at)}</p></article>)}
        </section>
      )}
      {(ordenes ?? []).length > 0 && (
        <section>
          <p className="mono">Órdenes de laboratorio</p>
          {(ordenes ?? []).map((o) => <article key={o.id} className="card"><p>{(o.analytes as string[]).map((a) => ANALITO.get(a)?.nombre ?? a).join(" · ")}</p><p className="mono muted">{fecha(o.signed_at)}</p></article>)}
          <p className="muted" style={{ fontSize: 13 }}>Para la toma: {CONDICIONES_TOMA.join(" ")}</p>
        </section>
      )}
      <p className="muted" style={{ fontSize: 12 }}>La app no atiende urgencias. Ante una urgencia, llama al 123.</p>
    </section>
  );
}
