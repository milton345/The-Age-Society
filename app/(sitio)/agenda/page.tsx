import type { Metadata } from "next";
import Link from "next/link";
import { Cabecera, Folio, Pasos, Rotulo } from "@/components/sitio/Bloques";
import { enlaceConcierge } from "@/components/sitio/Concierge";
import { FECHAS, PASOS_RESERVA, PUERTAS } from "@/lib/sitio";
import { getSesion } from "@/lib/session";
import { homeFor } from "@/lib/roles";

export const metadata: Metadata = { title: "Agenda" };

type Params = { modalidad?: string; servicio?: string };

export default async function Agenda({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const sesion = await getSesion();
  const paciente = sesion?.role === "patient";
  const concierge = enlaceConcierge();

  // A dónde lleva cada puerta según quién llega.
  const href = (id: string, base: string) => {
    if (id === "valoracion" && paciente) return "/m/citas/nueva";
    if (id === "hablar") return concierge.href;
    return base;
  };

  const aviso =
    sp.servicio === "control"
      ? { texto: "Los controles se agendan desde tu espacio, con el médico que te atiende.", boton: sesion ? "Ir a mi espacio" : "Entrar", href: sesion ? (paciente ? "/m/citas/nueva" : homeFor(sesion.role)) : "/entrar" }
      : sp.modalidad === "sede" || sp.servicio === "recuperacion"
        ? { texto: `La sede abre ${FECHAS.sede}. Crea tu cuenta y te avisamos dentro de tu espacio. Mientras tanto, puedes empezar con la consulta de longevidad por telemedicina.`, boton: "Unirme a la lista de espera", href: "/entrar?modo=registro" }
        : null;

  return (
    <>
      <Cabecera etiqueta="Agenda" titulo="¿Por dónde empiezas?" texto={`Telemedicina desde ${FECHAS.telemedicina}. Sede en Medellín ${FECHAS.sede}.`} />
      {aviso && (
        <section style={{ paddingBottom: 48 }}>
          <div className="wrap">
            <div className="aviso-sitio" role="status">
              <p style={{ margin: 0 }}>{aviso.texto}</p>
              <Link className="btn btn-claro" href={aviso.href}>{aviso.boton}</Link>
            </div>
          </div>
        </section>
      )}
      <section style={{ paddingBottom: 96 }}>
        <div className="wrap">
          <div className="rejilla rejilla-3">
            {PUERTAS.map((p, i) => {
              const destino = href(p.id, p.href);
              const externo = p.id === "hablar" && concierge.externo;
              return (
                <article key={p.id} className={`plan${i === 0 ? " plan-destacado" : ""}`}>
                  <p className="etiqueta" style={{ margin: 0 }}>{i === 0 ? <span className="punto-rojo">{p.etiqueta}</span> : p.etiqueta}</p>
                  <h2 className="subtitular" style={{ fontSize: 34, margin: 0 }}>{p.titulo}</h2>
                  <p className="muted" style={{ margin: 0 }}>{p.texto}</p>
                  {externo ? (
                    <a className="btn btn-claro" href={destino} target="_blank" rel="noopener noreferrer" style={{ marginTop: "auto", alignSelf: "flex-start" }}>{p.boton}</a>
                  ) : (
                    <Link className={`btn ${i === 0 ? "btn-primary" : "btn-claro"}`} href={destino} style={{ marginTop: "auto", alignSelf: "flex-start" }}>{i === 0 && paciente ? "Agendar" : p.boton}</Link>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>
      <section className="seccion seccion-clara">
        <div className="wrap">
          <Folio izq="Cómo es la reserva" />
          <h2 className="titular"><Rotulo t="Cuatro pasos, en tu espacio privado." /></h2>
          <div style={{ marginTop: 32 }}><Pasos pasos={PASOS_RESERVA} /></div>
          <p className="muted" style={{ fontSize: 13, marginTop: 16 }}>No atendemos urgencias. Ante una urgencia, llama al 123.</p>
        </div>
      </section>
    </>
  );
}
