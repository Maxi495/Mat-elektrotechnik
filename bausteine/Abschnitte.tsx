import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { adresszeile, erreichbarkeitText, firma, offen } from "@/daten/firma";
import { ablaufDauerHinweis, leistungen, leistungNachId, type Leistung } from "@/daten/leistungen";
import { orte } from "@/daten/orte";
import kartenStandbild from "@/bilder/karte-einzugsgebiet.webp";
import elmarPreis from "@/bilder/elmar-2023-preisuebergabe.webp";
import hausFront from "@/bilder/haus-des-jahres-2025-front.webp";
import isoSiegel from "@/bilder/siegel-iso-9001-qas.webp";
import urkundeJubilaeum from "@/bilder/urkunde-germering-jubilaeum-15.webp";
import type { Bewertung } from "@/daten/bewertungen";
import { zielgruppen } from "@/daten/zielgruppen";
import { assistentAktiv } from "@/lib/assistent/schalter";
import { Fliesstext, Offen, teile } from "./Fliesstext";
import { Gebietskarte } from "./Gebietskarte";
import { nr } from "./Geruest";
import { Bewertungskarte } from "./Karten";
import { KnopfLink } from "./Knopf";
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
          <span data-zaehler={firma.mitarbeiter}>{firma.mitarbeiter}</span> Mitarbeiter
        </>
      ),
      text: `dazu ${firma.lehrlinge} Auszubildende`,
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
                  Mehr {l.zu}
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
            <Image
              src={z.bild}
              alt={z.bildAlt}
              sizes="(min-width: 900px) 33vw, 100vw"
              style={z.bildLage ? { objectPosition: z.bildLage } : undefined}
            />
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

/* ------------------------------------------------------------------ Auszeichnungen */

/*
 * Auszeichnungen auf der Startseite (Kundengespräch vom 07.12.2026: Mitwirkung beim Preisgewinner, ELMAR,
 * Bürgermeister-Ehrung Germering, ISO-Zertifikat). Seit 24.12.2026, Scans und Siegel von Aleksandar.
 */
const auszeichnungenStart = [
  {
    id: "haus-des-jahres",
    oben: "1.\u00a0Preis, Callwey Verlag",
    titel: "Haus des Jahres 2025",
    satz: "Für den Sieger des Wettbewerbs haben wir die Photovoltaikanlage und die Stromverteilung gebaut.",
    pfad: "/news#haus-des-jahres-2025",
    bild: hausFront,
    bildAlt: "Das Haus des Jahres 2025 in der Abenddämmerung: Holzfassade mit Rankgerüst, auf dem Dach die Solarmodule",
    lage: "50% 80%",
    nachweis: "Foto: Florian Holzherr",
  },
  {
    id: "elmar",
    oben: firma.auszeichnungen[0].detail,
    titel: firma.auszeichnungen[0].name,
    satz: "Ausgezeichnet beim Markenforum der Elektrobranche für herausragendes Markenbewusstsein.",
    pfad: "/news#elmar-2023",
    bild: elmarPreis,
    bildAlt: "Übergabe des Markenpreises ELMAR 2023 auf der Bühne des Markenforums",
    lage: "60% 20%",
  },
  {
    id: "germering",
    oben: "April 2025",
    titel: "Geehrt von der Stadt Germering",
    satz: "Oberbürgermeister Andreas Haas dankt uns für 15 Jahre am Standort und gratuliert zum ELMAR.",
    pfad: "/news#stadt-germering-2025",
    bild: urkundeJubilaeum,
    bildAlt: "Urkunde der Stadt Germering „Jubiläum 15“ für die Mat-Elektrotechnik GmbH",
    lage: "50% 0%",
  },
  {
    id: "iso",
    oben: `Seit ${firma.zertifikat.erstmals.replace(/^\d+\. /, "")}`,
    titel: "Zertifiziert nach ISO\u00a09001",
    satz: `Unser Qualitätsmanagement prüft die ${firma.zertifikat.stelle} jedes Jahr. Zertifikat Nr. ${firma.zertifikat.nummer}.`,
    pfad: "/unternehmen#auszeichnungen",
    bild: isoSiegel,
    bildAlt: `Siegel von QAS International: ${firma.zertifikat.norm}, Zertifikat Nr. ${firma.zertifikat.nummer}`,
    lage: "50% 0%",
  },
];

