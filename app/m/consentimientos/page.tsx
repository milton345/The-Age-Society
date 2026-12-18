import { redirect } from "next/navigation";
import { CONSENT_KINDS, CONSENTIMIENTOS, consentHash } from "@/lib/consentimientos";
import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function aceptar() {
  "use server";
  const s = await requireRole(["patient"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/m");
  const { data } = await sb.from("consents").select("kind, version").eq("patient_id", s.userId);
  const ya = new Set((data ?? []).map((c) => `${c.kind}|${c.version}`));
  const filas = CONSENT_KINDS.filter((k) => !ya.has(`${k}|${CONSENTIMIENTOS[k].version}`)).map((k) => ({
    patient_id: s.userId, kind: k, version: CONSENTIMIENTOS[k].version, sha256: consentHash(CONSENTIMIENTOS[k]),
  }));
  if (filas.length > 0) {
    const { error } = await sb.from("consents").insert(filas);
    if (error) redirect("/m/consentimientos?error=1");
  }
  redirect("/m");
}

/** La de WhatsApp es aparte, voluntaria y revocable: no bloquea la atención. */
async function whatsapp(fd: FormData) {
  "use server";
  const s = await requireRole(["patient"]);
  const sb = await supabaseServer();
  if (!sb) redirect("/m");
  const d = CONSENTIMIENTOS.whatsapp_seguimiento;
  const { error } =
    fd.get("accion") === "revocar"
      ? await sb.from("consent_revocations").insert({ patient_id: s.userId, kind: "whatsapp_seguimiento" })
      : await sb.from("consents").insert({ patient_id: s.userId, kind: d.kind, version: d.version, sha256: consentHash(d) });
  redirect(`/m/consentimientos${error ? "?error=1" : "?ok=whatsapp"}`);
}

export default async function Consentimientos({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const s = await requireRole(["patient"]);
  const sp = await searchParams;
  const sb = await supabaseServer();
  const { data } = sb ? await sb.from("consents").select("kind, version, accepted_at").eq("patient_id", s.userId) : { data: [] };
  const { data: wa } = sb ? await sb.rpc("has_whatsapp_consent", { p_patient: s.userId }) : { data: false };
  const aceptados = new Set((data ?? []).map((c) => `${c.kind}|${c.version}`));
  const todos = CONSENT_KINDS.every((k) => aceptados.has(`${k}|${CONSENTIMIENTOS[k].version}`));
  const w = CONSENTIMIENTOS.whatsapp_seguimiento;
  return (
    <section className="stack">
      <p className="mono muted">Paso 1 · Antes de cualquier pregunta clínica</p>
      <h1 style={{ fontSize: 36, fontWeight: 400 }}>Tus autorizaciones</h1>
      {sp.error && <p role="alert">No se pudo guardar. Intenta de nuevo.</p>}
      {sp.ok === "whatsapp" && <p role="status">{wa ? "Listo: tu plan y su seguimiento llegarán a tu grupo de WhatsApp." : "Listo: revocaste el seguimiento por WhatsApp. Tu plan queda solo en la app."}</p>}
      {CONSENT_KINDS.map((k) => {
        const d = CONSENTIMIENTOS[k];
        return (
          <article key={k} className="card">
            <p className="mono muted">{d.version}{aceptados.has(`${k}|${d.version}`) ? " · aceptado" : ""}</p>
            <h2 style={{ fontSize: 20 }}>{d.title}</h2>
            {d.text.split("\n\n").map((p, i) => <p key={i} style={{ fontSize: 14 }}>{p}</p>)}
          </article>
        );
      })}
      {todos ? (
        <p>Ya aceptaste las versiones vigentes.</p>
      ) : (
        <form action={aceptar}>
          <label className="check"><input type="checkbox" required /> He leído y acepto ambas autorizaciones.</label>
          <button className="btn btn-primary" type="submit" style={{ marginTop: 12 }}>Aceptar y continuar</button>
        </form>
      )}
      <p className="mono muted" style={{ marginTop: 24 }}>Opcional</p>
      <article className="card">
        <p className="mono muted">{w.version}{wa ? " · autorizado" : " · no autorizado"}</p>
        <h2 style={{ fontSize: 20 }}>{w.title}</h2>
        {w.text.split("\n\n").map((p, i) => <p key={i} style={{ fontSize: 14 }}>{p}</p>)}
        <form action={whatsapp}>
          {wa ? (
            <button className="btn" type="submit" name="accion" value="revocar">Revocar el seguimiento por WhatsApp</button>
          ) : (
            <>
              <label className="check"><input type="checkbox" required /> Autorizo el seguimiento de mi plan por WhatsApp.</label>
              <button className="btn btn-dark" type="submit" name="accion" value="autorizar" style={{ marginTop: 12 }}>Autorizar</button>
            </>
          )}
        </form>
      </article>
    </section>
  );
}
