import type { Metadata } from "next";
import { BandaCTA, Cabecera, Folio, Pasos, Rotulo, Servicios } from "@/components/sitio/Bloques";
import { DESPUES, PASOS } from "@/lib/sitio";

export const metadata: Metadata = { title: "Medicina" };

export default function Medicina() {
  return (
    <>
      <Cabecera etiqueta="Medicina" foto="precision" titulo="Primero, una consulta de verdad." texto="Tu primera consulta de longevidad la hace el Dr. Milton Lara, director médico, por telemedicina. Historia completa, examen y riesgo; en la misma consulta se piden tus exámenes. Con sus resultados, tu plan firmado." />
      <section style={{ paddingBottom: 96 }}><div className="wrap"><Servicios categorias={["medicina"]} /></div></section>
      <section className="seccion seccion-roja">
        <div className="wrap">
          <Folio izq="Nuestra regla" />
          <div className="grid-2" style={{ alignItems: "start" }}>
            <h2 className="titular"><Rotulo t="La tecnología calcula. El médico decide." /></h2>
            <div className="stack">
              <p className="lead">Usamos herramientas que calculan metas, tendencias y señales de alerta. Ninguna decide por ti: ningún plan, orden ni resultado te llega sin la firma de tu médico.</p>
              <p className="lead">Tus resultados te llegan con su lectura. Nunca un número suelto.</p>
            </div>
          </div>
        </div>
      </section>
      <section className="seccion" id="app">
        <div className="wrap grid-2" style={{ alignItems: "start" }}>
          <div><p className="etiqueta">La app</p><h2 className="titular"><Rotulo t="Entre visitas, no estás solo." /></h2></div>
          <div className="rejilla">
            {DESPUES.map((x) => <div key={x.t} className="celda" style={{ minHeight: 0 }}><h3 className="subtitular" style={{ margin: 0 }}>{x.t}</h3><p className="muted" style={{ margin: 0 }}>{x.d}</p></div>)}
          </div>
        </div>
      </section>
      <section className="seccion seccion-gris"><div className="wrap"><Folio izq="Cómo funciona" /><Pasos pasos={PASOS} /></div></section>
      <BandaCTA />
    </>
  );
}
