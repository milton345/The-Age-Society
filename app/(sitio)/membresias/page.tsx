import type { Metadata } from "next";
import { BandaCTA, Cabecera, Preguntas, TarjetasPlanes } from "@/components/sitio/Bloques";
import { PLANES } from "@/lib/sitio";

export const metadata: Metadata = { title: "Membresías" };

const FILAS = [
  { t: "Consulta de valoración inicial", v: ["✓", "Requisito", "Requisito"] },
  { t: "Laboratorios base con lectura médica", v: ["✓", "Controles según plan", "Controles según plan"] },
  { t: "Plan firmado en la app", v: ["✓", "✓", "✓"] },
  { t: "Check-in semanal y señales de alarma", v: ["—", "✓", "✓"] },
  { t: "Controles médicos (telemedicina)", v: ["—", "✓", "✓"] },
  { t: "Recuperación de bienestar en la sede", v: ["—", "—", "✓"] },
  { t: "Hiperbárica, sueros y Thermage (con indicación)", v: ["—", "—", "Tarifa de miembro"] },
  { t: "Medición funcional presencial", v: ["—", "—", "✓"] },
];

export default function Membresias() {
  return (
    <>
      <Cabecera etiqueta="Membresías" titulo="Elige cómo quieres acompañarte." texto="Todo empieza con la valoración. Después, puedes seguir con nosotros por telemedicina o sumar la sede cuando abra." />
      <section style={{ paddingBottom: 96 }}><div className="wrap"><TarjetasPlanes /></div></section>
      <section className="seccion seccion-clara">
        <div className="wrap">
          <p className="etiqueta">Compara</p>
          <h2 className="titular">Qué incluye cada una.</h2>
          <div style={{ overflowX: "auto" }}>
            <table className="dense" style={{ fontSize: 15, minWidth: 640 }}>
              <thead><tr><th></th>{PLANES.map((p) => <th key={p.id}>{p.nombre}</th>)}</tr></thead>
              <tbody>{FILAS.map((f) => <tr key={f.t}><td>{f.t}</td>{f.v.map((x, i) => <td key={i}>{x}</td>)}</tr>)}</tbody>
            </table>
          </div>
          <p className="muted" style={{ fontSize: 13, marginTop: 16 }}>Estructura y precios en definición. Lo que es indicación clínica (hiperbárica, sueros, Thermage) se usa solo si tu médico lo indica después de la valoración.</p>
        </div>
      </section>
      <section className="seccion"><div className="wrap grid-2" style={{ alignItems: "start" }}><h2 className="titular">Preguntas</h2><Preguntas /></div></section>
      <BandaCTA />
    </>
  );
}
