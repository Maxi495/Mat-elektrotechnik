import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Eigene App im Repo der MAT-Seite: nur diesen Ordner als Wurzel nehmen.
  turbopack: { root: __dirname },

  images: {
    formats: ["image/avif", "image/webp"],
  },

  experimental: {
    // Bewerbung mit Unterlagen (zusammen höchstens 4 MB, daten/bewerbung.ts): Vercel nimmt höchstens 4,5 MB je Anfrage an.
    serverActions: { bodySizeLimit: "4.4mb" },
  },

  async headers() {
    return [
      // Die Filme sind groß. Der Browser darf sie einen Tag behalten, statt bei jedem Besuch neu nachzufragen.
      {
        source: "/videos/:datei*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      {
        source: "/:pfad*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
