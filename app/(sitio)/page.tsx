import Link from "next/link";
import { Estrella } from "@/components/Estrella";
import { BandaCTA, Pasos, Preguntas } from "@/components/sitio/Bloques";
import { DESPUES, DIRECCION_MEDICA, FECHAS, FORMAS, PASOS, RESPALDO } from "@/lib/sitio";

/** Mosaico de la home: una pieza grande (la entrada médica) y cuatro chicas. */
const MOSAICO = [
  { href: "/medicina", etiqueta: "Medicina · telemedicina y sede", titulo: "Consulta de valoración", texto: "Historia completa, examen, riesgo y un plan firmado por tu médico. Así empieza todo." },
  { href: "/medicina", etiqueta: "Medicina", titulo: "Laboratorios y edad biológica", texto: "Con la lectura de tu médico. Nunca un número suelto." },
  { href: "/recuperacion", etiqueta: "Sede", titulo: "Recuperación", texto: "Contraste, crio, luz roja, masaje." },
  { href: "/servicios#indicacion", etiqueta: "Por valoración", titulo: "Por indicación médica", texto: "Hiperbárica, sueros y Thermage FLX." },
  { href: "/medicina#app", etiqueta: "Entre visitas", titulo: "La app", texto: "Plan, check-in semanal y señales de alarma." },
];

