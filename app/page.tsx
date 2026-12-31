import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { preload } from "react-dom";

import {
  Anfrage,
  Ablauf,
  Auszeichnungen,
  Bewertungsreihe,
  Gebiet,
  Gesamtnote,
  Sicherungsreihe,
  Vertrauensleiste,
  Zielgruppen,
} from "@/bausteine/Abschnitte";
import { Abschnitt, Seite } from "@/bausteine/Geruest";
import { Hintergrundvideo } from "@/bausteine/Hintergrundvideo";
import { Referenzmosaik } from "@/bausteine/Karten";
import { KnopfLink } from "@/bausteine/Knopf";
import { bewertungenImLaufband } from "@/daten/bewertungen";
import { firma } from "@/daten/firma";
import { referenzen, startReferenzen } from "@/daten/referenzen";
import { seitenMeta } from "@/lib/seo";

import teambild from "@/bilder/team-schulung.webp";

/* Titel, Hauptüberschrift und Meta-Beschreibung: SEO-Optimierung.md, Kapitel 8. */
export const metadata: Metadata = seitenMeta({
  titel: "Elektriker Germering & München-West | Mat-Elektrotechnik",
  beschreibung:
    "Elektroinstallation, Photovoltaik, Wallbox, Blitzschutz und Netzwerktechnik aus Germering. 4,9 Sterne bei Google. Jetzt Angebot anfragen.",
  pfad: "/",
});

/** Slogan über dem Video. */
const zeilen = ["Ihr Elektro-Meisterbetrieb", "in Germering und München"];

/** Stumme Bildfolge aus den Firmenfilmen, dieselben Dateien wie auf der Bewerbungsseite: beginnt mit Firmensitz und Fahrzeugen (README, "Erster Bildschirm"). */
const startVideo = {
  gross: "/videos/start-1080.mp4",
  klein: "/videos/start-720.mp4",
  standbild: "/videos/start-standbild.webp",
};

const schritte = [
  { titel: "Anfrage", text: "Sie schreiben uns oder rufen an und schildern Ihr Vorhaben." },
  {
    titel: "Beratung vor Ort",
    text: "Wir sehen uns die Situation an und beraten Sie. Die Beratung ist kostenlos.",
  },
  { titel: "Angebot", text: "Sie erhalten ein Angebot mit allen Positionen." },
  {
    titel: "Umsetzung",
    text: "Wir führen die vereinbarten Arbeiten aus.",
  },
  { titel: "Abnahme", text: "Wir prüfen die Anlage und übergeben sie Ihnen." },
];

/**
 * Startseite. Abschnitte und Reihenfolge: Informationsarchitektur.md, 7.1.
 * Farbrhythmus: Design.md, 3.3.
 */
