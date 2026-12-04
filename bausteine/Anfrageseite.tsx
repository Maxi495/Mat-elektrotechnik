import type { ReactNode } from "react";
import { leistungen, type Leistung } from "@/daten/leistungen";
import { Telefonzeile } from "./Abschnitte";
import { Anfrageformular } from "./Anfrageformular";
import { Seite } from "./Geruest";

/**
 * Der Block der Anfrage: Hauptüberschrift, Formular in drei Schritten und darunter die Telefonnummer,
 * schmal und mittig. Er steht für sich auf /anfrage und seit 05.12.2026 auch am Anfang von /kontakt,
 * damit beide Seiten mit demselben Formular gleich aussehen.
 *
 * Mit `leistung` ist diese Leistung im zweiten Schritt schon gewählt und ihr Bereich offen.
 * Mit `teil` folgen weitere Abschnitte: Dann füllt der Block nicht den ganzen Bildschirm.
 */
export function Anfrageblock({
  titel,
  text,
  leistung,
  teil,
}: {
  titel: string;
  text: ReactNode;
  leistung?: Leistung;
  teil?: boolean;
}) {
  return (
    <div className={`anfrageseite${teil ? " anfrageseite--teil" : ""}`} id="anfrage">
      <div className="anfrageseite__innen">
        <header className="anfrageseite__kopf">
          <h1>{titel}</h1>
          <p className="vorspann">{text}</p>
        </header>

        <Anfrageformular
          auswahl={leistungen.map((l) => ({ id: l.id, name: l.name, zeichen: l.zeichen }))}
          vorauswahl={leistung?.id}
          schritte
        />

        <Telefonzeile />
      </div>
    </div>
  );
}

/**
 * Die Anfrage-Seite: nur das Formular, schmal und ruhig. Gewünscht am 29.11.2026.
 *
 * Der Rahmen ist derselbe wie auf jeder Seite: Kopfzeile mit Menü und Knopf, Leitung, feste Leiste am Handy, Fußzeile.
 *
 * Seit 04.12.2026 läuft das Formular hier in drei Schritten: erst Über Sie, dann das Vorhaben, dann die Details.
 */
export function Anfrageseite({ leistung }: { leistung?: Leistung }) {
  return (
    <Seite>
      <Anfrageblock
        titel="Ihre Anfrage"
        text="Wir melden uns bei Ihnen und beraten Sie. Die Beratung ist kostenlos."
        leistung={leistung}
      />
    </Seite>
  );
}
