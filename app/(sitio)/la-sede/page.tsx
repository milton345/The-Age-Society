import type { Metadata } from "next";
import Link from "next/link";
import { Estrella } from "@/components/Estrella";
import { BandaCTA, Cabecera, Pasos } from "@/components/sitio/Bloques";
import { FECHAS, PRIMERA_VISITA } from "@/lib/sitio";

export const metadata: Metadata = { title: "La sede" };

export default function LaSede() {
  return (
    <>
      <Cabecera etiqueta="Medellín" titulo="La sede." texto={`Abre por fases ${FECHAS.sede}: primero el club de bienestar; después, los servicios médicos presenciales. Concreto, acero inoxidable y luz, lejos de la estética de clínica y de spa.`} />
      <section className="seccion" style={{ minHeight: "60vh", background: "radial-gradient(60% 70% at 70% 40%, rgba(255,30,0,0.35), transparent 70%), var(--tas-black)", display: "grid", placeItems: "center" }}>
        <div style={{ textAlign: "center" }}>
          <Estrella size={160} color="var(--tas-red)" />
          <p className="etiqueta" style={{ marginTop: 24 }}>Fotografía de la sede: próximamente</p>
        </div>
      </section>
      <section className="seccion">
        <div className="wrap rejilla rejilla-3">
          {[
            ["Consultorios", "Para la valoración presencial y el examen físico."],
            ["Movimiento", "Medición funcional: composición corporal con escáner 3D y VO2 máx. Láser terapéutico con indicación."],
            ["Recuperación", "Crio, sauna, luz roja con magnetoterapia y masaje. Hiperbárica y sueros, con indicación médica."],
            ["Club social", "Un lugar para quedarse antes o después de tu sesión."],
            ["Mientras tanto", `Telemedicina desde ${FECHAS.telemedicina}: empiezas antes de que abramos.`],
          ].map(([t, d]) => <div key={t} className="celda"><h3 style={{ fontSize: 26, fontWeight: 400, margin: 0 }}>{t}</h3><p className="muted" style={{ margin: 0 }}>{d}</p></div>)}
        </div>
      </section>
      <section className="seccion seccion-clara">
        <div className="wrap">
          <p className="etiqueta">Tu primera visita</p>
          <h2 className="titular">Un recorrido, no un menú.</h2>
          <p className="lead" style={{ marginBottom: 32 }}>El orden y lo que incluye lo define tu plan firmado. Antes de tu primera visita a la sede, ya pasaste por la valoración.</p>
          <Pasos pasos={PRIMERA_VISITA} />
        </div>
      </section>
      <section className="seccion">
        <div className="wrap row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div><h2 className="titular">Lista de espera.</h2><p className="lead" style={{ margin: 0 }}>Crea tu cuenta y te avisamos dentro de tu espacio cuando abramos.</p></div>
          <Link className="btn btn-claro" href="/entrar?modo=registro">Unirme</Link>
        </div>
      </section>
      <BandaCTA titulo="Empieza antes de que abramos." />
    </>
  );
}
