import Link from "next/link";
import { Estrella } from "@/components/Estrella";
import { BandaCTA, Preguntas, Servicios, TarjetasPlanes } from "@/components/sitio/Bloques";
import { FECHAS, PASOS } from "@/lib/sitio";

export default function Inicio() {
  return (
    <>
      {/* 1 · Hero a pantalla completa, un CTA */}
      <section className="hero">
        <div className="wrap">
          <p className="etiqueta punto-rojo">Medellín · Telemedicina desde {FECHAS.telemedicina}</p>
          <h1 className="display">Longevidad<br />con médico.</h1>
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end", marginTop: 32 }}>
            <p className="lead" style={{ margin: 0 }}>Consulta médica seria, laboratorios con lectura médica, recuperación y una app que te acompaña entre visitas.</p>
            <div className="row">
              <Link className="btn btn-primary" href="/entrar?modo=registro">Agenda tu valoración</Link>
              <Link className="btn btn-claro" href="/membresias">Ver membresías</Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2 · Manifiesto */}
      <section className="seccion">
        <div className="wrap grid-2" style={{ alignItems: "start" }}>
          <p className="etiqueta">Qué es The Age Society</p>
          <div>
            <h2 className="titular">Ciencia contemporánea, aplicada a una persona: tú.</h2>
            <p className="lead">Primero te conocemos. Después decidimos juntos qué tiene sentido para ti y qué no. Cada plan lo escribe y lo firma un médico; la tecnología calcula, el médico decide.</p>
          </div>
        </div>
      </section>

      {/* 3 · Tres pilares */}
      <section className="seccion" style={{ paddingTop: 0, borderTop: "none" }}>
        <div className="wrap">
          <div className="rejilla rejilla-3">
            {[
              { href: "/medicina", n: "01", t: "Medicina", d: "Valoración, laboratorios por objetivo, edad biológica con lectura médica y controles." },
              { href: "/recuperacion", n: "02", t: "Recuperación", d: "Contraste, crio, luz roja, masaje. Hiperbárica y sueros solo con indicación médica." },
              { href: "/medicina#app", n: "03", t: "La app", d: "Tu plan firmado, tu check-in semanal y tus resultados, siempre con la lectura de tu médico." },
            ].map((p) => (
              <Link key={p.n} href={p.href} className="celda" style={{ minHeight: 320 }}>
                <span className="numero" style={{ color: "var(--tas-red)" }}>{p.n}</span>
                <div><h3 style={{ fontSize: 32, fontWeight: 400, margin: "0 0 8px" }}>{p.t} →</h3><p className="muted" style={{ margin: 0 }}>{p.d}</p></div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4 · Cómo funciona (claro: datos) */}
      <section className="seccion seccion-clara">
        <div className="wrap">
          <p className="etiqueta">Cómo funciona</p>
          <h2 className="titular">Cuatro pasos. Un médico en cada uno.</h2>
          <div className="rejilla rejilla-4" style={{ marginTop: 32 }}>
            {PASOS.map((p) => (
              <div key={p.n} className="celda">
                <span className="numero">{p.n}</span>
                <div><h3 style={{ fontSize: 22, fontWeight: 500, margin: "0 0 6px" }}>{p.titulo}</h3><p className="muted" style={{ margin: 0 }}>{p.texto}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5 · Servicios */}
      <section className="seccion">
        <div className="wrap">
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end", marginBottom: 32 }}>
            <div><p className="etiqueta">En la sede</p><h2 className="titular" style={{ margin: 0 }}>Recuperación, con criterio médico.</h2></div>
            <Link className="btn btn-claro" href="/recuperacion">Ver todo</Link>
          </div>
          <Servicios pilar={["recuperacion", "estetica"]} />
        </div>
      </section>

      {/* 6 · Membresías */}
      <section className="seccion">
        <div className="wrap">
          <p className="etiqueta">Membresías</p>
          <h2 className="titular">Una entrada médica. Dos formas de quedarte.</h2>
          <p className="lead" style={{ marginBottom: 32 }}>Precios en definición. Agenda tu valoración y te contamos primero.</p>
          <TarjetasPlanes />
        </div>
      </section>

      {/* 7 · La sede */}
      <section className="seccion" style={{ background: "radial-gradient(70% 80% at 85% 50%, rgba(255,30,0,0.25), transparent 70%), var(--tas-black)" }}>
        <div className="wrap grid-2" style={{ alignItems: "end" }}>
          <div>
            <p className="etiqueta">La sede · Medellín</p>
            <h2 className="titular">Concreto, acero y luz.<br />Nada que parezca un hospital.</h2>
            <p className="lead">Abre {FECHAS.sede}. Mientras tanto, la consulta y el seguimiento empiezan por telemedicina en {FECHAS.telemedicina}.</p>
            <Link className="btn btn-claro" href="/la-sede">Conocer la sede</Link>
          </div>
          <div style={{ justifySelf: "end" }}><Estrella size={220} color="var(--tas-red)" /></div>
        </div>
      </section>

      {/* 8 · Preguntas */}
      <section className="seccion">
        <div className="wrap grid-2" style={{ alignItems: "start" }}>
          <div><p className="etiqueta">Preguntas</p><h2 className="titular">Lo que suelen preguntarnos.</h2></div>
          <Preguntas />
        </div>
      </section>

      <BandaCTA />
    </>
  );
}
