import type { MetadataRoute } from "next";
import { siteUrl, sitioIndexable } from "@/lib/env";

/** Staging y desarrollo: nada se indexa. Producción: solo el sitio público, nunca las apps. */
export default function robots(): MetadataRoute.Robots {
  if (!sitioIndexable()) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/m", "/md", "/entrar", "/api", "/sala-prueba", "/auth"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
