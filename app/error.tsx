"use client";

import { useEffect } from "react";
import { firma } from "@/daten/firma";

/** Unerwarteter Fehler auf einer Seite. Ohne diese Datei zeigt Next.js eine englische Meldung. */
export default function Fehler({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="abschnitt">
      <div className="rahmen mitte">
        <h1>Das hat leider nicht geklappt</h1>
        <p className="vorspann">
          Bitte versuchen Sie es noch einmal oder rufen Sie uns an:{" "}
          <a href={firma.telefon.href}>{firma.telefon.anzeige}</a>.
        </p>
        <div className="reihe-knoepfe">
          <button type="button" className="knopf knopf--haupt" onClick={() => retry()}>
            <span className="knopf__text">Noch einmal versuchen</span>
          </button>
        </div>
      </div>
    </section>
  );
}
