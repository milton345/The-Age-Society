import type { Metadata } from "next";
import Link from "next/link";
import { BandaCTA, Cabecera, Comparador, Pasos, Preguntas, TarjetasPlanes } from "@/components/sitio/Bloques";
import { enlaceConcierge } from "@/components/sitio/Concierge";
import { FORMAS, PREGUNTAS } from "@/lib/sitio";

export const metadata: Metadata = { title: "Membresías" };

export default function Membresias() {
  const concierge = enlaceConcierge();
  return (
    <>
      <Cabecera etiqueta="Membresías" titulo="No necesitas membresía para empezar." texto="Empiezas con la valoración. Si quieres seguimiento continuo, eliges cómo quedarte: por telemedicina, o con la sede cuando abra." />

      {/* 1 · Tres formas de estar */}
      <section style={{ paddingBottom: 96 }}><div className="wrap"><Pasos pasos={FORMAS} acento /></div></section>

      {/* 2 · Niveles */}
      <section className="seccion">
        <div className="wrap">
          <p className="etiqueta">Niveles</p>
          <h2 className="titular">Una entrada médica. Tres formas de quedarte.</h2>
          <p className="lead" style={{ marginBottom: 32 }}>Precios en definición. Los niveles de la sede abren como lista de espera.</p>
          <TarjetasPlanes />
        </div>
      </section>

      {/* 3 · Comparador con filas fijas */}
      <section className="seccion seccion-clara">
        <div className="wrap">
          <p className="etiqueta">Compara</p>
          <h2 className="titular">Qué incluye cada nivel.</h2>
          <Comparador />
          <p className="muted" style={{ fontSize: 13, marginTop: 16 }}>Lo que requiere indicación médica (hiperbárica, sueros, estética médica) nunca viene incluido en una membresía: se usa solo si tu médico lo indica después de la valoración. Sauna infrarroja y crio, dentro de lo que diga tu plan firmado.</p>
        </div>
      </section>

      {/* 4 · Conversación */}
      <section className="seccion">
        <div className="wrap row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <h2 className="titular">¿No sabes qué nivel te sirve?</h2>
            <p className="lead" style={{ margin: 0 }}>Empieza con la valoración. Tu médico te dirá qué tiene sentido para ti, y luego eliges.</p>
          </div>
          <div className="row">
            <Link className="btn btn-primary" href="/agenda">Agenda tu valoración</Link>
            {concierge.externo
              ? <a className="btn btn-claro" href={concierge.href} target="_blank" rel="noopener noreferrer">Escríbenos</a>
              : <Link className="btn btn-claro" href="/preguntas">Preguntas</Link>}
          </div>
        </div>
      </section>

      <section className="seccion"><div className="wrap grid-2" style={{ alignItems: "start" }}><h2 className="titular">Preguntas</h2><Preguntas items={PREGUNTAS.slice(0, 3)} /></div></section>
      <BandaCTA />
    </>
  );
}
