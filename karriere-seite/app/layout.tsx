import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import "./grund.css";

const bricolage = localFont({
  src: "../schriften/bricolage-grotesque-latin-wdth.woff2",
  variable: "--datei-bricolage",
  weight: "200 800",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "75% 100%" }],
});

const figtree = localFont({
  src: "../schriften/figtree-latin-wght.woff2",
  variable: "--datei-figtree",
  weight: "300 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Karriere | Mat-Elektrotechnik",
  description: "Arbeiten bei Mat-Elektrotechnik in Germering.",
  // Erst zum Start auf der eigenen Domain freigeben.
  robots: { index: false, follow: true },
  formatDetection: { telephone: false, address: false, email: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#FFFFFF" };

export default function Grundgeruest({ children }: { children: ReactNode }) {
  return (
    <html lang="de" className={`${bricolage.variable} ${figtree.variable}`}>
      <body>{children}</body>
    </html>
  );
}
