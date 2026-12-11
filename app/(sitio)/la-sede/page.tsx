import type { Metadata } from "next";
import Link from "next/link";
import { BandaCTA, Cabecera, Folio, Pasos, Rotulo } from "@/components/sitio/Bloques";
import { Foto, PieFoto } from "@/components/sitio/Foto";
import { FASES, FECHAS, PRIMERA_VISITA } from "@/lib/sitio";

export const metadata: Metadata = { title: "La sede" };

const ESPACIOS = [
  ["Recuperación", "Crio, sauna, luz roja con magnetoterapia y masaje. Hiperbárica y sueros, en salas privadas y con indicación médica."],
  ["Movimiento", "Medición funcional: composición corporal con escáner 3D y VO2 máx. Láser terapéutico con indicación."],
  ["Consultorios", "Para la consulta presencial y el examen físico, con la fase médica de la sede."],
  ["Club social", "Un lugar para quedarse antes o después de tu sesión."],
  ["Mientras tanto", `Telemedicina desde ${FECHAS.telemedicina}: empiezas antes de que abramos.`],
];

export default function LaSede() {
  return (
    <>
      <Cabecera etiqueta="La sede · Medellín" foto="perfil" pie="Fotografía · imagen de referencia, no es la sede" titulo="La sede." texto={`Abre por fases ${FECHAS.sede}: primero el club de bienestar; después, los servicios médicos presenciales. Concreto, acero inoxidable y luz, lejos de la estética de clínica y de spa.`} />
      <section className="banda-foto">
        <Foto id="tela" fondo sizes="100vw" />
        <div className="wrap">
          <Folio izq="Por fases" der="Fotografía de la sede: próximamente" />
          <div className="rejilla rejilla-3" style={{ maxWidth: 880 }}>
            {FASES.map((f) => (
              <div key={f.n} className="celda" style={{ minHeight: 0, background: "rgba(0,0,0,0.65)" }}>
                <p className="etiqueta" style={{ margin: 0, color: "var(--tas-red)" }}>{f.n}</p>
                <div><h2 className="subtitular">{f.titulo}</h2><p className="muted" style={{ margin: 0 }}>{f.texto}</p></div>
              </div>
            ))}
          </div>
          <PieFoto>Fotografía · imagen de referencia, no es la sede</PieFoto>
        </div>
      </section>
      <section className="seccion">
        <div className="wrap">
          <Folio izq="Espacios" />
          <div className="rejilla rejilla-3">
            {ESPACIOS.map(([t, d]) => <div key={t} className="celda"><h3 className="subtitular" style={{ margin: 0 }}>{t}</h3><p className="muted" style={{ margin: 0 }}>{d}</p></div>)}
          </div>
        </div>
      </section>
      <section className="seccion seccion-clara">
        <div className="wrap">
          <Folio izq="Tu primera visita" />
          <h2 className="titular"><Rotulo t="Un recorrido, no un menú." /></h2>
          <p className="lead" style={{ marginBottom: 32 }}>El orden y lo que incluye lo define tu plan firmado. Antes de tu primera visita a la sede, ya pasaste por la consulta.</p>
          <Pasos pasos={PRIMERA_VISITA} />
        </div>
      </section>
      <section className="seccion seccion-gris">
        <div className="wrap row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div><h2 className="titular"><Rotulo t="Lista de espera." /></h2><p className="lead" style={{ margin: 0 }}>Crea tu cuenta y te avisamos dentro de tu espacio cuando abramos.</p></div>
          <Link className="btn btn-negro" href="/entrar?modo=registro">Unirme</Link>
        </div>
      </section>
      <BandaCTA titulo="Empieza antes de que abramos." />
    </>
  );
}
