import type { Metadata } from "next";
import { Anuncio, SitioHeader } from "@/components/sitio/Header";
import { SitioFooter } from "@/components/sitio/Footer";
import { ConciergeFlotante } from "@/components/sitio/Concierge";
import { siteUrl, sitioIndexable } from "@/lib/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "The Age Society · Longevidad con médico", template: "%s · The Age Society" },
  description: "Centro de longevidad en Medellín: consulta médica, laboratorios con lectura médica, recuperación y seguimiento en una app.",
  robots: sitioIndexable() ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: { siteName: "The Age Society", locale: "es_CO", type: "website" },
};

export default function SitioLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="sitio">
      <Anuncio />
      <SitioHeader />
      <main>{children}</main>
      <SitioFooter />
      <ConciergeFlotante />
    </div>
  );
}
