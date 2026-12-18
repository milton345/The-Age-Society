import Link from "next/link";
import { redirect } from "next/navigation";
import { abrirHistoria, ultimaPreconsulta } from "@/lib/md";
import { generateDraftPlan } from "@/lib/motor/plans/generator";
import { FASES_GLP1, type FaseGlp1 } from "@/lib/glp1_fases";
import { GUIAS } from "@/lib/guias";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { fechaHora } from "@/lib/fechas";
import { Alerta } from "@/components/Alerta";
import { canPublishPlansFreely } from "@/lib/motor/clinical_approval";
import { generarDocumentosDelPlan } from "@/lib/plan_documentos";

export const dynamic = "force-dynamic";

async function guardar(fd: FormData) {
  "use server";
  const s = await requireRole(["physician"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/md");
  const pid = String(fd.get("patient_id"));
  const fase = String(fd.get("glp1_phase") || "");
  const firmar = fd.get("accion") === "firmar" && fd.get("confirmo") === "on";
  // Un borrador del ciclo semanal se edita y firma en su lugar (conserva semana, entrega y plan estructurado).
  const planId = String(fd.get("plan_id") ?? "");
  const { data: creado, error } = planId
    ? await sb.from("care_plans").update({
        content: String(fd.get("content") ?? ""),
        glp1_phase: fase in FASES_GLP1 ? fase : null,
        guides: fd.getAll("guia").map(String),
        next_control: String(fd.get("next_control") ?? ""),
        checkin_every_days: String(fd.get("cada")) === "14" ? 14 : 7,
        status: firmar ? "firmado" : "borrador",
      }).eq("id", planId).eq("physician_id", s.userId).eq("status", "borrador").select("id, status, weekly_plan").single()
    : await sb.from("care_plans").insert({
        patient_id: pid, physician_id: s.userId,
        content: String(fd.get("content") ?? ""),
        motor_draft: fd.get("motor_draft") ? JSON.parse(String(fd.get("motor_draft"))) : null,
        // La versión estructurada del borrador del motor queda firmada con el plan: de ahí
        // salen el PDF de nutrición y el de entrenamiento. Solo si el médico la incluye.
        weekly_plan: fd.get("incluir_pdf") === "on" && fd.get("weekly_plan") ? JSON.parse(String(fd.get("weekly_plan"))) : null,
        glp1_phase: fase in FASES_GLP1 ? fase : null,
        guides: fd.getAll("guia").map(String),
        next_control: String(fd.get("next_control") ?? ""),
        checkin_every_days: String(fd.get("cada")) === "14" ? 14 : 7,
        status: firmar ? "firmado" : "borrador",
      }).select("id, status, weekly_plan").single();
  if (error || !creado) redirect(`/md/pacientes/${pid}/plan?error=${encodeURIComponent(error?.message ?? "sin respuesta")}`);
  if (creado.status === "firmado" && creado.weekly_plan) {
    const r = await generarDocumentosDelPlan(sb, creado.id, s.userId);
    if (!r.ok) redirect(`/md/pacientes/${pid}/plan?error=${encodeURIComponent("Plan firmado, pero los PDF no: " + r.motivo)}`);
  }
  redirect(`/md/pacientes/${pid}/plan?ok=1`);
}

export default async function PlanMedico({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; ok?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { s, sb, paciente } = await abrirHistoria(id, "plan");
  const pre = await ultimaPreconsulta(sb, id);
  // Borrador del motor: SOLO punto de partida. En TAS no hay plan automático.
  const borrador = pre ? generateDraftPlan(pre.unidas, 1, [...pre.resumen.bloqueantes, ...pre.resumen.atencion]) : null;
  const { data: planes } = await sb.from("care_plans").select("*").eq("patient_id", id).order("created_at", { ascending: false });
  // Borrador del ciclo semanal (viernes) pendiente de firma: se edita aquí en vez de crear otro.
  const ciclo = (planes ?? []).find((p) => p.status === "borrador" && p.cycle_week_of && p.physician_id === s.userId) ?? null;
  return (
    <div className="stack" style={{ maxWidth: 960 }}>
      <p className="mono"><Link href={`/md/pacientes/${id}`}>← {paciente.full_name}</Link></p>
      <h1 style={{ fontSize: 20 }}>Plan de cuidado</h1>
      <Alerta nivel="info" titulo="El motor propone un borrador; el plan lo escribe y firma el médico">
        <span style={{ fontSize: 13 }}>{canPublishPlansFreely() ? "Artefactos del motor firmados." : "Plantillas y motor sin firma del director médico: el borrador es solo referencia."} Ningún plan llega al paciente sin tu firma.</span>
      </Alerta>
      {sp.error && <Alerta nivel="urgente" titulo="No se pudo">{sp.error}</Alerta>}
      {sp.ok && <p role="status">Plan guardado.</p>}
      {borrador?.blocked && <Alerta nivel="prioritario" titulo="El motor no genera borrador: caso a revisión médica">{borrador.review_reasons.join(" · ")}</Alerta>}
      <form action={guardar} className="card">
        <input type="hidden" name="patient_id" value={id} />
        {ciclo && <input type="hidden" name="plan_id" value={ciclo.id} />}
        {ciclo && <p className="mono" style={{ fontSize: 12 }}>Borrador de la semana del {ciclo.cycle_week_of} (ciclo semanal). Sale al grupo {ciclo.deliver_at ? fechaHora(ciclo.deliver_at) : "al firmar"}.</p>}
        {borrador && <input type="hidden" name="motor_draft" value={JSON.stringify({ template: borrador.template_id, targets: borrador.targets, review: borrador.review_reasons })} />}
        {borrador?.plan && <input type="hidden" name="weekly_plan" value={JSON.stringify(borrador.plan)} />}
        <label htmlFor="content">Plan (edítalo: esto es lo que verá el paciente)</label>
        <textarea id="content" name="content" required minLength={20} style={{ minHeight: 360, fontFamily: "var(--tas-font-mono)", fontSize: 12 }} defaultValue={ciclo ? ciclo.content : borrador && !borrador.blocked ? borrador.content_md.split("── NOTAS PARA REVISIÓN INTERNA")[0] : ""} />
        {borrador && borrador.review_reasons.length > 0 && <p className="muted" style={{ fontSize: 12 }}>Notas internas del motor (no se publican): {borrador.review_reasons.join(" · ")}</p>}
        <div className="grid-2">
          <div>
            <label htmlFor="glp1_phase">Fase GLP-1 (si aplica)</label>
            <select id="glp1_phase" name="glp1_phase" defaultValue={ciclo?.glp1_phase ?? ""}><option value="">No aplica</option>{(Object.keys(FASES_GLP1) as FaseGlp1[]).map((f) => <option key={f} value={f}>{FASES_GLP1[f].titulo}</option>)}</select>
          </div>
          <div>
            <label htmlFor="cada">Check-in</label>
            <select id="cada" name="cada" defaultValue={String(ciclo?.checkin_every_days ?? 7)}><option value="7">Semanal</option><option value="14">Quincenal (longevidad estable)</option></select>
          </div>
          <div><label htmlFor="next_control">Próximo control</label><input id="next_control" name="next_control" defaultValue={ciclo?.next_control ?? ""} /></div>
        </div>
        <fieldset><legend>Guías del Dr. Lara</legend>
          <div className="grid-2">{GUIAS.map((g) => <label key={g.id} className="check"><input type="checkbox" name="guia" value={g.id} defaultChecked={((ciclo?.guides as string[] | undefined) ?? []).includes(g.id)} /> {g.titulo}</label>)}</div>
        </fieldset>
        {!ciclo && borrador?.plan && (
          <label className="check"><input type="checkbox" name="incluir_pdf" defaultChecked /> Generar el PDF de nutrición (con lista de mercado) y el de entrenamiento con las comidas y sesiones del motor. Revisa que coincidan con lo que escribiste: lo que firmas es lo que se imprime. Si el paciente autorizó WhatsApp, salen a su grupo.</label>
        )}
        <label className="check"><input type="checkbox" name="confirmo" /> Firmo este plan como médico tratante.</label>
        <div className="row" style={{ marginTop: 8 }}>
          <button className="btn btn-dark" type="submit" name="accion" value="borrador">Guardar borrador</button>
          <button className="btn btn-primary" type="submit" name="accion" value="firmar">Firmar y publicar</button>
        </div>
      </form>
      <table className="dense">
        <thead><tr><th>Fecha</th><th>Fase GLP-1</th><th>Estado</th><th>PDF</th></tr></thead>
        <tbody>{(planes ?? []).map((p) => <tr key={p.id}><td>{fechaHora(p.created_at)}</td><td>{p.glp1_phase ?? "—"}</td><td>{p.status === "firmado" ? `Firmado · ReTHUS ${p.signed_rethus} · ${fechaHora(p.signed_at)}` : "Borrador"}</td><td>{p.weekly_plan ? "Nutrición y entrenamiento" : "—"}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
