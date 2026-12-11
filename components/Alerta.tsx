/**
 * Alerta accesible. 🔴 El rojo es de MARCA, así que una alerta urgente NUNCA depende solo
 * del color: siempre lleva icono + palabra de nivel + posición (arriba, borde grueso).
 * Funciona igual en escala de grises y para personas con daltonismo.
 */
export type NivelAlerta = "urgente" | "prioritario" | "info";

const TEXTO_NIVEL: Record<NivelAlerta, string> = {
  urgente: "URGENTE",
  prioritario: "PRIORITARIO",
  info: "INFORMACIÓN",
};

function Icono({ nivel }: { nivel: NivelAlerta }) {
  if (nivel === "urgente") {
    // Triángulo con signo de exclamación.
    return (
      <svg className="icono" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2 L23 21 H1 Z" fill="currentColor" />
        <rect x="11" y="8" width="2" height="7" fill="var(--tas-white)" />
        <rect x="11" y="17" width="2" height="2" fill="var(--tas-white)" />
      </svg>
    );
  }
  if (nivel === "prioritario") {
    // Reloj: tiene SLA.
    return (
      <svg className="icono" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 6 V12 L16 14" />
      </svg>
    );
  }
  return (
    <svg className="icono" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 11 V17 M12 7 V8" />
    </svg>
  );
}

export function Alerta({ nivel, titulo, children }: { nivel: NivelAlerta; titulo: string; children?: React.ReactNode }) {
  return (
    <div className={`alerta alerta-${nivel}`} role={nivel === "urgente" ? "alert" : "status"}>
      <Icono nivel={nivel} />
      <div>
        <span className="mono">{TEXTO_NIVEL[nivel]}</span>
        <strong>{titulo}</strong>
        {children}
      </div>
    </div>
  );
}