export default function Startseite() {
  // Das Standbild des Videos ist das größte Bild im ersten Bildschirm und soll früh laden.
  preload(startVideo.standbild, { as: "image", fetchPriority: "high" });

  return (
    <Seite>
      {/* 1. Erster Bildschirm: Video wie auf der Bewerbungsseite, darüber Slogan und Anfrage. */}
      <section className="start-kopf dunkel">
        <Hintergrundvideo {...startVideo} />

        <div className="start-kopf__text">
          <h1 className="start-kopf__titel">
            {zeilen.map((z, i) => (
              <span className="zeile" key={z}>
                <span style={{ "--i": i } as CSSProperties}>{z}</span>{" "}
              </span>
            ))}
          </h1>
          <KnopfLink href="/anfrage">Anfrage stellen</KnopfLink>
        </div>
      </section>

      {/* 2. Vertrauensleiste */}
      <section className="abschnitt abschnitt--eng abschnitt--ohne-oben" aria-label="Der Betrieb auf einen Blick">
        <div className="rahmen">
          <Vertrauensleiste />
        </div>
      </section>

      {/* 3. Leistungen: die Sicherungsreihe */}
      <Abschnitt
        id="leistungen"
        className="leistungen-reihe"
        titel="Alles rund um Strom, aus einer Hand in Germering"
        vorspann="Neun Leistungen, ein Ansprechpartner. Legen Sie einen Schalter um und sehen Sie, was wir für Sie tun."
      >
        <Sicherungsreihe />
        <p className="leistungen-reihe__fuss">
          <Link className="textlink" href="/leistungen">
            Alle Leistungen im Überblick
          </Link>
          <Link className="textlink" href="/haus">
            Leistungen im 3D-Haus entdecken
          </Link>
        </p>
      </Abschnitt>

      {/* 4. Bewertungen, gleich unter den Leistungen (Wunsch des Auftraggebers vom 10.12.2026) */}
      <Abschnitt titel="Das sagen unsere Kunden" ohneRahmen>
        <div className="rahmen">
          <Gesamtnote />
        </div>
        <Bewertungsreihe liste={bewertungenImLaufband} />
      </Abschnitt>

      {/* 4a. Auszeichnungen und Zertifikat, unter den Bewertungen (Kundengespräch vom 07.12.2026, seit 24.12.2026) */}
      <Abschnitt titel="Ausgezeichnet und zertifiziert">
        <Auszeichnungen />
      </Abschnitt>

      {/* 5. Für wen wir arbeiten */}
      <Abschnitt
        titel="Für Eigenheim, Betrieb und Wohnanlage"
        vorspann="Wir arbeiten für Privatkunden, Gewerbe und Hausverwaltungen im Raum München."
      >
        <Zielgruppen />
      </Abschnitt>

      {/* 6. Referenzen: Bildmosaik, je Leistung ein Foto, auf dem Bild nur der Name der Leistung (seit 12.12.2026) */}
      <Abschnitt titel="So sieht unsere Arbeit aus">
        <Referenzmosaik liste={startReferenzen} />
        <p style={{ marginTop: "var(--a-7)" }}>
          <KnopfLink href="/referenzen" art="zweit">
            Alle {referenzen.length} Referenzen ansehen
          </KnopfLink>
        </p>
      </Abschnitt>

      {/* 7. So läuft es ab */}
      <Abschnitt titel="In fünf Schritten von der Anfrage zur fertigen Anlage">
        <Ablauf schritte={schritte} />
      </Abschnitt>

      {/* 8. Über uns kurz, auf grauem Grund wie die übrigen Abschnitte (Wunsch vom 13.12.2026, vorher dunkel) */}
      <Abschnitt>
        <div className="zweiteiler">
          <div className="bildrahmen bildrahmen--16-10 licht" data-licht>
            <Image
              src={teambild}
              alt="Das Team von Mat-Elektrotechnik bei einer Schulung, auf dem Tisch Werkzeug und Material"
              sizes="(min-width: 1024px) 55vw, 100vw"
            />
          </div>
          <div className="zweiteiler__text">
            <h2 data-zeilen>Ein Meisterbetrieb aus Germering, seit {firma.gegruendet}</h2>
            <p>
              {firma.geschaeftsfuehrer} hat Mat-Elektrotechnik {firma.gegruendet} gegründet, seit{" "}
              {firma.gmbhSeit} ist der Betrieb eine GmbH. Heute arbeiten hier Meister, Monteure und
              Auszubildende zusammen. Einige Kunden sind seit der Gründung dabei.
            </p>
            <KnopfLink href="/unternehmen" art="zweit">
              Geschichte und Auszeichnungen ansehen
            </KnopfLink>
          </div>
        </div>
      </Abschnitt>

      {/* 9. Einzugsgebiet */}
      <Abschnitt
        titel="Wir kommen zu Ihnen: Germering, München und Umgebung"
        vorspann="Unser Betrieb sitzt in der Industriestraße in Germering. Von dort arbeiten wir in ganz München und in den Orten rundherum. Geben Sie Ihre Adresse ein und sehen Sie, wie weit es zu Ihnen ist."
      >
        <Gebiet />
      </Abschnitt>

      {/* 10. Karriere-Hinweis */}
      <section className="abschnitt abschnitt--eng abschnitt--ohne-oben">
        <span className="abschnitt__knoten knoten" data-knoten aria-hidden="true" style={{ "--knoten-oben": "40px" } as CSSProperties} />
        <div className="rahmen">
          <div className="karrierestreifen auf-rot">
            <div>
              <h2>Wir suchen Verstärkung</h2>
              <p>
                Elektroinstallateure, Projektleiter und Auszubildende: Kommen Sie in unser Team.
              </p>
            </div>
            <KnopfLink href="/karriere" art="weiss">
              Offene Stellen ansehen
            </KnopfLink>
          </div>
        </div>
      </section>

      {/* 11. Abschluss: großer Aufruf zur Anfrage mit Knopf zum Formular auf /anfrage. */}
      <Anfrage
        text="Wir melden uns bei Ihnen und beraten Sie. Die Beratung ist kostenlos."
        ende
      />
    </Seite>
  );
}
