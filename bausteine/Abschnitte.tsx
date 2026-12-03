import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { adresszeile, erreichbarkeitText, firma, offen } from "@/daten/firma";
import { ablaufDauerHinweis, leistungen, leistungNachId, type Leistung } from "@/daten/leistungen";
import { orte } from "@/daten/orte";
import kartenStandbild from "@/bilder/karte-einzugsgebiet.webp";
import type { Bewertung } from "@/daten/bewertungen";
import { teamgroesse } from "@/daten/team";
import { zielgruppen } from "@/daten/zielgruppen";
import { Anfrageformular } from "./Anfrageformular";
import { Fliesstext, Offen, teile } from "./Fliesstext";
import { googleKartenSchluessel, umkreisMeter } from "@/lib/googlekarte";
import { Gebietskarte } from "./Gebietskarte";
import { nr } from "./Geruest";
import { GoogleKarte } from "./GoogleKarte";
import { Bewertungskarte } from "./Karten";
import { Kippschalter, Sterne, Zeichen, type ZeichenArt } from "./Zeichen";

/* ------------------------------------------------------------------ Vertrauensleiste */

/**
 * Vertrauensleiste (Design.md, 9.4): fünf Angaben, je Schaltzeichen, Zahl oder Wort groß, Erklärung klein.
 * Zahlen zählen mit Skript einmal hoch. Im Quelltext steht immer der Endwert.
 */