export default function Inicio() {
  return (
    <>
      {/* 1 · Hero: un CTA principal, uno secundario y la barra de reserva pegada abajo */}
      <section className="hero">
        <div className="wrap">
          <p className="etiqueta punto-rojo">Medellín · Telemedicina desde {FECHAS.telemedicina}</p>
          <h1 className="display">Longevidad<br />con médico.</h1>
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end", marginTop: 32 }}>
            <p className="lead" style={{ margin: 0 }}>Consulta médica seria, laboratorios con lectura médica, recuperación y una app que te acompaña entre visitas.</p>
            <div className="row">
              <Link className="btn btn-primary" href="/agenda">Agenda tu valoración</Link>
              <Link className="btn btn-claro" href="/servicios">Ver la carta</Link>
            </div>
          </div>
          <form className="barra-reserva" action="/agenda" method="get" aria-label="Empieza tu reserva">
            <label>
              <span>Modalidad</span>
              <select name="modalidad" defaultValue="telemedicina">
                <option value="telemedicina">Telemedicina · desde {FECHAS.telemedicina}</option>
                <option value="sede">Sede Medellín · lista de espera</option>
              </select>
            </label>
            <label>
              <span>Qué buscas</span>
              <select name="servicio" defaultValue="valoracion">
                <option value="valoracion">Valoración inicial</option>
                <option value="control">Control (ya soy miembro)</option>
                <option value="recuperacion">Recuperación en la sede</option>
              </select>
            </label>
            <button className="btn btn-primary" type="submit">Continuar</button>
          </form>
        </div>
      </section>

      {/* 2 · Mosaico de servicios */}
      <section className="seccion">
        <div className="wrap">
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end", marginBottom: 32 }}>
            <div><p className="etiqueta">Lo que hacemos</p><h2 className="titular" style={{ margin: 0 }}>Medicina primero. Lo demás, con criterio.</h2></div>
            <Link className="btn btn-claro" href="/servicios">Toda la carta</Link>
          </div>
          <div className="rejilla mosaico">
            {MOSAICO.map((m, i) => (
              <Link key={m.titulo} href={m.href} className={`pieza${i === 0 ? " pieza-grande" : ""}`}>
                <p className="etiqueta" style={{ margin: 0 }}>{m.etiqueta}</p>
                <div>
                  <h3 style={{ fontSize: i === 0 ? "clamp(32px, 4vw, 48px)" : 24, fontWeight: 300, margin: "0 0 8px", letterSpacing: "-0.02em" }}>{m.titulo} →</h3>
                  <p className="muted" style={{ margin: 0 }}>{m.texto}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3 · Manifiesto */}
      <section className="seccion">
        <div className="wrap">
          <p className="cita">Primero te conocemos. Después decidimos contigo qué tiene sentido y qué no. La tecnología calcula; <span style={{ color: "var(--tas-red)" }}>el médico decide y firma.</span></p>
        </div>
      </section>

      {/* 4 · Cómo funciona (sección clara: datos) */}
      <section className="seccion seccion-clara">
        <div className="wrap">
          <p className="etiqueta">Cómo funciona</p>
          <h2 className="titular">Cuatro pasos. Un médico en cada uno.</h2>
          <div style={{ marginTop: 32 }}><Pasos pasos={PASOS} /></div>
        </div>
      </section>

      {/* 5 · Después de la consulta: la app */}
      <section className="seccion">
        <div className="wrap grid-2" style={{ alignItems: "start" }}>
          <div>
            <p className="etiqueta">Después de la consulta</p>
            <h2 className="titular">Entre visitas, no estás solo.</h2>
            <p className="lead">La app lleva tu plan firmado y tu seguimiento. Si algo no está bien, tu médico lo ve.</p>
          </div>
          <div className="rejilla">
            {DESPUES.map((x) => <div key={x.t} className="celda" style={{ minHeight: 0 }}><h3 style={{ fontSize: 22, fontWeight: 400, margin: 0 }}>{x.t}</h3><p className="muted" style={{ margin: 0 }}>{x.d}</p></div>)}
          </div>
        </div>
      </section>

      {/* 6 · Membresías: primero se educa */}
      <section className="seccion">
        <div className="wrap">
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end", marginBottom: 32 }}>
            <div><p className="etiqueta">Membresías</p><h2 className="titular" style={{ margin: 0 }}>No necesitas membresía para empezar.</h2></div>
            <Link className="btn btn-claro" href="/membresias">Comparar niveles</Link>
          </div>
          <Pasos pasos={FORMAS} acento />
        </div>
      </section>

      {/* 7 · La sede */}
      <section className="seccion" style={{ background: "radial-gradient(70% 80% at 85% 50%, rgba(255,30,0,0.25), transparent 70%), var(--tas-black)" }}>
        <div className="wrap grid-2" style={{ alignItems: "end" }}>
          <div>
            <p className="etiqueta">La sede · Medellín</p>
            <h2 className="titular">Concreto, acero y luz.<br />Nada que parezca un hospital.</h2>
            <p className="lead">Abre {FECHAS.sede}. Mientras tanto, la consulta y el seguimiento empiezan por telemedicina en {FECHAS.telemedicina}.</p>
            <div className="row">
              <Link className="btn btn-claro" href="/la-sede">Conocer la sede</Link>
              <Link className="btn btn-claro" href="/entrar?modo=registro">Lista de espera</Link>
            </div>
          </div>
          <div style={{ justifySelf: "end" }}><Estrella size={220} color="var(--tas-red)" /></div>
        </div>
      </section>

      {/* 8 · Respaldo y dirección médica */}
      <section className="seccion seccion-clara">
        <div className="wrap">
          <div className="grid-2" style={{ alignItems: "end", marginBottom: 32 }}>
            <div><p className="etiqueta">En qué nos apoyamos</p><h2 className="titular" style={{ margin: 0 }}>Rigor, no promesas.</h2></div>
            <p className="lead" style={{ margin: 0 }}>Dirección médica: <strong style={{ color: "var(--tas-black)", fontWeight: 500 }}>{DIRECCION_MEDICA.nombre}</strong>, {DIRECCION_MEDICA.rol.toLowerCase()}.</p>
          </div>
          <div className="rejilla rejilla-4">
            {RESPALDO.map((x) => <div key={x.t} className="celda"><h3 style={{ fontSize: 22, fontWeight: 500, margin: 0 }}>{x.t}</h3><p className="muted" style={{ margin: 0 }}>{x.d}</p></div>)}
          </div>
        </div>
      </section>

      {/* 9 · Preguntas */}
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
