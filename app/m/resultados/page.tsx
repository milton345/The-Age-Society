import { requireRole } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";
import { ANALITO } from "@/lib/protocolos/p03";
import { fecha } from "@/lib/fechas";

export const dynamic = "force-dynamic";

/**
 * Resultados del miembro. RLS solo entrega lecturas FIRMADAS y los resultados que esas
 * lecturas cubren. La edad biológica aparece SOLO dentro de la lectura del médico.
 */
export default async function MisResultados() {
  const s = await requireRole(["patient"]);
  const sb = await supabaseServer();
  if (!sb) return <p>Sin configuración.</p>;
  const [{ data: lecturas }, { data: res }] = await Promise.all([
    sb.from("lab_readings").select("id, taken_on, reading, phenoage, signed_at, signed_rethus").eq("patient_id", s.userId).order("taken_on", { ascending: false }),
    sb.from("lab_results").select("id, analyte, value, unit, reading_id").eq("patient_id", s.userId),
  ]);
  if ((lecturas ?? []).length === 0) {
    return (
      <section>
        <h1 style={{ fontSize: 36, fontWeight: 400 }}>Resultados</h1>
        <p className="muted">Tus resultados aparecen aquí cuando tu médico los lea y firme. No verás números sin su lectura.</p>
      </section>
    );
  }
  return (
    <section className="stack">
      <h1 style={{ fontSize: 36, fontWeight: 400 }}>Resultados</h1>
      {(lecturas ?? []).map((l) => {
        const pheno = l.phenoage as { phenoAge: number; chronoAge: number; ageDelta: number } | null;
        return (
          <article key={l.id} className="stack">
            <p className="mono muted">Toma del {fecha(l.taken_on)} · lectura firmada · ReTHUS {l.signed_rethus}</p>
            {pheno && (
              <div style={{ background: "var(--tas-black)", color: "var(--tas-white)", padding: 28 }}>
                <p className="mono" style={{ color: "var(--tas-lab-grey)" }}>Edad biológica estimada (PhenoAge)</p>
                <p style={{ fontSize: "clamp(56px, 12vw, 120px)", fontWeight: 300, lineHeight: 1, margin: "8px 0" }}>{pheno.phenoAge.toLocaleString("es-CO")}</p>
                <p style={{ color: "var(--tas-lab-grey)" }}>Edad cronológica {pheno.chronoAge}. Es una estimación con una fórmula publicada; no es un diagnóstico.</p>
              </div>
            )}
            <div className="card">
              <p className="mono">Lectura de tu médico</p>
              <p style={{ whiteSpace: "pre-wrap", fontSize: 16 }}>{l.reading}</p>
            </div>
            <table className="dense">
              <tbody>{(res ?? []).filter((r) => r.reading_id === l.id).map((r) => (
                <tr key={r.id}><td>{ANALITO.get(r.analyte)?.nombre ?? r.analyte}</td><td style={{ fontSize: 18 }}>{String(r.value)}</td><td className="muted">{r.unit}</td></tr>
              ))}</tbody>
            </table>
          </article>
        );
      })}
    </section>
  );
}
