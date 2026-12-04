import { leistungen, type Leistung } from "@/daten/leistungen";
import { Telefonzeile } from "./Abschnitte";
import { Anfrageformular } from "./Anfrageformular";
import { Seite } from "./Geruest";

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
            auswahl={leistungen.map((l) => ({ id: l.id, name: l.name, zeichen: l.zeichen }))}
            vorauswahl={leistung?.id}
          />

          <Telefonzeile />
        </div>
      </div>
    </Seite>
  );
}
