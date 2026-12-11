import type { Metadata } from "next";
import { BandaCTA, Cabecera, Servicios } from "@/components/sitio/Bloques";
import { PASOS } from "@/lib/sitio";

export const metadata: Metadata = { title: "Medicina" };

export default function Medicina() {
  return (
    <>
      <Cabecera etiqueta="Medicina" titulo="Primero, una consulta de verdad." texto="Historia completa, examen, estratificación de riesgo y laboratorios que cambian decisiones. Al final, un plan firmado por tu médico." />
      <section style={{ paddingBottom: 96 }}><div className="wrap"><Servicios pilar={["medicina"]} /></div></section>
      <section className="seccion seccion-clara">
        <div className="wrap grid-2" style={{ alignItems: "start" }}>
          <div><p className="etiqueta">Nuestra regla</p><h2 className="titular">La tecnología calcula. El médico decide.</h2></div>
          <div className="stack">
            <p className="lead">Usamos herramientas que calculan metas, tendencias y señales de alerta. Ninguna decide por ti: ningún plan, orden ni resultado te llega sin la firma de tu médico.</p>
            <p className="lead">Tus resultados te llegan con su lectura. Nunca un número suelto.</p>
          </div>
        </div>
      </section>
      <section className="seccion" id="app">
        <div className="wrap grid-2" style={{ alignItems: "start" }}>
          <div><p className="etiqueta">La app</p><h2 className="titular">Entre visitas, no estás solo.</h2></div>
          <div className="rejilla">
            {[
              ["Tu plan", "Nutrición, entrenamiento y recuperación, firmado por tu médico."],
              ["Check-in semanal", "Dos minutos: peso, fuerza, adherencia, cómo te sientes."],
              ["Señales de alarma", "Si algo no está bien, la app te dice qué hacer y tu médico lo ve."],
              ["Resultados", "Tus laboratorios y tu edad biológica, siempre con la lectura médica."],
            ].map(([t, d]) => <div key={t} className="celda" style={{ minHeight: 0 }}><h3 style={{ fontSize: 22, fontWeight: 400, margin: 0 }}>{t}</h3><p className="muted" style={{ margin: 0 }}>{d}</p></div>)}
          </div>
        </div>
      </section>
      <section className="seccion">
        <div className="wrap"><div className="rejilla rejilla-4">{PASOS.map((p) => <div key={p.n} className="celda"><span className="numero" style={{ color: "var(--tas-red)" }}>{p.n}</span><div><h3 style={{ fontSize: 22, fontWeight: 400, margin: "0 0 6px" }}>{p.titulo}</h3><p className="muted" style={{ margin: 0 }}>{p.texto}</p></div></div>)}</div></div>
      </section>
      <BandaCTA />
    </>
  );
}
