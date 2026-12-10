"use client";

import { useEffect, useState } from "react";

import { Zeichen } from "./Zeichen";

/**
 * Kopfzeile: Logo links, "Bewerben" rechts. Über dem Film im Auftakt ist sie durchsichtig, sobald man rollt, wird
 * sie weiß (stil/seite.css). Auf Seiten ohne Auftakt ist sie immer weiß.
 */
export function Kopfzeile() {
  const [gerollt, setGerollt] = useState(false);

  useEffect(() => {
    const pruefen = () => setGerollt(window.scrollY > 24);
    pruefen();
    window.addEventListener("scroll", pruefen, { passive: true });
    return () => window.removeEventListener("scroll", pruefen);
  }, []);

  return (
    <header className="kopf" data-gerollt={gerollt ? "" : undefined}>
      <div className="kopf__innen">
        <a className="kopf__logo" href="/#oben" aria-label="Mat-Elektrotechnik Karriere, zum Seitenanfang">
          {/* Die Logos sind SVG-Dateien, die Bildoptimierung von Next.js bringt hier nichts. */}
          <img className="kopf__logo-dunkel" src="/logo-mat.svg" alt="" width={115} height={60} />
          <img className="kopf__logo-hell" src="/logo-mat-hell.svg" alt="" width={115} height={60} />
        </a>
        <a className="knopf knopf--haupt knopf--klein" href="/#bewerbung">
          <Zeichen name="stecker" className="knopf__stecker" />
          <span className="knopf__text">Bewerben</span>
        </a>
      </div>
    </header>
  );
}
