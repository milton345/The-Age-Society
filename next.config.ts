import type { NextConfig } from "next";

/**
 * Cabeceras de seguridad básicas. La app maneja PHI: nada se embebe en iframes ajenos
 * (salvo la sala de video, que se decide en la etapa 5) y no se filtra el referer.
 */
const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
