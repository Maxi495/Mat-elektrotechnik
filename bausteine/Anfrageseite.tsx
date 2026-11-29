import { firma } from "@/daten/firma";
import { leistungen, type Leistung } from "@/daten/leistungen";
import { Anfrageformular } from "./Anfrageformular";
import { Seite } from "./Geruest";
import { Zeichen } from "./Zeichen";

/**
 * Die Anfrage-Seite: nur das Formular, schmal und ruhig. Gewünscht am 29.11.2026.
 *
 * Der Rahmen tritt nur wenig zurück: Der Knopf "Anfrage stellen", die Leitung und die feste Leiste am Handy
 * entfallen (seiten.css, Abschnitt "Anfrage-Seite"). Menü und Fußzeile bleiben wie auf jeder Seite.
 *
 * Ohne `leistung` beginnt die Seite mit der einen Frage "Worum geht es?". Mit `leistung` ist sie beantwortet.
 */
export function Anfrageseite({ leistung }: { leistung?: Leistung }) {
  return (
    <Seite>
      <div className="anfrageseite">
        <div className="anfrageseite__innen">
          <header className="anfrageseite__kopf">
            <h1>Ihre Anfrage</h1>
            <p className="vorspann">Wir melden uns bei Ihnen und beraten Sie. Die Beratung ist kostenlos.</p>
          </header>

          <Anfrageformular
            auswahl={leistungen.map((l) => ({ id: l.id, name: l.name }))}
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
