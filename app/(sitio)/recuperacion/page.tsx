import type { Metadata } from "next";
import { BandaCTA, Cabecera, Folio, Rotulo, Servicios } from "@/components/sitio/Bloques";
import { FECHAS } from "@/lib/sitio";

export const metadata: Metadata = { title: "Recuperación" };

export default function Recuperacion() {
  return (
    <>
      <Cabecera etiqueta={`Recuperación · Sede ${FECHAS.sede}`} foto="panel" pie="Fotografía · imagen de referencia, no es un equipo de la sede" titulo="Recuperación con criterio médico." texto="Después de tu consulta sabrás qué es bienestar para ti, qué requiere indicación médica y qué no te conviene." />
      <section style={{ paddingBottom: 96 }}>
        <div className="wrap stack">
          <p className="etiqueta punto-rojo">Bienestar · club de la sede, fase 1</p>
          <Servicios categorias={["recuperacion"]} />
          <p className="etiqueta punto-rojo" style={{ marginTop: 48 }}>Por indicación médica · fase médica de la sede</p>
          <Servicios categorias={["indicacion"]} />
        </div>
      </section>
      <section className="seccion seccion-gris">
        <div className="wrap">
          <Folio izq="Seguridad" />
          <div className="grid-2" style={{ alignItems: "start" }}>
            <h2 className="titular"><Rotulo t="Lo que no es para todos, no se ofrece a todos." /></h2>
            <p className="lead">La cámara hiperbárica, los sueros, el láser terapéutico y la estética médica solo se hacen con indicación de tu médico. Si falta un dato importante, como tu presión arterial, esperamos a tenerlo.</p>
          </div>
        </div>
      </section>
      <BandaCTA />
    </>
  );
}
