import { redirect } from "next/navigation";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { fechaHora } from "@/lib/fechas";
import { formatoCOP } from "@/lib/pagos";
import { resumenPreconsulta, type RespuestasPorModulo } from "@/lib/preconsulta";

export const dynamic = "force-dynamic";

async function reservar(fd: FormData) {
  "use server";
  const s = await requireRole(["patient"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/m");
  // Prioridad (P01 §3.4): la calcula el SERVIDOR desde la última preconsulta.
  const { data: intake } = await sb.from("intakes").select("answers").eq("patient_id", s.userId).order("submitted_at", { ascending: false }).limit(1).maybeSingle();
  let motivo: string | null = null;
  if (intake) {
    const r = resumenPreconsulta(intake.answers as RespuestasPorModulo);
    if (r.prioritaria) motivo = `Preconsulta con ${r.bloqueantes.length} bandera(s) bloqueante(s)`;
  }
  const { error } = await sb.rpc("book_slot", { p_slot: String(fd.get("slot")), p_kind: String(fd.get("kind")), p_priority_reason: motivo });
  if (error) redirect("/m/citas/nueva?error=" + encodeURIComponent(error.message));
  redirect("/m/citas?ok=1");
}

export default async function NuevaCita({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const s = await requireRole(["patient"]);
  const sp = await searchParams;
  const sb = await supabaseServer();
  if (!sb) return <p>Sin configuración.</p>;
  const [{ count: consents }, { count: intakes }, { data: precios }, { data: slots }, { data: tomadas }, { data: medicos }] = await Promise.all([
    sb.from("consents").select("id", { count: "exact", head: true }).eq("patient_id", s.userId),
    sb.from("intakes").select("id", { count: "exact", head: true }).eq("patient_id", s.userId),
    sb.from("service_prices").select("kind, label, price_cents"),
    sb.from("physician_slots").select("id, physician_id, starts_at, modality").gt("starts_at", new Date().toISOString()).order("starts_at").limit(60),
    sb.rpc("taken_slots"),
    sb.from("physicians").select("id, signature_name").eq("active", true),
  ]);
  const ocupados = new Set(((tomadas as { slot_id: string }[] | null) ?? []).map((t) => t.slot_id));
  const libres = (slots ?? []).filter((x) => !ocupados.has(x.id));
  const nombre = new Map((medicos ?? []).map((m) => [m.id, m.signature_name]));
  const listo = (consents ?? 0) > 0;
  return (
    <section className="stack">
      <h1 style={{ fontSize: 36, fontWeight: 400 }}>Reservar</h1>
      {sp.error && <p role="alert"><strong>No se pudo reservar:</strong> {sp.error}</p>}
      {!listo && <p>Primero <a href="/m/consentimientos">acepta las autorizaciones</a>.</p>}
      {listo && (intakes ?? 0) === 0 && <p>Para la consulta de longevidad necesitas <a href="/m/preconsulta">llenar la preconsulta</a>.</p>}
      {libres.length === 0 && <p className="muted">No hay horarios disponibles por ahora.</p>}
      {libres.length > 0 && (
        <form action={reservar} className="stack">
          <fieldset>
            <legend>Tipo de consulta</legend>
            {(precios ?? []).map((p) => (
              <label key={p.kind} className="check"><input type="radio" name="kind" value={p.kind} required defaultChecked={p.kind === "inicial"} /> {p.label} · {formatoCOP(p.price_cents)}</label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Horario</legend>
            {libres.map((x) => (
              <label key={x.id} className="check"><input type="radio" name="slot" value={x.id} required /> {fechaHora(x.starts_at)} · {x.modality} · {nombre.get(x.physician_id) ?? "Médico"}</label>
            ))}
          </fieldset>
          <button className="btn btn-primary" type="submit" disabled={!listo}>Reservar</button>
        </form>
      )}
    </section>
  );
}
