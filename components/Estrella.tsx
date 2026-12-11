/**
 * Estrella radial de The Age Society — APROXIMACIÓN PROVISIONAL.
 *
 * 🔴 Nomádica no ha entregado el SVG fuente del logo (docs/marca/README.md, pendiente 1).
 * Esto es un dibujo propio que evoca la estrella (convergencia de letras "A") para no
 * bloquear la UI. Se reemplaza por el SVG oficial apenas llegue; no se usa en piezas
 * externas ni impresas.
 */
export function Estrella({ size = 24, color = "currentColor", title = "The Age Society" }: { size?: number; color?: string; title?: string }) {
  const rays = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <svg width={size} height={size} viewBox="-50 -50 100 100" role="img" aria-label={title} fill="none" stroke={color} strokeWidth={7} strokeLinecap="square">
      {rays.map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        const x2 = Math.cos(rad) * 44;
        const y2 = Math.sin(rad) * 44;
        const x1 = Math.cos(rad) * 8;
        const y1 = Math.sin(rad) * 8;
        // Los rayos diagonales llevan el "chevron" de la A.
        const chevron = i % 2 === 1;
        const cx = Math.cos(rad) * 30;
        const cy = Math.sin(rad) * 30;
        const px = -Math.sin(rad) * 10;
        const py = Math.cos(rad) * 10;
        return (
          <g key={deg}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} />
            {chevron && <polyline points={`${cx + px},${cy + py} ${Math.cos(rad) * 18},${Math.sin(rad) * 18} ${cx - px},${cy - py}`} />}
          </g>
        );
      })}
    </svg>
  );
}

export function Logo({ color = "currentColor", size = 20 }: { color?: string; size?: number }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8, color, fontWeight: 500, fontSize: size, letterSpacing: "-0.02em" }}>
      <Estrella size={size * 1.1} color="var(--tas-red)" />
      The Age Society
    </span>
  );
}
