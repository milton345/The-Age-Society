import type { Metadata } from "next";
import { BandaCTA, Cabecera, Preguntas } from "@/components/sitio/Bloques";

export const metadata: Metadata = { title: "Preguntas" };

export default function PaginaPreguntas() {
  return (
    <>
      <Cabecera etiqueta="Preguntas" titulo="Preguntas frecuentes." texto="Si no encuentras tu respuesta, agenda tu valoración y hablamos." />
      <section style={{ paddingBottom: 96 }}><div className="wrap" style={{ maxWidth: 880 }}><Preguntas /></div></section>
      <BandaCTA />
    </>
  );
}
