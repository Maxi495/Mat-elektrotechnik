import type { NextConfig } from "next";
import { weiterleitungen } from "./daten/weiterleitungen";

/**
 * Content-Security-Policy. Die Seite lädt nichts von fremden Servern, deshalb ist überall nur die eigene
 * Adresse erlaubt. Skripte und Stile im Dokument bleiben zugelassen, weil alle Seiten statisch erzeugt werden
 * und Next.js seine Daten als Skript ins Dokument schreibt (eine Kennung je Anfrage gäbe es nur ohne Vorab-Bau).
 * "blob:" bei Bildern und Hintergrund-Rechnern: Fotovorschau im Formular, Karte und 3D-Haus.
 */
const entwicklung = process.env.NODE_ENV === "development";
const inhaltsRichtlinie = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${entwicklung ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  ...(process.env.VERCEL ? ["upgrade-insecure-requests"] : []),
].join("; ");

const nextConfig: NextConfig = {
  // Alle Seiten werden beim Bau statisch erzeugt (siehe ensureStatic in app/layout.tsx).
  cacheComponents: true,
  partialPrefetching: true,

  // Schrägstriche am Ende leiten wir selbst um, damit alte Adressen in einem Schritt mit 301 ankommen.
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,

  images: {
    formats: ["image/avif", "image/webp"],
  },

  experimental: {
    // Anfrageformular mit Foto: Vercel nimmt höchstens 4,5 MB je Anfrage an.
    serverActions: { bodySizeLimit: "4mb" },
  },

  async redirects() {
    return [
      ...weiterleitungen,
      // Ältere Programme und manche Vorschaudienste fragen fest nach /favicon.ico.
      { source: "/favicon.ico", destination: "/icon.svg", statusCode: 301 },
    ];
  },

  async headers() {
    return [
      // Kartendaten tragen eine Prüfsumme im Namen, die Hilfsdateien eine Versionsangabe in der Adresse.
      {
        source: "/:ordner(karte|kartenhelfer)/:datei*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/:pfad*",
        headers: [
          { key: "Content-Security-Policy", value: inhaltsRichtlinie },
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
