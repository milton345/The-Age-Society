import { FOTOS, rutaFoto, srcSetFoto, type FotoId } from "@/lib/fotos";

/**
 * Foto editorial local (ver lib/fotos.ts). `fondo` la estira a todo el contenedor (hero, bandas);
 * sin `fondo` respeta su proporción. `prioridad` solo para la foto que se ve al cargar.
 */
export function Foto({ id, sizes = "100vw", fondo = false, prioridad = false, className = "" }: {
  id: FotoId; sizes?: string; fondo?: boolean; prioridad?: boolean; className?: string;
}) {
  const f = FOTOS[id];
  const menor = f.anchos[f.anchos.length - 1];
  // <img> y no next/image: los archivos ya vienen optimizados (webp, dos anchos) y no gastan
  // la cuota de optimización de imágenes de Vercel.
  return (
    <img
      src={rutaFoto(id, menor)}
      srcSet={srcSetFoto(id)}
      sizes={sizes}
      alt={f.alt}
      width={menor}
      height={Math.round(menor / f.proporcion)}
      loading={prioridad ? "eager" : "lazy"}
      fetchPriority={prioridad ? "high" : undefined}
      decoding="async"
      className={`foto${fondo ? " foto-fondo" : ""}${className ? ` ${className}` : ""}`}
      style={{ objectPosition: f.foco }}
    />
  );
}

/** Pie de foto técnico, estilo lámina de Nomádica ("FOTOGRAFÍA · …"). */
export function PieFoto({ children }: { children: React.ReactNode }) {
  return <p className="pie-foto">{children}</p>;
}
