import type { Metadata } from "next";
import { Estrella } from "@/components/Estrella";
import { BandaCTA, Cabecera } from "@/components/sitio/Bloques";
import { FECHAS } from "@/lib/sitio";

export const metadata: Metadata = { title: "La sede" };

export default function LaSede() {
  return (
    <>
      <Cabecera etiqueta="Medellín" titulo="La sede." texto={`Abre ${FECHAS.sede}. Concreto, acero inoxidable y luz: un lugar con aire y rigor, lejos de la estética de clínica y de spa.`} />
      <section className="seccion" style={{ minHeight: "60vh", background: "radial-gradient(60% 70% at 70% 40%, rgba(255,30,0,0.35), transparent 70%), var(--tas-black)", display: "grid", placeItems: "center" }}>
        <div style={{ textAlign: "center" }}>
          <Estrella size={160} color="var(--tas-red)" />
          <p className="etiqueta" style={{ marginTop: 24 }}>Fotografía de la sede: próximamente</p>
        </div>
      </section>
      <section className="seccion">
        <div className="wrap rejilla rejilla-3">
          {[
            ["Consultorios", "Para la valoración presencial, el examen físico y la medición funcional."],
            ["Recuperación", "Contraste, crio, luz roja y masaje. Hiperbárica con indicación médica."],
            ["Mientras tanto", `Telemedicina desde ${FECHAS.telemedicina}: empiezas antes de que abramos.`],
          ].map(([t, d]) => <div key={t} className="celda"><h3 style={{ fontSize: 26, fontWeight: 400, margin: 0 }}>{t}</h3><p className="muted" style={{ margin: 0 }}>{d}</p></div>)}
        </div>
      </section>
      <BandaCTA titulo="Empieza antes de que abramos." />
    </>
  );
}
