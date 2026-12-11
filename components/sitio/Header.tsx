import Link from "next/link";
import { Logo } from "@/components/Estrella";
import { getSesion } from "@/lib/session";
import { homeFor } from "@/lib/roles";
import { FECHAS } from "@/lib/sitio";

export const NAV = [
  { href: "/medicina", label: "Medicina" },
  { href: "/recuperacion", label: "Recuperación" },
  { href: "/servicios", label: "Carta" },
  { href: "/membresias", label: "Membresías" },
  { href: "/la-sede", label: "La sede" },
];

/** Franja superior de anuncio: una sola noticia, un enlace. */
export function Anuncio() {
  return (
    <div className="anuncio">
      <div className="wrap"><Link href="/agenda">Telemedicina desde {FECHAS.telemedicina} · Agenda tu valoración →</Link></div>
    </div>
  );
}

/** Encabezado fijo: navegación + un solo CTA rojo, siempre visible (también en móvil). */
export async function SitioHeader() {
  const s = await getSesion();
  const cuenta = s ? { href: homeFor(s.role), label: "Mi espacio" } : { href: "/entrar", label: "Entrar" };
  return (
    <header className="sitio-header">
      <div className="wrap barra">
        <Link href="/" aria-label="The Age Society, inicio"><Logo color="var(--tas-white)" size={17} /></Link>
        <nav className="sitio-nav" aria-label="Principal">
          {NAV.map((n) => <Link key={n.href} href={n.href}>{n.label}</Link>)}
        </nav>
        <div className="row sitio-acciones" style={{ gap: 12 }}>
          <Link className="btn btn-claro btn-secundario" href={cuenta.href}>{cuenta.label}</Link>
          <Link className="btn btn-primary" href="/agenda">Agenda tu valoración</Link>
          <details className="sitio-menu-movil">
            <summary aria-label="Abrir menú" className="mono">Menú</summary>
            <nav aria-label="Principal (móvil)">
              {NAV.map((n) => <Link key={n.href} href={n.href}>{n.label}</Link>)}
              <Link href="/preguntas">Preguntas</Link>
              <Link href={cuenta.href}>{cuenta.label}</Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
