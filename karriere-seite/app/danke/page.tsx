import type { Metadata } from "next";

export const metadata: Metadata = { title: "Bewerbung angekommen" };

/** Bestätigung nach dem Absenden ohne Skript. Mit Skript erscheint die Bestätigung im Formular selbst. */
export default function Danke() {
  return (
    <section className="abschnitt danke" aria-labelledby="danke-titel">
      <div className="rahmen">
        <div className="abschnitt__kopf">
          <h1 id="danke-titel">Ihre Bewerbung ist angekommen</h1>
          <p className="vorspann">Wir melden uns bei Ihnen.</p>
        </div>
        <a className="knopf knopf--zweit" href="/">
          <span className="knopf__text">Zurück zur Startseite</span>
        </a>
      </div>
    </section>
  );
}
