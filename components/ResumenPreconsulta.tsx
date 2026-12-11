import { Alerta } from "@/components/Alerta";
import { MOTIVOS, type ResumenPreconsulta as R } from "@/lib/preconsulta";

const ETQ_MOTIVO = new Map(MOTIVOS.map((m) => [m.value, m.label]));

export function ResumenPreconsulta({ r, fecha }: { r: R; fecha: string }) {
  return (
    <section className="stack" aria-label="Resumen de preconsulta">
      <p className="mono muted">Preconsulta · {fecha} · {r.version} · calculado en servidor, no es diagnóstico</p>
      {r.bloqueantes.map((f, i) => (
        <Alerta key={`b${i}`} nivel="urgente" titulo={`Bandera bloqueante · ${f.label}`}>
          <span style={{ fontSize: 13 }}>Respuesta: {f.answer} · módulo {f.source}</span>
        </Alerta>
      ))}
      {r.contraindicacionesGlp1.map((c, i) => (
        <Alerta key={`c${i}`} nivel="prioritario" titulo="A descartar antes de cualquier fórmula GLP-1 (TAS-P04)">
          <span style={{ fontSize: 13 }}>{c}</span>
        </Alerta>
      ))}
      {r.atencion.map((f, i) => (
        <Alerta key={`a${i}`} nivel="info" titulo={`Atención · ${f.label}`}><span style={{ fontSize: 13 }}>{f.answer}</span></Alerta>
      ))}
      <table className="dense">
        <tbody>
          <tr><th>Motivos</th><td>{r.motivos.map((m) => ETQ_MOTIVO.get(m as never) ?? m).join(" · ") || "—"}</td></tr>
          <tr><th>Metas (paciente)</th><td>{r.metas || "—"}</td></tr>
          <tr><th>IMC</th><td>{r.imc ?? "—"}</td></tr>
          <tr><th>Cintura (PURE)</th><td>{r.cintura.estado}{r.cintura.umbralFirmado ? "" : " · umbral sin firma"} — {r.cintura.detalle}</td></tr>
          <tr><th>SCOFF</th><td>{r.scoff.puntaje}/5 {r.scoff.positivo ? "▲ POSITIVO" : ""}</td></tr>
          <tr><th>FINDRISC</th><td>{r.findrisc.estado === "pendiente_firma" ? "Pendiente de firma del artefacto (no se muestra puntaje)" : r.findrisc.estado === "incompleto" ? `Incompleto: faltan ${r.findrisc.faltan.join(", ")}` : `${r.findrisc.puntaje} · ${r.findrisc.banda}`}</td></tr>
          <tr><th>PA en casa</th><td>{r.presion.valor ?? "No reportada"}{r.presion.pasaPresencial ? " ▲ ≥160/100: pasa a presencial (P01 §2)" : ""}</td></tr>
          <tr><th>GLP-1</th><td>{r.glp1}</td></tr>
        </tbody>
      </table>
    </section>
  );
}
