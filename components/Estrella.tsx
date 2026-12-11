import { ESTRELLA, LOGO_APILADO, LOGO_HORIZONTAL, type Trazado } from "@/lib/marca";

/** Trazado de marca monocromo. Escala por alto; el ancho sale de la proporción original. */
function Marca({ t, height, color, title }: { t: Trazado; height: number; color: string; title: string }) {
  return (
    <svg height={height} width={(height * t.w) / t.h} viewBox={`0 0 ${t.w} ${t.h}`} role="img" aria-label={title} style={{ display: "block" }}>
      <path d={t.d} fill={color} fillRule="evenodd" />
    </svg>
  );
}

/** Estrella radial oficial (Nomádica). */
export function Estrella({ size = 24, color = "currentColor", title = "The Age Society" }: { size?: number; color?: string; title?: string }) {
  return <Marca t={ESTRELLA} height={size} color={color} title={title} />;
}

/**
 * Logo oficial. `size` es el alto de una línea de texto en px (compatible con el uso anterior):
 * el apilado mide dos líneas; el horizontal, una.
 */
export function Logo({ color = "currentColor", size = 20, variante = "apilado" }: { color?: string; size?: number; variante?: "apilado" | "horizontal" }) {
  return variante === "horizontal"
    ? <Marca t={LOGO_HORIZONTAL} height={size * 1.3} color={color} title="The Age Society" />
    : <Marca t={LOGO_APILADO} height={size * 2.3} color={color} title="The Age Society" />;
}
