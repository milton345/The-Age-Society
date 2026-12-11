import { Fragment } from "react";
import Link from "next/link";
import { Foto, PieFoto } from "./Foto";
import type { FotoId } from "@/lib/fotos";
import {
  CATEGORIAS, CTA_RESERVA, FECHAS, FILAS_COMPARADOR, MODALIDAD, PLANES, PREGUNTAS, SERVICIOS,
  textoDuracion, type Categoria, type Celda, type Plan, type Servicio,
} from "@/lib/sitio";
import { formatoCOP } from "@/lib/pagos";

export function Precio({ plan }: { plan: Plan }) {
  if (plan.precio === null) return <p className="precio" style={{ margin: 0 }}>Por definir</p>;
  return <p className="precio" style={{ margin: 0 }}>{formatoCOP(plan.precio * 100)}<span className="etiqueta" style={{ marginLeft: 8 }}>{plan.unico ? "pago único" : "al mes"}</span></p>;
}

export function TarjetasPlanes() {
  return (
    <div className="rejilla rejilla-4">
      {PLANES.map((p) => (
        <article key={p.id} className={`plan${p.destacado ? " plan-destacado" : ""}`}>
          <div>
            <p className="etiqueta">{p.unico ? "Entrada" : "Membresía"} · {p.listaEspera ? "lista de espera" : `desde ${p.desde}`}</p>
            <h3 className="subtitular" style={{ margin: "8px 0 4px" }}>{p.nombre}</h3>
            <p className="muted" style={{ margin: 0 }}>{p.bajada}</p>
          </div>
          <Precio plan={p} />
          <ul>{p.incluye.map((i) => <li key={i}>{i}</li>)}</ul>
          <Link className={`btn ${p.destacado ? "btn-primary" : "btn-claro"}`} href={p.listaEspera ? "/entrar?modo=registro" : "/agenda"} style={{ marginTop: "auto", alignSelf: "flex-start" }}>
            {p.unico ? "Agenda tu consulta" : p.listaEspera ? "Lista de espera" : "Empieza por la consulta"}
          </Link>
        </article>
      ))}
    </div>
  );
}

function ValorCelda({ v }: { v: Celda }) {
  if (v === true) return <span aria-label="Incluido">✓</span>;
  if (v === false) return <span aria-label="No incluido" className="muted">—</span>;
  if (v === null) return <span className="etiqueta">Por definir</span>;
  return <>{v}</>;
}

