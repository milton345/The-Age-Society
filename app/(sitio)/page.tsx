import Link from "next/link";
import { BandaCTA, Folio, Pasos, Preguntas, Rotulo } from "@/components/sitio/Bloques";
import { Foto, PieFoto } from "@/components/sitio/Foto";
import { DESPUES, DIRECCION_MEDICA, FASES, FECHAS, FORMAS, PASOS, RESPALDO } from "@/lib/sitio";

/**
 * Home con el lenguaje de Nomádica (Presentación 02 y moodboard "The New Code"): foto con luz roja
 * a sangre, folio técnico en cada bloque, titulares con punto rojo y bloques de la paleta.
 */
const MOSAICO = [
  { href: "/medicina", etiqueta: "Medicina · telemedicina", titulo: "Consulta de longevidad", texto: `Con el Dr. Milton Lara, por telemedicina desde ${FECHAS.telemedicina}. En la consulta se piden tus exámenes.`, clase: "pieza-grande" },
  { href: "/medicina", etiqueta: "Medicina", titulo: "Exámenes y edad biológica", texto: "Con la lectura de tu médico. Nunca un número suelto.", clase: "pieza-roja" },
  { href: "/recuperacion", etiqueta: "Sede · fase 1", titulo: "Recuperación", texto: "Crio, sauna, luz roja y masaje.", clase: "pieza-gris" },
  { href: "/servicios#indicacion", etiqueta: "Sede · con indicación", titulo: "Por indicación médica", texto: "Hiperbárica, sueros y estética médica.", clase: "pieza-blanca" },
  { href: "/medicina#app", etiqueta: "Entre visitas", titulo: "La app", texto: "Plan, check-in semanal y señales de alarma.", clase: "" },
];

const TOTAL = "09";

