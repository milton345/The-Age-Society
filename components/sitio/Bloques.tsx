import Link from "next/link";
import { FECHAS, PLANES, PREGUNTAS, SERVICIOS, type Plan, type Servicio } from "@/lib/sitio";
import { formatoCOP } from "@/lib/pagos";

export function Precio({ plan }: { plan: Plan }) {
  if (plan.precio === null) return <p className="precio" style={{ margin: 0 }}>Por confirmar</p>;
  return <p className="precio" style={{ margin: 0 }}>{formatoCOP(plan.precio * 100)}<span className="etiqueta" style={{ marginLeft: 8 }}>{plan.unico ? "pago único" : "al mes"}</span></p>;
}

export function TarjetasPlanes({ claro = false }: { claro?: boolean }) {
  return (
    <div className="rejilla rejilla-3">
      {PLANES.map((p) => (
        <article key={p.id} className={`plan${p.destacado ? " plan-destacado" : ""}`} style={claro ? { background: "var(--tas-white)" } : undefined}>
          <div>
            <p className="etiqueta">{p.unico ? "Entrada" : "Membresía"} · desde {p.desde}</p>
            <h3 style={{ fontSize: 28, fontWeight: 400, margin: "8px 0 4px" }}>{p.nombre}</h3>
            <p className="muted" style={{ margin: 0 }}>{p.bajada}</p>
          </div>
          <Precio plan={p} />
          <ul>{p.incluye.map((i) => <li key={i}>{i}</li>)}</ul>
          <Link className={`btn ${p.destacado ? "btn-primary" : "btn-claro"}`} href="/entrar?modo=registro" style={{ marginTop: "auto", alignSelf: "flex-start" }}>
            {p.unico ? "Agenda tu valoración" : "Empieza con la valoración"}
          </Link>
        </article>
      ))}
    </div>
  );
}

export function TarjetaServicio({ s }: { s: Servicio }) {
  return (
    <article className="celda">
      <p className="etiqueta" style={{ margin: 0 }}>
        {s.acceso === "con_valoracion" ? "Con indicación médica" : s.acceso === "bienestar" ? "Bienestar" : "Médico"} · {s.disponible === "sede_2027" ? "Sede" : "Telemedicina y sede"}
      </p>
      <div>
        <h3 style={{ fontSize: 26, fontWeight: 400, margin: "0 0 8px" }}>{s.nombre}</h3>
        <p className="muted" style={{ margin: 0 }}>{s.resumen}</p>
      </div>
    </article>
  );
}

export function Servicios({ pilar }: { pilar: Servicio["pilar"][] }) {
  return <div className="rejilla rejilla-3">{SERVICIOS.filter((s) => pilar.includes(s.pilar)).map((s) => <TarjetaServicio key={s.id} s={s} />)}</div>;
}

export function Preguntas() {
  return (
    <div className="faq">
      {PREGUNTAS.map((q) => (
        <details key={q.p}><summary>{q.p}</summary><p className="lead" style={{ marginTop: 12 }}>{q.r}</p></details>
      ))}
    </div>
  );
}

export function BandaCTA({ titulo = "Todo empieza con una valoración.", texto = `Telemedicina desde ${FECHAS.telemedicina}. Sede en Medellín ${FECHAS.sede}.` }: { titulo?: string; texto?: string }) {
  return (
    <section className="seccion">
      <div className="wrap row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <h2 className="titular">{titulo}</h2>
          <p className="lead" style={{ margin: 0 }}>{texto}</p>
        </div>
        <Link className="btn btn-primary" href="/entrar?modo=registro">Agenda tu valoración</Link>
      </div>
    </section>
  );
}

export function Cabecera({ etiqueta, titulo, texto }: { etiqueta: string; titulo: string; texto: string }) {
  return (
    <section style={{ padding: "clamp(64px, 12vw, 160px) 0 clamp(48px, 6vw, 80px)" }}>
      <div className="wrap">
        <p className="etiqueta punto-rojo">{etiqueta}</p>
        <h1 className="display" style={{ fontSize: "clamp(40px, 7vw, 104px)" }}>{titulo}</h1>
        <p className="lead">{texto}</p>
      </div>
    </section>
  );
}
