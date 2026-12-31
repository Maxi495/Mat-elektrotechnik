import type { Metadata } from "next";

export const metadata: Metadata = { title: "Seite nicht gefunden" };

export default function NichtGefunden() {
  return (
    <section className="abschnitt danke" aria-labelledby="fehlt-titel">
      <div className="rahmen">
        <div className="abschnitt__kopf">
          <h1 id="fehlt-titel">Diese Seite gibt es nicht</h1>
          <p className="vorspann">Alle offenen Stellen und das Bewerbungsformular findest du auf der Startseite.</p>
        </div>
        <a className="knopf knopf--zweit" href="/">
          <span className="knopf__text">Zurück zur Startseite</span>
        </a>
      </div>
    </section>
  );
}
