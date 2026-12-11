import type { Metadata } from "next";
import { BandaCTA, Cabecera, Carta } from "@/components/sitio/Bloques";
import { CATEGORIAS } from "@/lib/sitio";

export const metadata: Metadata = { title: "Carta" };

export default function Servicios() {
  return (
    <>
      <Cabecera etiqueta="Carta" titulo="Todo lo que hacemos." texto="Dónde se hace, cómo se reserva y qué requiere indicación médica. Precios y duraciones en definición." />
      <nav className="carta-indice" aria-label="Categorías de la carta">
        <div className="wrap">{CATEGORIAS.map((c) => <a key={c.id} href={`#${c.id}`}>{c.nombre}</a>)}</div>
      </nav>
      <Carta />
      <BandaCTA titulo="Lo clínico empieza por la valoración." />
    </>
  );
}