/** Vier Karten mit Bild, je ein Satz und ein Link zur Meldung oder zu den Urkunden auf Über uns. */
export function Auszeichnungen() {
  return (
    <ul className="auszeichnungen" data-reihe>
      {auszeichnungenStart.map((a, i) => (
        <li key={a.id} style={nr(i)}>
          <Link className="auszeichnung" href={a.pfad}>
            <div className="bildrahmen auszeichnung__bild licht" data-licht>
              <Image
                src={a.bild}
                alt={a.bildAlt}
                sizes="(min-width: 1200px) 22vw, (min-width: 600px) 45vw, 92vw"
                style={a.lage ? { objectPosition: a.lage } : undefined}
              />
              {a.nachweis ? <small className="bildnachweis">{a.nachweis}</small> : null}
            </div>
            <div className="auszeichnung__inhalt">
              <p className="auszeichnung__oben">{a.oben}</p>
              <h3>{a.titel}</h3>
              <p>{a.satz}</p>
              <span className="auszeichnung__mehr">Mehr erfahren</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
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
      Bewertungen mit fünf Sternen aus unserem Google-Profil, im Wortlaut
      {liste.some((b) => b.uebersetzt) ? ", einzelne von Google übersetzt" : ""} (Stand{" "}
      {standDatum.format(new Date(firma.google.stand))}).
    </p>
  );

  if (!laufband) {
    return (
      <>
        <div style={{ marginBottom: "var(--a-5)" }}>{hinweis}</div>
        <div className="kartenraster kartenraster--fuellt" data-reihe>
          {liste.map((b) => (
            <Bewertungskarte bewertung={b} key={b.id} />
          ))}
        </div>
      </>
    );
  }

  return (
    <div className="laufband" data-laufband>
      {/* Der Hinweis zur Herkunft steht vor den Bewertungen, nicht erst darunter. */}
      <div className="rahmen" style={{ marginBottom: "var(--a-5)" }}>
        {hinweis}
      </div>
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

/**
 * Häufige Fragen (Design.md, 9.11): aufklappbare Elemente, ohne Skript lesbar. Darunter der Weg zum KI-Assistenten,
 * wenn es ihn gibt (Wunsch des Auftraggebers vom 10.12.2026).
 */
export function Fragen({ fragen }: { fragen: { frage: string; antwort: string }[] }) {
  return (
    <>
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
      {assistentAktiv ? (
        <div className="fragen__assistent">
          <p>Ihre Frage ist nicht dabei?</p>
          <KnopfLink href="/fragen" art="zweit">
            KI-Assistenten fragen
          </KnopfLink>
        </div>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------------ Einzugsgebiet */

/**
 * Einzugsgebiet (Design.md, 8.8): Karte mit dem Betrieb als gefülltem Knoten und den Orten als hohlen Knoten.
 * Die Leitung läuft vom Betrieb zum gewählten Ort oder zur eingegebenen Straße, daneben steht die Fahrzeit.
 * Karte, Suche und Rechnung: bausteine/Gebietskarte.tsx. Die Ortslisten stehen als Text im Quelltext.
 */
export function Gebiet() {
  return (
    <Gebietskarte
      orte={orte.map(({ name, bereich, lon, lat, vorschlag }) => ({ name, bereich, lon, lat, vorschlag }))}
      firma={{ name: firma.kurzname, strasse: firma.adresse.strasse, ...firma.adresse.lage }}
      standbild={{
        bild: kartenStandbild,
        alt: "Karte des Einzugsgebiets: der Betrieb in Germering, die Orte rundherum, ganz München und die größeren Orte um München",
      }}
    >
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

/** Telefonnummer unter dem Anfrageformular, auf /anfrage und im Anfrage-Abschnitt. */
export function Telefonzeile() {
  return (
    <p className="telefonzeile">
      <span>Lieber gleich sprechen?</span>
      <a href={firma.telefon.href}>
        <Zeichen name="telefon" />
        {firma.telefon.anzeige}
      </a>
    </p>
  );
}

/**
 * Aufruf zur Anfrage am Seitenende: große Überschrift in der Mitte, ein Satz, ein großer Knopf zum Formular
 * und darunter die Telefonnummer. Seit 05.12.2026 (Wunsch des Auftraggebers) steht hier kein Formular mehr,
 * der Knopf führt zur Anfrage-Seite. Mit `vorauswahl` ist dort die Leistung schon gewählt.
 * Mit `ende` endet die Leitung im Knoten dieses Abschnitts (leitung.css).
 * Das Formular selbst steht auf /anfrage und /kontakt (bausteine/Anfrageseite.tsx).
 */
export function Anfrage({
  titel = "Sie haben eine Anfrage?",
  text,
  vorauswahl,
  ende,
}: {
  titel?: string;
  text?: ReactNode;
  vorauswahl?: Leistung["id"];
  ende?: boolean;
}) {
  return (
    <section className={`abschnitt aufruf${ende ? " abschnitt--ende" : ""}`} id="anfrage">
      <span className="abschnitt__knoten knoten" data-knoten aria-hidden="true" />
      <div className="rahmen aufruf__innen">
        <h2 className="aufruf__titel" data-zeilen>
          {titel}
        </h2>
        {text ? <p className="vorspann">{text}</p> : null}
        <KnopfLink href={vorauswahl ? `/anfrage/${vorauswahl}` : "/anfrage"} className="aufruf__knopf">
          Hier anfragen
        </KnopfLink>
        <Telefonzeile />
      </div>
    </section>
  );
}

export { offen };
