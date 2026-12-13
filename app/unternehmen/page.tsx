import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { Gebiet, Vertrauensleiste } from "@/bausteine/Abschnitte";
import { Film } from "@/bausteine/Film";
import { Offen } from "@/bausteine/Fliesstext";
import { Abschlussband, Abschnitt, Hakenliste, Seite, Seitenkopf, nr } from "@/bausteine/Geruest";
import { Portraet } from "@/bausteine/Karten";
import { KnopfLink } from "@/bausteine/Knopf";
import { leistungsPfad } from "@/daten/adressen";
import { firma } from "@/daten/firma";
import { team } from "@/daten/team";
import { geschichte, werte } from "@/daten/unternehmen";
import { seitenMeta } from "@/lib/seo";

import firmensitz from "@/bilder/firmensitz-fuhrpark.webp";
import filmBild from "@/bilder/film/besprechung.jpg";
import elmar from "@/bilder/elmar-2023-preisuebergabe.webp";
import hausAussen from "@/bilder/haus-des-jahres-2025-aussen.webp";
import hausInnen from "@/bilder/haus-des-jahres-2025-innen.webp";

export const metadata: Metadata = seitenMeta({
  titel: "Über uns: Meisterbetrieb in Germering | Mat-Elektrotechnik",
  beschreibung:
    "Mat-Elektrotechnik aus Germering: 2010 gegründet, seit 2018 GmbH. Lernen Sie Team, Geschichte und Auszeichnungen des Elektro-Meisterbetriebs kennen.",
  pfad: "/unternehmen",
});

