import type { Metadata } from "next";

import { firma } from "@/daten/firma";

export const metadata: Metadata = { title: "Impressum" };

/** Impressum, dieselben Angaben wie auf der Hauptseite (app/impressum). Änderungen in beiden nachziehen. */
export default function Impressum() {
  return (
    <section className="abschnitt recht">
      <div className="rahmen">
        <h1>Impressum</h1>
        <div className="rechtstext">
        <h2>Anbieter</h2>
        <address>
          {firma.name}
          <br />
          {firma.adresse.strasse}
          <br />
          {firma.adresse.plz} {firma.adresse.ort}
        </address>

        <h2>Vertreten durch</h2>
        <p>
          Geschäftsführer: {firma.geschaeftsfuehrer} ({firma.geschaeftsfuehrerTitel})
        </p>

        <h2>Kontakt</h2>
        <p>
          Telefon: <a href={firma.telefon.href}>{firma.telefon.anzeige}</a>
          <br />
          E-Mail: <a href={`mailto:${firma.email}`}>{firma.email}</a>
        </p>

        <h2>Registereintrag</h2>
        <p>
          Handelsregister: {firma.handelsregister}
          <br />
          Registergericht: {firma.registergericht}
        </p>

        <h2>Umsatzsteuer</h2>
        <p>Umsatzsteuer-Identifikationsnummer nach § 27 a Umsatzsteuergesetz: {firma.ustId}</p>

        <h2>Unternehmensgegenstand</h2>
        <p>{firma.unternehmensgegenstand}</p>

        <h2>Haftung für Inhalte</h2>
        <p>
          Wir erstellen die Inhalte dieser Seiten mit größter Sorgfalt. Für die Richtigkeit,
          Vollständigkeit und Aktualität der Inhalte können wir jedoch keine Gewähr übernehmen.
        </p>

        <h2>Haftung für Links</h2>
        <p>
          Unsere Seite enthält Links zu Seiten anderer Anbieter, auf deren Inhalte wir keinen Einfluss
          haben. Für diese Inhalte ist der jeweilige Anbieter verantwortlich. Erfahren wir von
          Rechtsverstößen, entfernen wir den betreffenden Link umgehend.
        </p>

        <h2>Urheberrecht</h2>
        <p>
          Die Inhalte und Werke auf diesen Seiten unterliegen dem deutschen Urheberrecht.
          Vervielfältigung, Bearbeitung und Verbreitung außerhalb der Grenzen des Urheberrechts
          bedürfen unserer schriftlichen Zustimmung.
        </p>
        </div>
      </div>
    </section>
  );
}
