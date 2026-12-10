import { firma } from "@/daten/firma";

import { Zeichen } from "./Zeichen";

/**
 * Fußzeile im roten Stil der Hauptseite: Firma und Adresse, Telefon und E-Mail, darunter die Leiste
 * mit Rechtstexten und dem Weg zur Hauptseite.
 * Impressum und Datenschutz führen vorerst zur Hauptseite, bis die Karriere-Seite eigene Rechtstexte hat.
 */
export function Fusszeile() {
  return (
    <footer className="fuss auf-rot">
      <div className="rahmen">
        <div className="fuss__spalten">
          <div className="fuss__marke">
            <p className="fuss__firma">{firma.name}</p>
            <address className="fuss__adresse">
              <a href={firma.routenplaner} rel="noopener" target="_blank">
                {firma.adresse.strasse}
                <br />
                {firma.adresse.plz} {firma.adresse.ort}
              </a>
            </address>
          </div>

          <ul className="fuss__liste" aria-label="Kontakt">
            <li>
              <a href={firma.telefon.href}>
                <Zeichen name="telefon" />
                {firma.telefon.anzeige}
              </a>
            </li>
            <li>
              <a href={`mailto:${firma.email}`}>
                <Zeichen name="brief" />
                {firma.email}
              </a>
            </li>
            <li>
              <a href={firma.hauptseite}>
                <Zeichen name="extern" />
                Mehr über uns auf {firma.hauptseiteAnzeige}
              </a>
            </li>
          </ul>
        </div>

        <div className="fuss__leiste">
          <nav className="fuss__recht" aria-label="Rechtliches">
            <a href={`${firma.hauptseite}/impressum`}>Impressum</a>
            <a href={`${firma.hauptseite}/datenschutz`}>Datenschutz</a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