/** Über uns. Abschnitte: Informationsarchitektur.md, 7.5. */
export default function UeberUns() {
  const preis = firma.auszeichnungen[0];
  return (
    <Seite>
      {/* 1. Überschrift, Firmensitz */}
      <Seitenkopf
        krumen={[{ name: "Über uns", pfad: "/unternehmen" }]}
        titel={`Elektro-Meisterbetrieb in Germering, seit\u00A0${firma.gegruendet} für Sie da`}
        vorspann="Wir planen, installieren, warten und reparieren für gewerbliche und private Kunden im Raum München. Ein Betrieb, ein Ansprechpartner, alles rund um Strom."
        bild={firmensitz}
        bildAlt="Firmengebäude von Mat-Elektrotechnik in Germering, davor eine Reihe weißer Firmenfahrzeuge"
      >
        <div className="reihe-knoepfe">
          <KnopfLink href="/anfrage">Anfrage stellen</KnopfLink>
        </div>
      </Seitenkopf>

      <section className="abschnitt abschnitt--eng abschnitt--ohne-oben" aria-label="Der Betrieb auf einen Blick">
        <div className="rahmen">
          <Vertrauensleiste />
        </div>
      </section>

      {/* 2. Geschichte als Zeitleiste an der Leitung */}
      <Abschnitt titel="Wie alles begann: vom Einzelunternehmen zur GmbH">
        <ol className="zeitleiste">
          {geschichte.map((g) => (
            <li key={g.jahr}>
              <span className="knoten" aria-hidden="true" />
              <p className="zeitleiste__jahr">{g.jahr}</p>
              <h3>{g.titel}</h3>
              <p>{g.text}</p>
            </li>
          ))}
        </ol>
      </Abschnitt>

      {/* 3. Wofür die Firma steht */}
      <Abschnitt art="nebel" titel="Wofür wir stehen">
        <ul className="aussagen" data-reihe>
          {werte.map((w, i) => (
            <li key={w.titel} style={nr(i)}>
              <h3>{w.titel}</h3>
              <p>{w.text}</p>
            </li>
          ))}
        </ul>
        <figure style={{ marginTop: "var(--a-8)", maxWidth: "820px" }}>
          <blockquote className="titel-3">
            <p>„Zu unserem Kundenkreis zählen viele Gewerbekunden sowie unzählige Privatkunden.“</p>
          </blockquote>
          <figcaption className="klein" style={{ marginTop: "var(--a-3)" }}>
            {firma.geschaeftsfuehrer}, Geschäftsführer
          </figcaption>
        </figure>
      </Abschnitt>

      {/* 4. Team mit Fotos und Funktion */}
      <Abschnitt
        art="dunkel"
        titel="Die Menschen hinter Mat-Elektrotechnik"
        vorspann="Know-how hat viele Gesichter. Diese hier kommen zu Ihnen."
      >
        <div className="teamraster" data-reihe>
          {team.map((m, i) => (
            <Portraet mitglied={m} key={i} i={i} />
          ))}
        </div>
        <p style={{ marginTop: "var(--a-7)" }}>
          <Link className="textlink" href="/karriere">
            Offene Stellen ansehen
          </Link>
        </p>
      </Abschnitt>

      {/* 5. Auszeichnungen und Nachweise */}
      <Abschnitt titel="Ausgezeichnet: Markenpreis ELMAR 2023">
        <div className="zweiteiler zweiteiler--text-links">
          <div className="zweiteiler__text">
            <p>{preis.text}</p>
            <Hakenliste
              punkte={[`Meisterbetrieb, geführt von Elektromeister ${firma.geschaeftsfuehrer}`]}
            />
            <p className="klein">
              <Offen>ISO-Zertifikat als Scan und weitere Nachweise</Offen>
            </p>
          </div>
          <div className="bildrahmen bildrahmen--16-10 licht" data-licht>
            <Image
              src={elmar}
              alt="Übergabe des Markenpreises ELMAR 2023 auf der Bühne des Markenforums der Elektrobranche"
              sizes="(min-width: 1024px) 55vw, 100vw"
            />
          </div>
        </div>
      </Abschnitt>

      {/*
        Haus des Jahres 2025: 1. Preis bei Callwey (10.10.2025) für ein Holzhaus von Kuntscher Tscherning Architekten,
        Mat hat dort Photovoltaik und Stromverteilung gebaut (Aleksandar, 10.12.2026). Fotos: Florian Holzherr, vor dem
        Einsatz Erlaubnis einholen. Das Außenfoto steht auch als Referenz bei Photovoltaik.
      */}
      <Abschnitt titel="Beteiligt am Haus des Jahres 2025">
        <div className="zweiteiler">
          <figure className="bildpaar">
            <div className="bildrahmen bildrahmen--1-1 licht" data-licht>
              <Image
                src={hausAussen}
                alt="Zweifamilienhaus aus Holz mit Solarmodulen auf dem Blechdach, davor Bäume und Wiese"
                sizes="(min-width: 1024px) 28vw, 46vw"
              />
            </div>
            <div className="bildrahmen bildrahmen--1-1 licht" data-licht>
              <Image
                src={hausInnen}
                alt="Offener Wohnraum mit Holzdecke, Kaminofen und hellen Vorhängen als Raumteiler"
                sizes="(min-width: 1024px) 28vw, 46vw"
              />
            </div>
            <figcaption className="bildnachweis bildnachweis--unter">Fotos: Florian Holzherr</figcaption>
          </figure>
          <div className="zweiteiler__text">
            <p>
              Den 1.&nbsp;Preis beim Wettbewerb „Häuser des Jahres 2025“ des Callwey Verlags bekam ein
              Zweifamilienhaus aus Holz, geplant von Kuntscher Tscherning Architekten. Mat-Elektrotechnik hat in
              diesem Haus die Photovoltaikanlage und die Stromverteilung gebaut.
            </p>
            <p>
              Die Jury lobte vor allem, wie sich die Räume mit einfachen Mitteln öffnen und wieder abteilen lassen.
            </p>
            <p style={{ display: "flex", flexWrap: "wrap", gap: "var(--a-3) var(--a-6)" }}>
              <Link className="textlink" href="/news#haus-des-jahres-2025">
                Ganze Meldung lesen
              </Link>
              <Link className="textlink" href={leistungsPfad("photovoltaik")}>
                Mehr zur Photovoltaik
              </Link>
            </p>
          </div>
        </div>
      </Abschnitt>

      {/* 6. Einzugsgebiet mit Karte */}
      <Abschnitt
        art="nebel"
        titel="Unser Einzugsgebiet: Germering, München und Umgebung"
        vorspann="Wir arbeiten im Großraum München. Am schnellsten sind wir rund um Germering."
      >
        <Gebiet />
      </Abschnitt>

      {/* 7. Firmenvideo */}
      <Abschnitt titel="Mat-Elektrotechnik im Film">
        <Film
          datei={firma.video.datei}
          dauer={firma.video.dauer}
          bild={filmBild}
          name={`Firmenfilm über Mat-Elektrotechnik, ${firma.video.dauer} Minuten`}
        />
      </Abschnitt>

      {/* 8. Zwei Wege am Ende */}
      <Abschlussband
        titel="Wir sind für Sie da und freuen uns auf Ihre Nachricht"
        text="Sie haben ein Vorhaben oder möchten bei uns arbeiten? Beides beginnt mit einem Klick."
      >
        <KnopfLink href="/anfrage" art="weiss">
          Anfrage stellen
        </KnopfLink>
        <Link href="/karriere">Zum Team gehören</Link>
      </Abschlussband>
    </Seite>
  );
}
