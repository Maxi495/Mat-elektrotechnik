import { firma } from "@/daten/firma";
import { leistungen, type Leistung } from "@/daten/leistungen";
import { Anfrageformular } from "./Anfrageformular";
import { Seite } from "./Geruest";
import { Zeichen } from "./Zeichen";

/**
 * Die Anfrage-Seite: nur das Formular, schmal und ruhig. Gewünscht am 29.11.2026.
 *
 * Der Rahmen ist derselbe wie auf jeder Seite: Kopfzeile mit Menü und Knopf, Leitung, feste Leiste am Handy, Fußzeile.
 *
 * Das Formular beginnt mit der Frage "Was haben Sie vor?". Mit `leistung` ist diese Leistung dort schon gewählt.
 */
export function Anfrageseite({ leistung }: { leistung?: Leistung }) {
  return (
    <Seite>
      <div className="anfrageseite" id="anfrage">
        <div className="anfrageseite__innen">
          <header className="anfrageseite__kopf">
            <h1>Ihre Anfrage</h1>
            <p className="vorspann">Wir melden uns bei Ihnen und beraten Sie. Die Beratung ist kostenlos.</p>
          </header>

          <Anfrageformular
            auswahl={leistungen.map((l) => ({
              id: l.id,
              name: l.name,
              hinweis: l.anfrageHinweis,
              zeichen: l.zeichen,
              zeile: l.zeile,
            }))}
            vorauswahl={leistung?.id}
          />

          <p className="anfrageseite__telefon">
            <span>Lieber gleich sprechen?</span>
            <a href={firma.telefon.href}>
              <Zeichen name="telefon" />
              {firma.telefon.anzeige}
            </a>
          </p>
        </div>
      </div>
    </Seite>
  );
}