export default function Inicio() {
  return (
    <>
      {/* 01 · Hero: foto a sangre con folio rojo arriba (lámina 21) y la barra de reserva abajo */}
      <section className="hero">
        <Foto id="luz" fondo prioridad sizes="(max-width: 720px) 100vw, 55vw" />
        <div className="wrap hero-cuerpo">
          <p className="hero-meta"><span>Medellín · Colombia</span><span>The Age Society</span><span>2027</span></p>
          <div>
            <p className="etiqueta punto-rojo">Centro de longevidad · Telemedicina desde {FECHAS.telemedicina}</p>
            <h1 className="display"><Rotulo t={"Longevidad\ncon médico."} /></h1>
            <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end", marginTop: 32 }}>
              <p className="lead" style={{ margin: 0, color: "var(--tas-white)" }}>Medicina seria, exámenes con lectura médica, recuperación y una app que te acompaña entre visitas.</p>
              <Link className="btn btn-claro" href="/servicios">Ver la carta</Link>
            </div>
            <form className="barra-reserva" action="/agenda" method="get" aria-label="Empieza tu reserva">
              <label>
                <span>Modalidad</span>
                <select name="modalidad" defaultValue="telemedicina">
                  <option value="telemedicina">Telemedicina · desde feb. 2027</option>
                  <option value="sede">Sede Medellín · lista de espera</option>
                </select>
              </label>
              <label>
                <span>Qué buscas</span>
                <select name="servicio" defaultValue="valoracion">
                  <option value="valoracion">Consulta de longevidad</option>
                  <option value="control">Control (ya soy miembro)</option>
                  <option value="recuperacion">Recuperación en la sede</option>
                </select>
              </label>
              <button className="btn btn-primary" type="submit">Continuar</button>
            </form>
          </div>
        </div>
      </section>

      {/* 02 · Mosaico: una pieza con foto y cuatro en la paleta */}
      <section className="seccion">
        <div className="wrap">
          <Folio izq="Lo que hacemos" der={`02 / ${TOTAL}`} />
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end", marginBottom: 40 }}>
            <h2 className="titular" style={{ margin: 0, maxWidth: 820 }}><Rotulo t="Medicina primero. Lo demás, con criterio." /></h2>
            <Link className="btn btn-claro" href="/servicios">Toda la carta</Link>
          </div>
          <div className="rejilla mosaico">
            {MOSAICO.map((m) => (
              <Link key={m.titulo} href={m.href} className={`pieza ${m.clase}`}>
                {m.clase === "pieza-grande" && <Foto id="capucha" fondo sizes="(max-width: 900px) 100vw, 45vw" />}
                <p className="etiqueta" style={{ margin: 0 }}>{m.etiqueta}</p>
                <div>
                  <h3>{m.titulo} →</h3>
                  <p className="muted" style={{ margin: 0 }}>{m.texto}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 03 · Manifiesto en Signal Red: la regla de la casa */}
      <section className="seccion seccion-roja">
        <div className="wrap">
          <Folio izq="The New Code · Ciencia contemporánea" der={`03 / ${TOTAL}`} />
          <p className="cita">Primero te conocemos. Después decidimos contigo qué tiene sentido y qué no. La tecnología calcula; el médico decide y firma<span className="pto">.</span></p>
          <ul className="chips" style={{ marginTop: 40 }} aria-label="Cómo trabajamos">
            {["Ciencia", "Precisión", "Medicina", "Tecnología", "Seguimiento"].map((c) => <li key={c}>{c}</li>)}
          </ul>
        </div>
      </section>

      {/* 04 · Cómo funciona (Lab Grey) */}
      <section className="seccion seccion-gris">
        <div className="wrap">
          <Folio izq="Cómo funciona" der={`04 / ${TOTAL}`} />
          <h2 className="titular"><Rotulo t="Cuatro pasos. Un médico en cada uno." /></h2>
          <div style={{ marginTop: 40 }}><Pasos pasos={PASOS} /></div>
        </div>
      </section>

      {/* 05 · Después de la consulta: la app */}
      <section className="seccion">
        <div className="wrap">
          <Folio izq="Después de la consulta" der={`05 / ${TOTAL}`} />
          <div className="grid-2" style={{ alignItems: "start" }}>
            <div>
              <h2 className="titular"><Rotulo t="Entre visitas, no estás solo." /></h2>
              <p className="lead">La app lleva tu plan firmado y tu seguimiento. Si algo no está bien, tu médico lo ve.</p>
            </div>
            <div className="rejilla">
              {DESPUES.map((x) => <div key={x.t} className="celda" style={{ minHeight: 0 }}><h3 className="subtitular" style={{ margin: 0 }}>{x.t}</h3><p className="muted" style={{ margin: 0 }}>{x.d}</p></div>)}
            </div>
          </div>
        </div>
      </section>

      {/* 06 · Membresías: primero se educa */}
      <section className="seccion seccion-clara">
        <div className="wrap">
          <Folio izq="Membresías" der={`06 / ${TOTAL}`} />
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end", marginBottom: 40 }}>
            <h2 className="titular" style={{ margin: 0 }}><Rotulo t="No necesitas membresía para empezar." /></h2>
            <Link className="btn btn-dark" href="/membresias">Comparar niveles</Link>
          </div>
          <Pasos pasos={FORMAS} acento />
        </div>
      </section>

      {/* 07 · La sede: banda de foto a sangre y las dos fases */}
      <section className="banda-foto">
        <Foto id="tela" fondo sizes="100vw" />
        <div className="wrap">
          <Folio izq="La sede · Medellín" der={`07 / ${TOTAL}`} />
          <h2 className="display" style={{ fontSize: "clamp(44px, 7.5vw, 120px)" }}><Rotulo t={"Concreto, acero y luz.\nNada que parezca un hospital."} /></h2>
          <div className="grid-2" style={{ marginTop: 40, alignItems: "end" }}>
            <div className="rejilla">
              {FASES.map((f) => (
                <div key={f.n} className="celda" style={{ minHeight: 0, background: "rgba(0,0,0,0.6)" }}>
                  <p className="etiqueta" style={{ margin: 0, color: "var(--tas-red)" }}>{f.n}</p>
                  <div><h3 className="subtitular">{f.titulo}</h3><p className="muted" style={{ margin: 0 }}>{f.texto}</p></div>
                </div>
              ))}
            </div>
            <div className="stack" style={{ justifySelf: "end" }}>
              <p className="lead" style={{ margin: 0 }}>Mientras tanto, la consulta y el seguimiento empiezan por telemedicina en {FECHAS.telemedicina}.</p>
              <div className="row">
                <Link className="btn btn-claro" href="/la-sede">Conocer la sede</Link>
                <Link className="btn btn-claro" href="/entrar?modo=registro">Lista de espera</Link>
              </div>
              <PieFoto>Fotografía · imagen de referencia, no es la sede</PieFoto>
            </div>
          </div>
        </div>
      </section>

      {/* 08 · Respaldo y dirección médica */}
      <section className="seccion seccion-clara">
        <div className="wrap">
          <Folio izq="En qué nos apoyamos" der={`08 / ${TOTAL}`} />
          <div className="grid-2" style={{ alignItems: "end", marginBottom: 40 }}>
            <h2 className="titular" style={{ margin: 0 }}><Rotulo t="Rigor, no promesas." /></h2>
            <p className="lead" style={{ margin: 0 }}>Dirección médica: <strong style={{ color: "var(--tas-black)", fontWeight: 500 }}>{DIRECCION_MEDICA.nombre}</strong>, {DIRECCION_MEDICA.rol.toLowerCase()}. Tu primera consulta de longevidad la hace él.</p>
          </div>
          <div className="rejilla rejilla-4">
            {RESPALDO.map((x) => <div key={x.t} className="celda"><h3 className="subtitular" style={{ margin: 0 }}>{x.t}</h3><p className="muted" style={{ margin: 0 }}>{x.d}</p></div>)}
          </div>
        </div>
      </section>

      {/* 09 · Preguntas */}
      <section className="seccion">
        <div className="wrap">
          <Folio izq="Preguntas" der={`09 / ${TOTAL}`} />
          <div className="grid-2" style={{ alignItems: "start" }}>
            <h2 className="titular"><Rotulo t="Lo que suelen preguntarnos." /></h2>
            <Preguntas />
          </div>
        </div>
      </section>

      <BandaCTA />
    </>
  );
}
