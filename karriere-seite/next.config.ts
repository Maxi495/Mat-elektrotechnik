import type { NextConfig } from "next";
import { firma } from "./daten/firma";

/**
 * Content-Security-Policy: Der Browser lädt Skripte, Bilder und Daten nur vom eigenen Server.
 * Skripte im HTML bleiben erlaubt ('unsafe-inline'), weil Next.js sie auf fertig gebauten Seiten braucht
 * (node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md, "Without Nonces").
 * Google steht nur darin, wenn eine Mess-ID eingetragen ist. Kommt ein neuer fremder Dienst dazu, hier ergänzen.
 */
const google: string = firma.googleAnalytics;
const messung = google ? " https://*.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com" : "";
const entwicklung = process.env.NODE_ENV === "development" ? " 'unsafe-eval' https://va.vercel-scripts.com" : "";
const schutz = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${entwicklung}${messung}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${messung}`,
  "font-src 'self' data:",
  `connect-src 'self' data: blob:${messung}`,
  "media-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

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
          { key: "Content-Security-Policy", value: schutz },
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
