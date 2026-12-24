import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import "@/stil/werte.css";
import "@/stil/grund.css";
import "@/stil/bausteine.css";
import "@/stil/formular.css";
import "@/stil/seite.css";
import "@/stil/cookies.css";

import { CookieBanner } from "@/bausteine/CookieBanner";
import { Fusszeile } from "@/bausteine/Fusszeile";
import { Kopfzeile } from "@/bausteine/Kopfzeile";

/* Dieselben zwei Schriften wie auf der Hauptseite, vom eigenen Server. Keine Verbindung zu Google. */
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
  title: {
    default: "Jobs für Elektriker in Germering | Mat-Elektrotechnik",
    template: "%s | Mat-Elektrotechnik Karriere",
  },
  description:
    "Elektroinstallateur, Projektleiter, Ausbildung oder Büro: offene Stellen bei Mat-Elektrotechnik in Germering.",
  // Für Suchmaschinen gesperrt, bis die Seite fertig ist und auf der eigenen Domain läuft.
  robots: { index: false, follow: true },
  formatDetection: { telephone: false, address: false, email: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#FFFFFF" };

export default function Grundgeruest({ children }: { children: ReactNode }) {
  return (
    <html lang="de" className={`${bricolage.variable} ${figtree.variable}`}>
      <body>
        <a className="sprunglink" href="#inhalt">
          Zum Inhalt springen
        </a>
        <Kopfzeile />
        <main id="inhalt">{children}</main>
        <Fusszeile />
        <CookieBanner du />
      </body>
    </html>
  );
}
