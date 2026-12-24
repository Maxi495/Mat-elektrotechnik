"use client";

import { useEffect, useSyncExternalStore } from "react";

import { beobachteWahl, liesWahl, oeffneCookieEinstellungen, setzeWahl, starteMessung } from "@/lib/messung";

/**
 * Schlichter Cookie-Banner (24.12.2026): ein Satz und zwei gleich große Knöpfe. Ohne Zustimmung lädt keine Messung.
 * Er sperrt die Seite nicht. Die Wahl lässt sich über "Cookie-Einstellungen" ändern.
 */
export function CookieBanner({ du = false }: { du?: boolean }) {
  // Auf dem Server und ohne Skript gibt es keinen Banner und auch keine Messung.
  const wahl = useSyncExternalStore(beobachteWahl, liesWahl, () => null);

  useEffect(() => {
    if (wahl === "ja") starteMessung();
  }, [wahl]);

  if (wahl !== "offen") return null;
  return (
    <section className="cookies" aria-label="Cookie-Einstellungen">
      <p>
        Wir möchten mit Google Analytics und Vercel Analytics messen, wie unsere Webseite genutzt wird.{" "}
        {du ? "Bist du" : "Sind Sie"} damit einverstanden? {du ? "Du kannst" : "Sie können"} das jederzeit ändern.
      </p>
      <p className="cookies__verweise">
        {/* Einfache Links: Beide Seiten nutzen denselben Baustein. */}
        <a href="/datenschutz">Datenschutz</a>
        <a href="/impressum">Impressum</a>
      </p>
      <div className="cookies__knoepfe">
        <button type="button" onClick={() => setzeWahl("nein")}>
          Ablehnen
        </button>
        <button type="button" onClick={() => setzeWahl("ja")}>
          Zustimmen
        </button>
      </div>
    </section>
  );
}

/** Öffnet den Banner wieder, in der Fußzeile und in der Datenschutzerklärung. */
export function CookieKnopf({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={oeffneCookieEinstellungen}>
      Cookie-Einstellungen
    </button>
  );
}
