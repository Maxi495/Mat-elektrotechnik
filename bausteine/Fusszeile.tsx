import Link from "next/link";
import { erreichbarkeitText, firma } from "@/daten/firma";
import { leistungen } from "@/daten/leistungen";
import { teile } from "./Fliesstext";
import { Lichtschalter } from "./Lichtschalter";
import { Sterne, Zeichen } from "./Zeichen";

/**
 * Fußzeile (Design.md, 9.15; Informationsarchitektur.md, 5.4).
 *
 * Seit 04.12.2026 aufgebaut wie die Fußzeile von webgipfel (Wunsch des Auftraggebers): vier feste Spalten mit
 * kleiner Schrift, die erste und die letzte durch feine Linien abgesetzt, darunter eine schmale Leiste mit den
 * Rechtstexten und dem Lichtschalter. Farben, Schriften, Schaltzeichen und der große Firmenname bleiben von Mat.
 * Das Logo steht hier nicht, weil keine offizielle Negativ-Version vorliegt.
 */
export function Fusszeile() {
  return (
    <footer className="fuss dunkel" id="fuss">
      <div className="rahmen">
        <div className="fuss__spalten">
          <div className="fuss__marke">
            <p className="fuss__firma">{firma.name}</p>
            <p className="fuss__satz">{firma.einzugsgebietZeile}</p>
            <address className="fuss__adresse">
              <a href={firma.routenplaner} rel="noopener" target="_blank">
                {firma.adresse.strasse}
                <br />
                {firma.adresse.plz} {firma.adresse.ort}
              </a>
            </address>
          </div>

          <nav className="fuss__spalte" aria-label="Leistungen">
            <h2>Leistungen</h2>
            <ul className="fuss__liste">
              {leistungen.map((l) => (
                <li key={l.id}>
                  <Link href={l.pfad}>{l.name}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav className="fuss__spalte" aria-label="Unternehmen">
            <h2>Unternehmen</h2>
            <ul className="fuss__liste">
              <li>
                <Link href="/unternehmen">Über uns</Link>
              </li>
              <li>
                <Link href="/referenzen">Referenzen</Link>
              </li>
              <li>
                <Link href="/karriere">Karriere</Link>
              </li>
              <li>
                <Link href="/kontakt">Kontakt</Link>
              </li>
              <li>
                <Link href="/haus">3D-Haus</Link>
              </li>
              <li>
                <a href={firma.facebook} rel="noopener" target="_blank">
                  Facebook
                </a>
              </li>
            </ul>
          </nav>

          <div className="fuss__spalte fuss__spalte--kontakt">
            <h2>Kontakt</h2>
            <ul className="fuss__liste fuss__liste--kontakt">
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
            <a className="fuss__bewertung" href={firma.google.profil} rel="noopener" target="_blank">
              <Sterne
                wert={firma.google.note}
                text={`${firma.google.noteAnzeige} von 5 Sternen bei Google`}
              />
              <span>
                {firma.google.noteAnzeige} bei Google, {firma.google.anzahl} Bewertungen
              </span>
            </a>
          </div>
        </div>

        <div className="fuss__leiste">
          <nav className="fuss__recht" aria-label="Rechtliches">
            <Link href="/impressum">Impressum</Link>
            <Link href="/datenschutz">Datenschutz</Link>
          </nav>
          <Lichtschalter />
        </div>

        <div className="fuss__name-rahmen">
          <p className="fuss__name" aria-hidden="true">
            {firma.kurzname}
          </p>
        </div>
      </div>
    </footer>
  );
}