/** Comparador con filas fijas: lo mismo para todos los niveles, sin letra pequeña. */
export function Comparador() {
  return (
    <div style={{ overflowX: "auto" }}>
      <table className="dense comparador">
        <thead><tr><th scope="col"><span className="sr-only">Qué incluye</span></th>{PLANES.map((p) => <th key={p.id} scope="col">{p.nombre}</th>)}</tr></thead>
        <tbody>
          {FILAS_COMPARADOR.map((f) => (
            <tr key={f.fila}>
              <th scope="row">{f.fila}</th>
              {PLANES.map((p) => <td key={p.id}><ValorCelda v={f.v[p.id]} /></td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Meta({ s }: { s: Servicio }) {
  const dur = textoDuracion(s.duracionMin);
  return (
    <p className="etiqueta" style={{ margin: 0 }}>
      {CTA_RESERVA[s.reserva].etiqueta} · {MODALIDAD[s.modalidad]}
      {dur && <> · {dur}</>}
      {s.precioDesde !== null && <> · desde {formatoCOP(s.precioDesde * 100)}</>}
    </p>
  );
}

export function TarjetaServicio({ s }: { s: Servicio }) {
  return (
    <article className="celda">
      <Meta s={s} />
      <div>
        <h3 className="subtitular">{s.nombre}</h3>
        <p className="muted" style={{ margin: 0 }}>{s.resumen}</p>
      </div>
    </article>
  );
}

export function Servicios({ categorias }: { categorias: Categoria[] }) {
  return <div className="rejilla rejilla-3">{SERVICIOS.filter((s) => categorias.includes(s.categoria)).map((s) => <TarjetaServicio key={s.id} s={s} />)}</div>;
}

/** La carta: una fila por servicio con dónde, cómo se reserva y el botón que corresponde. */
export function Carta() {
  return (
    <>
      {CATEGORIAS.map((c) => (
        <section key={c.id} id={c.id} className="carta-categoria">
          <div className="wrap">
            <div className="carta-cabeza">
              <h2 className="titular" style={{ margin: 0 }}><Rotulo t={`${c.nombre}.`} /></h2>
              <p className="muted" style={{ margin: 0, maxWidth: 420 }}>{c.bajada}</p>
            </div>
            {SERVICIOS.filter((s) => s.categoria === c.id).map((s) => {
              const cta = CTA_RESERVA[s.reserva];
              return (
                <article key={s.id} className="carta-fila">
                  <div>
                    <h3>{s.nombre}</h3>
                    <p className="muted" style={{ margin: 0 }}>{s.resumen}</p>
                  </div>
                  <Meta s={s} />
                  <Link className={`btn ${s.reserva === "agendar" ? "btn-primary" : "btn-claro"}`} href={cta.href}>{cta.boton}</Link>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}

export function Pasos({ pasos, acento = false }: { pasos: { n: string; titulo: string; texto: string }[]; acento?: boolean }) {
  return (
    <div className="rejilla rejilla-4">
      {pasos.map((p) => (
        <div key={p.n} className="celda">
          <span className="numero" style={acento ? { color: "var(--tas-red)" } : undefined}>{p.n}</span>
          <div><h3 className="subtitular">{p.titulo}</h3><p className="muted" style={{ margin: 0 }}>{p.texto}</p></div>
        </div>
      ))}
    </div>
  );
}

export function Preguntas({ items = PREGUNTAS }: { items?: { p: string; r: string }[] }) {
  return (
    <div className="faq">
      {items.map((q) => (
        <details key={q.p}><summary>{q.p}</summary><p className="lead" style={{ marginTop: 12 }}>{q.r}</p></details>
      ))}
    </div>
  );
}

/** Cierre de página: degradado negro → Signal Red, como "The future is now" de Nomádica. */
export function BandaCTA({ titulo = "Todo empieza con una consulta.", texto = `Telemedicina desde ${FECHAS.telemedicina}. Sede en Medellín ${FECHAS.sede}.` }: { titulo?: string; texto?: string }) {
  return (
    <section className="seccion degradado">
      <div className="wrap">
        <Folio izq="Empieza" der="Medellín · 2027" />
        <h2 className="display" style={{ maxWidth: 1100 }}><Rotulo t={titulo} /></h2>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end", marginTop: "clamp(40px, 8vw, 120px)" }}>
          <p className="subtitular" style={{ margin: 0, maxWidth: 560, fontSize: "clamp(24px, 2.2vw, 30px)" }}>{texto}</p>
          <Link className="btn btn-blanco" href="/agenda">Agenda tu consulta</Link>
        </div>
      </div>
    </section>
  );
}

/** Titular con el punto final en rojo (firma tipográfica de Nomádica). "\n" = salto de línea. */
export function Rotulo({ t }: { t: string }) {
  const conPunto = t.endsWith(".");
  const lineas = (conPunto ? t.slice(0, -1) : t).split("\n");
  return (
    <>
      {lineas.map((l, i) => <Fragment key={i}>{i > 0 && <br />}{l}</Fragment>)}
      {conPunto && <span className="pto">.</span>}
    </>
  );
}

/** Fila técnica de las láminas: "THE AGE SOCIETY · <sección>" a la izquierda y un dato a la derecha. */
export function Folio({ izq, der }: { izq: string; der?: string }) {
  return (
    <p className="folio"><span>The Age Society · {izq}</span>{der && <span>{der}</span>}</p>
  );
}

export function Cabecera({ etiqueta, titulo, texto, foto, pie = "Fotografía · imagen de referencia" }: {
  etiqueta: string; titulo: string; texto: string; foto?: FotoId; pie?: string;
}) {
  const cuerpo = (
    <div>
      <p className="etiqueta punto-rojo">{etiqueta}</p>
      <h1 className="display" style={{ fontSize: "clamp(48px, 8vw, 128px)" }}><Rotulo t={titulo} /></h1>
      <p className="lead" style={{ marginTop: 24 }}>{texto}</p>
    </div>
  );
  return (
    <section className="cabecera">
      <div className="wrap">
        <Folio izq={etiqueta.split(" · ")[0]} der="Medellín · 2027" />
        {foto ? (
          <div className="cabecera-foto">
            {cuerpo}
            <figure>
              <Foto id={foto} sizes="(max-width: 860px) 100vw, 40vw" prioridad />
              <figcaption><PieFoto>{pie}</PieFoto></figcaption>
            </figure>
          </div>
        ) : cuerpo}
      </div>
    </section>
  );
}
