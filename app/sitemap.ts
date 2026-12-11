import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return ["", "/membresias", "/medicina", "/recuperacion", "/la-sede", "/preguntas"].map((p) => ({ url: `${base}${p}`, changeFrequency: "monthly" }));
}
