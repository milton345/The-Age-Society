import type { PanelMotor as P } from "@/lib/panel_motor";

export function PanelMotor({ p }: { p: P }) {
  return (
    <aside className="card" style={{ fontSize: 13, background: "var(--tas-grey-100)", borderColor: "var(--tas-grey-100)" }} aria-label="Panel del motor">
      <p className="mono">Panel del motor · propone, no decide</p>
      {p.avisos.map((a, i) => <p key={i} style={{ margin: "4px 0" }}>◇ {a}</p>)}
      <table className="dense" style={{ marginTop: 8 }}>
        <tbody>
          <tr><th>Fuente</th><td>{p.entrada.fuente}</td></tr>
          <tr><th>IMC</th><td>{p.imc ?? "—"}</td></tr>
          <tr><th>Cintura</th><td>{p.cintura.cm ?? "—"} cm · {p.cintura.risk}{p.firmas.waist_thresholds ? "" : " (umbral sin firma)"}</td></tr>
          {p.metas && (
            <>
              <tr><th>Meta kcal (borrador)</th><td>{p.metas.target_kcal} kcal · déficit {Math.round(p.metas.deficit_pct * 100)} %{p.metas.glp1_deficit_suppressed ? " · GLP-1: sin déficit apilado" : ""}</td></tr>
              <tr><th>Proteína (borrador)</th><td>{p.metas.protein_g} g · {p.metas.protein_g_per_kg} g/kg sobre {p.metas.protein_basis_method.replace("_", " ")} ({p.metas.protein_basis_kg} kg)</td></tr>
              <tr><th>Grasa / carbohidrato</th><td>{p.metas.fat_g} g / {p.metas.carbs_g} g</td></tr>
            </>
          )}
          <tr><th>Fuerza</th><td>{p.glp1.resistance_training_mandatory ? "No negociable (GLP-1)" : "Recomendada"}</td></tr>
        </tbody>
      </table>
      {p.metas?.review_reasons.length ? <p style={{ marginTop: 8 }}>Para revisar: {p.metas.review_reasons.join(" · ")}</p> : null}
      <p className="muted" style={{ marginTop: 8 }}>El motor no sugiere fármacos ni dosis. Todo número es un borrador que el médico edita.</p>
    </aside>
  );
}