export function Vertrauensleiste() {
  const angaben: { zeichen: ZeichenArt; wert: ReactNode; text: string }[] = [
    { zeichen: "siegel", wert: "Meisterbetrieb", text: "Geführt von einem Elektromeister" },
    {
      zeichen: "uhr",
      wert: (
        <>
          seit <span data-zaehler={firma.gegruendet}>{firma.gegruendet}</span>
        </>
      ),
      text: `Gegründet in Germering, GmbH seit ${firma.gmbhSeit}`,
    },
    { zeichen: "pokal", wert: firma.auszeichnungen[0].kurz, text: "Markenpreis der Elektrobranche" },
    {
      zeichen: "stern",
      wert: (
        <>
          {firma.google.noteAnzeige} von 5
        </>
      ),
      text: `bei Google aus ${firma.google.anzahl} Bewertungen`,
    },
    {
      zeichen: "team",
      wert: (
        <>
          <span data-zaehler={teamgroesse}>{teamgroesse}</span> im Team
        </>
      ),
      text: "Meister, Monteure und Auszubildende",
    },
  ];
  return (
    <ul className="vertrauen" data-reihe aria-label="Auf einen Blick">
      {angaben.map((a, i) => (
        <li key={a.text} style={nr(i)}>
          <Zeichen name={a.zeichen} zeichnet />
          <span className="vertrauen__wert">{a.wert}</span>
          <span className="vertrauen__text">{a.text}</span>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ Sicherungsreihe */

/**
 * Die Sicherungsreihe (Design.md, 8.3 und 9.5): neun Leistungen wie neun Sicherungsautomaten im Verteiler.
 * Laptop und größer: neun senkrechte Streifen. Maus oder Tastaturfokus kippt den Schalter, der Streifen
 * wird breit, dahinter geht das Foto an. Handy und Tablet: neun Zeilen, Antippen klappt auf.
 *
 * Alle Namen, Texte und Links stehen als echter Text im Quelltext, auch im geschlossenen Zustand.
 */
export function Sicherungsreihe() {
  return (
    <div className="reihe-huelle" data-erscheint data-sicherungsreihe data-zeiger="schalter">
      <div className="sammelschiene" aria-hidden="true">
        <span className="sammelschiene__strom" />
      </div>
      <ul className="sicherungsreihe">
        {leistungen.map((l, i) => (
          <li
            key={l.id}
            className="sicherung"
            data-offen={i === 0 ? "true" : "false"}
            style={{ "--i": i, "--bildlage": l.reihenBildLage } as CSSProperties}
          >
            <span className="sicherung__ader" aria-hidden="true" />
            <div className="sicherung__flaeche">
              <div className="sicherung__bild">
                <Image src={l.reihenBild} alt={l.reihenBildAlt} sizes="(min-width: 1024px) 540px, 100vw" />
              </div>
            </div>
            <Zeichen name={l.zeichen} className="sicherung__zeichen" />
            <h3 className="sicherung__name">{l.name}</h3>
            <button
              type="button"
              className="sicherung__schalter"
              aria-expanded={i === 0}
              aria-controls={`sicherung-${l.id}`}
            >
              <Kippschalter />
              <span className="nur-vorlesen">{l.name} aufklappen</span>
            </button>
            <div className="sicherung__inhalt" id={`sicherung-${l.id}`}>
              <div className="sicherung__inhalt-innen">
                <p>{l.kurztext}</p>
                <Link className="textlink" href={l.pfad}>
                  Mehr zu {l.name}
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ Für wen wir arbeiten */

export function Zielgruppen() {
  return (
    <div className="zielgruppen" data-reihe>
      {zielgruppen.map((z, i) => (
        <article className="zielgruppe" key={z.id} style={nr(i)} data-neigt>
          <div className="bildrahmen licht" data-licht>
            <Image src={z.bild} alt={z.bildAlt} sizes="(min-width: 900px) 33vw, 100vw" />
          </div>
          <div className="zielgruppe__inhalt">
            <h3>{z.titel}</h3>
            <p>{z.satz}</p>
            <ul className="zielgruppe__aufgaben">
              {z.aufgaben.map((a, k) => (
                <li key={a.text} style={nr(k)}>
                  <Link href={leistungNachId(a.leistung).pfad}>
                    <Zeichen name="haken" />
                    <span>{a.text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </article>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ Bewertungen */

const standDatum = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long", year: "numeric" });

/** Gesamtnote bei Google als große Zahl mit Link zum Profil. */
export function Gesamtnote() {
  return (
    <div className="gesamtnote">
      <p className="gesamtnote__zahl" aria-hidden="true">
        {firma.google.noteAnzeige}
      </p>
      <div className="gesamtnote__rest">
        <Sterne wert={firma.google.note} text={`${firma.google.noteAnzeige} von 5 Sternen bei Google`} />
        <p>
          <strong>{firma.google.anzahl} Bewertungen bei Google</strong>
          <span className="klein"> (Stand {standDatum.format(new Date(firma.google.stand))})</span>
        </p>
        <p>
          <a className="textlink" href={firma.google.profil} rel="noopener" target="_blank">
            Bewertungen bei Google ansehen
          </a>
        </p>
      </div>
    </div>
  );
}

/**
 * Bewertungen (Design.md, 8.8 und 9.9): Bewertungen aus dem Google-Profil, Karten im Aufbau einer Google-Rezension.
 * Als Laufband zieht die Reihe langsam nach links und läuft endlos im Kreis, auch beim Blättern von Hand.
 * Sie hält bei Maus, Tastaturfokus, Berührung, aufgeklappter Bewertung und über den Halt-Knopf an.
 * Ohne Skript ist sie eine Reihe zum Blättern. Bei reduzierter Bewegung läuft sie nicht von selbst.
 */
export function Bewertungsreihe({ liste, laufband = true }: { liste: Bewertung[]; laufband?: boolean }) {
  const hinweis = (
    <p className="klein">
      Bewertungen mit fünf Sternen aus unserem Google-Profil, im Wortlaut (Stand{" "}
      {standDatum.format(new Date(firma.google.stand))}).
    </p>
  );

  if (!laufband) {
    return (
      <>
        <div className="kartenraster kartenraster--fuellt" data-reihe>
          {liste.map((b) => (
            <Bewertungskarte bewertung={b} key={b.id} />
          ))}
        </div>
        <div style={{ marginTop: "var(--a-5)" }}>{hinweis}</div>
      </>
    );
  }

  return (
    <div className="laufband" data-laufband>
      <div
        className="laufband__bahn"
        tabIndex={0}
        role="group"
        aria-label="Bewertungen bei Google, seitlich blätterbar"
      >
        {liste.map((b) => (
          <Bewertungskarte bewertung={b} key={b.id} />
        ))}
      </div>
      <div className="rahmen laufband__fuss">
        {hinweis}
        <div className="laufband__pfeile">
          {/* Erscheint nur, wenn das Band von selbst läuft (lib/bedienung.ts). */}
          <button
            type="button"
            className="rundknopf rundknopf--halt"
            data-laufband-halt
            aria-label="Laufband anhalten"
            hidden
          >
            <Zeichen name="pause" />
            <Zeichen name="weiter" />
          </button>
          <button
            type="button"
            className="rundknopf rundknopf--zurueck"
            data-laufband-zurueck
            aria-label="Vorherige Bewertung"
          >
            <Zeichen name="pfeil" />
          </button>
          <button type="button" className="rundknopf" data-laufband-vor aria-label="Nächste Bewertung">
            <Zeichen name="pfeil" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Ablauf */

/**
 * Ablauf (Design.md, 9.10 und 8.8): große Ziffern, verbunden durch die Leitung.
 * Jeder Knoten zündet, wenn die Leitung ihn erreicht. Hier ist die Nummerierung echte Reihenfolge.
 */
export function Ablauf({
  schritte,
  dauerHinweis = true,
}: {
  schritte: { titel: string; text: string; dauer?: string }[];
  dauerHinweis?: boolean;
}) {
  return (
    <>
      <div className="ablauf" data-ablauf style={{ "--schritte": schritte.length } as CSSProperties}>
        <div className="ablauf__bahn" aria-hidden="true">
          <span className="ablauf__strom" />
        </div>
        <ol className="ablauf__liste">
          {schritte.map((s, i) => (
            <li className="ablauf__schritt" key={s.titel}>
              <span className="ablauf__knoten knoten" aria-hidden="true" />
              <span className="ablauf__ziffer" aria-hidden="true">
                {i + 1}
              </span>
              <h3>
                <span className="nur-vorlesen">Schritt {i + 1}: </span>
                {s.titel}
              </h3>
              <p>{s.text}</p>
              {s.dauer ? <p className="klein">{s.dauer}</p> : null}
            </li>
          ))}
        </ol>
      </div>
      {/* Der Hinweis steht außerhalb, damit die Verbindung der Schritte am letzten Schritt endet. */}
      {dauerHinweis && schritte.every((s) => !s.dauer) ? (
        <p className="klein ablauf__hinweis">
          <Offen>{ablaufDauerHinweis}</Offen>
        </p>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------------ Häufige Fragen */

/** Häufige Fragen (Design.md, 9.11): aufklappbare Elemente, ohne Skript lesbar. */
export function Fragen({ fragen }: { fragen: { frage: string; antwort: string }[] }) {
  return (
    <div className="fragen">
      {fragen.map((f) => (
        <details className="frage" key={f.frage}>
          <summary>
            <h3 className="frage__titel">{f.frage}</h3>
            <span className="frage__plus" aria-hidden="true" />
          </summary>
          <div className="frage__antwort">
            <Fliesstext text={f.antwort} />
          </div>
        </details>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ Einzugsgebiet */

/**
 * Einzugsgebiet (Design.md, 8.8): Karte mit dem Betrieb als gefülltem Knoten und den Orten als hohlen Knoten.
 * Die Leitung läuft vom Betrieb zum gewählten Ort oder zur eingegebenen Straße, daneben steht die Fahrzeit.
 * Karte, Suche und Rechnung: bausteine/Gebietskarte.tsx. Die Ortslisten stehen als Text im Quelltext.
 */
export function Gebiet() {
  const kartenorte = orte.map(({ name, bereich, lon, lat }) => ({ name, bereich, lon, lat }));
  const betrieb = { name: firma.kurzname, strasse: firma.adresse.strasse, ...firma.adresse.lage };
  const standbild = {
    bild: kartenStandbild,
    alt: `Karte des Einzugsgebiets: der Betrieb in Germering, darum ${orte
      .filter((o) => o.bereich !== "kern")
      .map((o) => o.name)
      .join(", ")}`,
  };

  // Mit Schlüssel: Karte von Google Maps mit Verkehr (bausteine/GoogleKarte.tsx). Ohne Schlüssel: die eigene Karte.
  if (googleKartenSchluessel) {
    return (
      <GoogleKarte
        orte={kartenorte}
        firma={betrieb}
        telefon={{ anzeige: firma.telefon.anzeige, href: firma.telefon.href }}
        standbild={standbild}
        radiusMeter={umkreisMeter(firma.adresse.lage, orte)}
        hoechstensMinuten={firma.einsatzgebiet.hoechstensMinuten}
      >
        <p className="klein">Auf Anfrage arbeiten wir im ganzen Münchner Stadtgebiet.</p>
        <p className="klein">
          <Offen>
            {firma.einsatzgebiet.bestaetigt
              ? "Einzugsgebiet von Mat bestätigen lassen"
              : `Einzugsgebiet von Mat bestätigen lassen, dazu die Grenze von ${firma.einsatzgebiet.hoechstensMinuten} Minuten Fahrzeit für den normalen Arbeitsbereich`}
          </Offen>
        </p>
      </GoogleKarte>
    );
  }

  return (
    <Gebietskarte orte={kartenorte} firma={betrieb} standbild={standbild}>
      <p className="klein">Auf Anfrage arbeiten wir im ganzen Münchner Stadtgebiet.</p>
      <p className="klein">
        <Offen>Einzugsgebiet von Mat bestätigen lassen</Offen>
      </p>
    </Gebietskarte>
  );
}

/* ------------------------------------------------------------------ Kontakt */

/** Direkter Kontakt neben Bewerbung und Kontakt-Abschnitt: Telefon, Erreichbarkeit, E-Mail, Adresse. */
export function Direktkontakt() {
  return (
    <div className="stapel">
      <h3>Lieber gleich sprechen?</h3>
      <p>
        <a className="telefon-gross" href={firma.telefon.href}>
          <Zeichen name="telefon" />
          {firma.telefon.anzeige}
        </a>
      </p>
      <ul className="kontaktliste">
        <li>
          <span>
            <Zeichen name="uhr" />
            <span>{teile(erreichbarkeitText)}</span>
          </span>
        </li>
        <li>
          <a href={`mailto:${firma.email}`}>
            <Zeichen name="brief" />
            {firma.email}
          </a>
        </li>
        <li>
          <a href={firma.routenplaner} rel="noopener" target="_blank">
            <Zeichen name="ort" />
            {adresszeile}
          </a>
        </li>
      </ul>
    </div>
  );
}

/**
 * Anfrage-Abschnitt am Seitenende: links das Anfrageformular (oben das Vorhaben als Marken), rechts Telefon,
 * E-Mail, Adresse und Erreichbarkeit. Dasselbe Formular steht für sich auf /anfrage.
 * Mit `ende` endet die Leitung im Knoten dieses Abschnitts (leitung.css).
 */
export function Anfrage({
  titel,
  text,
  vorauswahl,
  ende,
}: {
  titel: string;
  text?: ReactNode;
  vorauswahl?: Leistung["id"];
  ende?: boolean;
}) {
  return (
    <section className={`abschnitt${ende ? " abschnitt--ende" : ""}`} id="anfrage">
      <span className="abschnitt__knoten knoten" data-knoten aria-hidden="true" />
      <div className="rahmen anfrage__raster">
        <div>
          <header className="abschnitt__kopf" data-erscheint-kopf>
            <h2 data-zeilen>{titel}</h2>
            {text ? <p className="vorspann">{text}</p> : null}
          </header>
          <Anfrageformular
            auswahl={leistungen.map((l) => ({
              id: l.id,
              name: l.name,
              hinweis: l.anfrageHinweis,
              zeichen: l.zeichen,
              zeile: l.zeile,
            }))}
            vorauswahl={vorauswahl}
          />
        </div>
        <aside className="anfrage__seite" aria-label="Direkter Kontakt">
          <Direktkontakt />
          <p className="klein">
            <Offen>{`übliche Rückmeldezeit auf Anfragen`}</Offen>
          </p>
        </aside>
      </div>
    </section>
  );
}

export { offen };
