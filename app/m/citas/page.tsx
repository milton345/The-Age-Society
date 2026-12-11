import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { formatoCOP, urlCheckout, wompiSandboxConfig } from "@/lib/pagos";
import { fechaHora } from "@/lib/fechas";
import { siteUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

const ESTADO: Record<string, string> = {
  pendiente_pago: "Pendiente de pago",
  confirmada: "Confirmada",
  cancelada: "Cancelada",
  completada: "Realizada",
  no_asistio: "No asistió",
};
const TIPO: Record<string, string> = { inicial: "Consulta de longevidad", control: "Control", lectura: "Lectura de resultados" };

async function pagar(fd: FormData) {
  "use server";
  await requireRole(["patient"]);
  const cfg = wompiSandboxConfig();
  if ("error" in cfg) redirect("/m/citas?error=" + encodeURIComponent(cfg.error));
  const sb = await supabaseServer();
  if (!sb) redirect("/m/citas");
  const { data, error } = await sb.rpc("start_payment", { p_appointment: String(fd.get("cita")) }).single<{ reference: string; amount_cents: number; currency: string }>();
  if (error || !data) redirect("/m/citas?error=" + encodeURIComponent("No se pudo iniciar el pago"));
  redirect(urlCheckout(cfg, { reference: data.reference, amountInCents: data.amount_cents, currency: data.currency, redirectUrl: `${siteUrl()}/m/citas?pago=enviado` }));
}

async function cancelar(fd: FormData) {
  "use server";
  await requireRole(["patient"]);
  const sb = await supabaseServer();
  if (sb) await sb.rpc("cancel_my_appointment", { p_appointment: String(fd.get("cita")) });
  redirect("/m/citas");
}

export default async function Citas({ searchParams }: { searchParams: Promise<{ error?: string; pago?: string; ok?: string }> }) {
  const s = await requireRole(["patient"]);
  const sp = await searchParams;
  const sb = await supabaseServer();
  const { data: citas } = sb
    ? await sb.from("appointments").select("id, kind, modality, starts_at, status, price_cents, physician_id, priority").eq("patient_id", s.userId).order("starts_at", { ascending: false })
    : { data: [] };
  const ids = [...new Set((citas ?? []).map((c) => c.physician_id))];
  const { data: medicos } = sb && ids.length ? await sb.from("physicians").select("id, signature_name").in("id", ids) : { data: [] };
  const nombre = new Map((medicos ?? []).map((m) => [m.id, m.signature_name]));
  return (
    <section className="stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 style={{ fontSize: 36, fontWeight: 400 }}>Citas</h1>
        <Link className="btn btn-primary" href="/m/citas/nueva">Reservar</Link>
      </div>
      {sp.error && <p role="alert"><strong>No se pudo:</strong> {sp.error}</p>}
      {sp.ok && <p role="status">Cita reservada. Falta el pago para confirmarla.</p>}
      {sp.pago && <p role="status">Recibimos tu intento de pago. La cita se confirma cuando Wompi nos avise (puede tardar unos segundos).</p>}
      {(citas ?? []).length === 0 && <p className="muted">Aún no tienes citas.</p>}
      {(citas ?? []).map((c) => (
        <article key={c.id} className="card">
          <p className="mono muted">{TIPO[c.kind]} · {c.modality} · {ESTADO[c.status] ?? c.status}</p>
          <p style={{ fontSize: 24, margin: "4px 0" }}>{fechaHora(c.starts_at)}</p>
          <p className="muted" style={{ margin: 0 }}>{nombre.get(c.physician_id) ?? "Médico"} · {formatoCOP(c.price_cents)}</p>
          {c.status === "pendiente_pago" && (
            <div className="row" style={{ marginTop: 12 }}>
              <form action={pagar}><input type="hidden" name="cita" value={c.id} /><button className="btn btn-dark" type="submit">Pagar (sandbox)</button></form>
              <form action={cancelar}><input type="hidden" name="cita" value={c.id} /><button className="btn" type="submit">Cancelar</button></form>
            </div>
          )}
          {c.status === "confirmada" && c.modality === "telemedicina" && (
            <p style={{ marginTop: 12 }}><Link href={`/m/citas/${c.id}/sala`}>Entrar a la videoconsulta</Link></p>
          )}
        </article>
      ))}
    </section>
  );
}
