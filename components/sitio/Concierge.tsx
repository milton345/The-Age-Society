import { conciergeWhatsApp } from "@/lib/env";
import { CONCIERGE_MENSAJE } from "@/lib/sitio";

/** Enlace al concierge: WhatsApp si hay número configurado; si no, las preguntas frecuentes. */
export function enlaceConcierge(): { href: string; externo: boolean } {
  const n = conciergeWhatsApp();
  return n ? { href: `https://wa.me/${n}?text=${encodeURIComponent(CONCIERGE_MENSAJE)}`, externo: true } : { href: "/preguntas", externo: false };
}

/** Botón flotante. Solo aparece con número configurado. Para orientar, nunca para datos de salud. */
export function ConciergeFlotante() {
  const c = enlaceConcierge();
  if (!c.externo) return null;
  return (
    <a className="concierge" href={c.href} target="_blank" rel="noopener noreferrer" title="Escríbenos para orientarte. No compartas datos de salud por WhatsApp.">
      <span className="punto-rojo">Concierge</span>
    </a>
  );
}
