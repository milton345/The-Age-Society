import Link from "next/link";
import { Estrella, Logo } from "@/components/Estrella";
import { NAV } from "./Header";
import { FECHAS } from "@/lib/sitio";

const EMPIEZA = [
  { href: "/agenda", label: "Agenda" },
  { href: "/membresias", label: "Membresías" },
  { href: "/preguntas", label: "Preguntas" },
  { href: "/entrar", label: "Entrar" },
];

export function SitioFooter() {
  return (
    <footer className="sitio-footer">
      <div className="wrap">
        <div className="grid-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", alignItems: "start" }}>
          <div className="stack" style={{ gap: 12 }}>
            <Estrella size={36} color="var(--tas-red)" />
            <p style={{ color: "var(--tas-white)", margin: 0 }}>The Age Society</p>
            <p style={{ margin: 0 }}>Medellín, Colombia</p>
          </div>
          <div>
            <p className="etiqueta">Explorar</p>
            <ul className="lista-pie">{NAV.map((n) => <li key={n.href}><Link href={n.href}>{n.label}</Link></li>)}</ul>
          </div>
          <div>
            <p className="etiqueta">Empieza</p>
            <ul className="lista-pie">{EMPIEZA.map((n) => <li key={n.href}><Link href={n.href}>{n.label}</Link></li>)}</ul>
          </div>
          <div>
            <p className="etiqueta">Fechas</p>
            <p>Telemedicina desde {FECHAS.telemedicina}.</p>
            <p>Sede en Medellín: apertura {FECHAS.sede}.</p>
          </div>
          <div>
            <p className="etiqueta">Importante</p>
            <p>No atendemos urgencias. Ante una urgencia, llama al 123.</p>
            <p>Tus datos de salud nunca viajan por WhatsApp ni por correo.</p>
          </div>
        </div>
        <div className="logo-grande" aria-hidden="true"><Logo variante="horizontal" color="currentColor" size={80} /></div>
        <p className="marquesina" style={{ marginTop: 32 }}><span>© {new Date().getFullYear()} The Age Society</span><span>theagesociety.com</span><span>Operado por SALUTEC S.A.S.</span><span>Textos en revisión jurídica</span><span>Fotografías de referencia: Unsplash</span></p>
      </div>
    </footer>
  );
}
