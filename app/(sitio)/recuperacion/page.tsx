import type { Metadata } from "next";
import { BandaCTA, Cabecera, Servicios } from "@/components/sitio/Bloques";
import { FECHAS } from "@/lib/sitio";

export const metadata: Metadata = { title: "Recuperación" };

export default function Recuperacion() {
  return (
    <>
      <Cabecera etiqueta={`Recuperación · Sede ${FECHAS.sede}`} titulo="Recuperación con criterio médico." texto="Después de tu valoración sabrás qué es bienestar para ti, qué requiere indicación médica y qué no te conviene." />
      <section style={{ paddingBottom: 96 }}>
        <div className="wrap stack">
          <p className="etiqueta punto-rojo">Bienestar</p>
          <Servicios categorias={["recuperacion"]} />
          <p className="etiqueta punto-rojo" style={{ marginTop: 48 }}>Por indicación médica</p>
          <Servicios categorias={["indicacion"]} />
        </div>
      </section>
      <section className="seccion seccion-clara">
        <div className="wrap grid-2" style={{ alignItems: "start" }}>
          <div><p className="etiqueta">Seguridad</p><h2 className="titular">Lo que no es para todos, no se ofrece a todos.</h2></div>
          <p className="lead">La cámara hiperbárica, los sueros y la estética médica solo se hacen con indicación de tu médico. Si falta un dato importante, como tu presión arterial, esperamos a tenerlo.</p>
        </div>
      </section>
      <BandaCTA />
    </>
  );
}
