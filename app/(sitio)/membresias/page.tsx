import type { Metadata } from "next";
import Link from "next/link";
import { BandaCTA, Cabecera, Comparador, Folio, Pasos, Preguntas, Rotulo, TarjetasPlanes } from "@/components/sitio/Bloques";
import { enlaceConcierge } from "@/components/sitio/Concierge";
import { FORMAS, PREGUNTAS } from "@/lib/sitio";

export const metadata: Metadata = { title: "Membresías" };

export default function Membresias() {
  const concierge = enlaceConcierge();
  return (
    <>
      <Cabecera etiqueta="Membresías" foto="trio" titulo="No necesitas membresía para empezar." texto="Empiezas con la consulta de longevidad. Si quieres seguimiento continuo, eliges cómo quedarte: por telemedicina, o con la sede cuando abra." />

      {/* 1 · Tres formas de estar */}
      <section style={{ paddingBottom: 96 }}><div className="wrap"><Pasos pasos={FORMAS} acento /></div></section>

      {/* 2 · Niveles */}
      <section className="seccion">
        <div className="wrap">
          <Folio izq="Niveles" />
          <h2 className="titular"><Rotulo t="Una entrada médica. Tres formas de quedarte." /></h2>
          <p className="lead" style={{ marginBottom: 32 }}>Precios en definición. Los niveles de la sede abren como lista de espera. La sede abre por fases: primero el club de bienestar; los servicios médicos presenciales llegan cuando esté habilitada.</p>
          <TarjetasPlanes />
        </div>
      </section>

      {/* 3 · Comparador con filas fijas */}
      <section className="seccion seccion-clara">
        <div className="wrap">
          <Folio izq="Compara" />
          <h2 className="titular"><Rotulo t="Qué incluye cada nivel." /></h2>
          <Comparador />
          <p className="muted" style={{ fontSize: 13, marginTop: 16 }}>Lo que requiere indicación médica (hiperbárica, sueros, láser terapéutico, estética médica) nunca viene incluido en una membresía: se usa solo si tu médico lo indica después de tu consulta. Sauna y crio, dentro de lo que diga tu plan firmado.</p>
        </div>
      </section>

      {/* 4 · Conversación */}
      <section className="seccion seccion-gris">
        <div className="wrap row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <h2 className="titular">¿No sabes qué nivel te sirve?</h2>
            <p className="lead" style={{ margin: 0 }}>Empieza con la consulta de longevidad. Tu médico te dirá qué tiene sentido para ti, y luego eliges.</p>
          </div>
          <div className="row">
            <Link className="btn btn-primary" href="/agenda">Agenda tu consulta</Link>
            {concierge.externo
              ? <a className="btn btn-negro" href={concierge.href} target="_blank" rel="noopener noreferrer">Escríbenos</a>
              : <Link className="btn btn-negro" href="/preguntas">Preguntas</Link>}
          </div>
        </div>
      </section>

      <section className="seccion"><div className="wrap grid-2" style={{ alignItems: "start" }}><h2 className="titular"><Rotulo t="Preguntas." /></h2><Preguntas items={PREGUNTAS.slice(0, 3)} /></div></section>
      <BandaCTA />
    </>
  );
}
