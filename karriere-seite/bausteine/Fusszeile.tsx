import { firma } from "@/daten/firma";
import { CookieKnopf } from "./CookieBanner";

/**
 * Seitenende: der Weg zur Hauptseite, darunter klein die Rechtstexte.
 * Eigene Rechtstexte seit 24.12.2026.
 */
export function Fusszeile() {
  return (
    <footer className="ende">
      <p className="ende__mehr">
        Mehr Informationen unter <a href={firma.hauptseite}>{firma.hauptseiteAnzeige}</a>
      </p>
      <nav className="ende__recht" aria-label="Rechtliches">
        <a href="/impressum">Impressum</a>
        <a href="/datenschutz">Datenschutz</a>
        <CookieKnopf />
      </nav>
    </footer>
  );
}
