import { firma } from "@/daten/firma";

/**
 * Seitenende: der Weg zur Hauptseite, darunter klein die Rechtstexte.
 * Impressum und Datenschutz führen zur Hauptseite, bis die Karriere-Seite eigene Rechtstexte hat.
 */
export function Fusszeile() {
  return (
    <footer className="ende">
      <p className="ende__mehr">
        Mehr Informationen unter <a href={firma.hauptseite}>{firma.hauptseiteAnzeige}</a>
      </p>
      <nav className="ende__recht" aria-label="Rechtliches">
        <a href={`${firma.hauptseite}/impressum`}>Impressum</a>
        <a href={`${firma.hauptseite}/datenschutz`}>Datenschutz</a>
      </nav>
    </footer>
  );
}
