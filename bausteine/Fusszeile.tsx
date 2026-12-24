import Link from "next/link";
import { erreichbarkeitText, firma } from "@/daten/firma";
import { CookieKnopf } from "./CookieBanner";
import { teile } from "./Fliesstext";
import { Lichtschalter } from "./Lichtschalter";
import { Zeichen } from "./Zeichen";

/**
 * Fußzeile (Design.md, 9.15; Informationsarchitektur.md, 5.4).
 *
 * Seit 10.12.2026 im roten Stil der alten Seite und mit weniger Text (Verbesserungsliste vom 07.12.2026):
 * Firma und Adresse, Telefon, E-Mail und Erreichbarkeit, darunter eine Leiste mit Kontaktformular,
 * Rechtstexten, Facebook, Instagram und dem Lichtschalter. Die Leistungen stehen im Menü, nicht mehr hier.
 */
export function Fusszeile() {
  return (
    <footer className="fuss" id="fuss">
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

          <ul className="fuss__liste fuss__liste--kontakt" aria-label="Kontakt">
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
              <span>
                <Zeichen name="uhr" />
                <span>{teile(erreichbarkeitText)}</span>
              </span>
            </li>
          </ul>
        </div>

        <div className="fuss__leiste">
          <nav className="fuss__recht" aria-label="Weitere Seiten">
            <Link href="/kontakt">Kontaktformular</Link>
            <Link href="/impressum">Impressum</Link>
            <Link href="/datenschutz">Datenschutz</Link>
            <CookieKnopf />
            <a href={firma.facebook} rel="noopener" target="_blank">
              Facebook
            </a>
            <a href={firma.instagram} rel="noopener" target="_blank">
              Instagram
            </a>
          </nav>
          <Lichtschalter />
        </div>
      </div>
    </footer>
  );
}
