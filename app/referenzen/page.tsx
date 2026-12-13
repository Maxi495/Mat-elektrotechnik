import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { Anfrage, Bewertungsreihe, Gesamtnote } from "@/bausteine/Abschnitte";
import { Offen } from "@/bausteine/Fliesstext";
import { Abschnitt, Seite, Seitenkopf } from "@/bausteine/Geruest";
import { Referenzkarte } from "@/bausteine/Karten";
import { KnopfLink } from "@/bausteine/Knopf";
import { Referenzfilter } from "@/bausteine/Referenzfilter";
import { Zeichen } from "@/bausteine/Zeichen";
import { bewertungenImLaufband } from "@/daten/bewertungen";
import { firma } from "@/daten/firma";
import { gruppenNamen, leistungNachId, leistungen, type Gruppe } from "@/daten/leistungen";
import { meldungen } from "@/daten/news";
import { referenzen, type Referenz } from "@/daten/referenzen";
import { seitenMeta } from "@/lib/seo";

/* Titel, Hauptüberschrift und Meta-Beschreibung: SEO-Optimierung.md, Kapitel 8. */
export const metadata: Metadata = seitenMeta({
  titel: "Referenzen: Elektroprojekte Germering | Mat-Elektrotechnik",
  beschreibung:
    "Ausgewählte Projekte: Photovoltaik, Blitzschutz, Netzwerk und Elektroinstallation für Privat- und Gewerbekunden.",
  pfad: "/referenzen",
});

const leitprojekt = referenzen.find((r) => r.leitprojekt);

/** Referenzen. Abschnitte: Informationsarchitektur.md, 7.4. */
export default function Referenzen() {
  return (
    <Seite>
      {/* 1. Überschrift, Einleitung, Google-Gesamtnote */}
      <Seitenkopf
        krumen={[{ name: "Referenzen", pfad: "/referenzen" }]}
        titel="Unsere Projekte"
        vorspann={`Zufriedene Kunden sind die beste Werbung. Seit ${firma.gegruendet} arbeiten wir für Privat-, Gewerbe- und Industriekunden im Großraum München, von der einfachen Reparatur über das Smart Home bis zum elektrotechnischen Komplettservice.`}
      >
        <Gesamtnote />
      </Seitenkopf>

      {/* Ausgezeichnetes Projekt über allen Karten (seit 13.12.2026: Haus des Jahres 2025) */}
      {leitprojekt ? <Leitprojekt r={leitprojekt} /> : null}

      {/* 2. Filter und 3. Projektkarten */}
      <Abschnitt art="nebel" eng titel="Projekte nach Leistung und Kundengruppe">
        {/* Zur Wahl stehen nur Leistungen und Kundengruppen, zu denen es schon ein Projekt gibt: kein Filter mit 0 Treffern. */}
        <Referenzfilter
          leistungen={leistungen
            .filter((l) => referenzen.some((r) => r.leistungen.includes(l.id)))
            .map((l) => ({ id: l.id, name: l.name }))}
          gruppen={(Object.keys(gruppenNamen) as Gruppe[])
            .filter((g) => referenzen.some((r) => r.gruppe === g))
            .map((g) => ({ id: g, name: gruppenNamen[g] }))}
        >
          <div className="referenzraster">
            {referenzen.map((r) => (
              <Referenzkarte referenz={r} key={r.id} />
            ))}
          </div>
        </Referenzfilter>
        <p className="klein" style={{ marginTop: "var(--a-7)", display: "grid", gap: "var(--a-2)", justifyItems: "start" }}>
          <Offen>Orte und Jahre zu den Projekten</Offen>
          <Offen>Zuordnung der Projekte zu Kundengruppen von Mat prüfen lassen</Offen>
        </p>
      </Abschnitt>

      {/* 4. Bewertungen */}
      <Abschnitt titel="Das sagen unsere Kunden" ohneRahmen>
        <Bewertungsreihe liste={bewertungenImLaufband} />
      </Abschnitt>

      {/* 5. Anfrage */}
      <Anfrage
        ende
        text="Schreiben Sie uns, was Sie vorhaben. Wir melden uns und beraten Sie."
      />
    </Seite>
  );
}

/**
 * Leitprojekt: großes Foto, darunter die weiteren Fotos aus der Meldung, daneben Auszeichnung, Aufgabe, Lösung und
 * Ergebnis. Der Bildnachweis für fremde Fotos steht als eine Zeile unter den Fotos (auf den kleinen Bildern ist kein Platz).
 */
function Leitprojekt({ r }: { r: Referenz }) {
  const meldung = meldungen.find((m) => m.id === r.leitprojekt?.meldung);
  const fotos = [
    { src: r.bild, alt: r.bildAlt, nachweis: r.bildnachweis },
    ...(meldung
      ? [meldung.bild, ...meldung.weitere].filter((f) => f.src !== r.bild)
      : []),
  ];
  const teile = [
    { titel: "Aufgabe", text: r.aufgabe },
    { titel: "Unsere Arbeit", text: r.loesung },
    { titel: "Ergebnis", text: r.ergebnis },
  ].filter((t) => t.text);
  return (
    <Abschnitt titel={`Ausgezeichnetes Projekt: ${r.titel}`}>
      <div className="leitprojekt">
        <figure className="leitprojekt__bilder">
          <ul className="leitprojekt__fotos">
            {fotos.map((f, i) => (
              <li key={f.alt} className="bildrahmen licht" data-licht>
                <Image
                  src={f.src}
                  alt={f.alt}
                  sizes={
                    i === 0
                      ? "(min-width: 1024px) 55vw, 92vw"
                      : "(min-width: 1024px) 18vw, 30vw"
                  }
                />
              </li>
            ))}
          </ul>
          {r.leitprojekt?.bildnachweis ? (
            <figcaption className="bildnachweis bildnachweis--unter">
              {r.leitprojekt.bildnachweis}
            </figcaption>
          ) : null}
        </figure>
        <div className="leitprojekt__text">
          <p className="referenzkarte__preis leitprojekt__preis">
            <Zeichen name="pokal" groesse="klein" />
            {r.leitprojekt?.auszeichnung}
          </p>
          <dl className="leitprojekt__teile">
            {teile.map((t) => (
              <div key={t.titel}>
                <dt>{t.titel}</dt>
                <dd>{t.text}</dd>
              </div>
            ))}
          </dl>
          <p className="marken">
            {r.leistungen.map((id) => {
              const l = leistungNachId(id);
              return (
                <Link className="marke" href={l.pfad} key={id}>
                  {l.name}
                </Link>
              );
            })}
          </p>
          {meldung ? (
            <KnopfLink href={`/news#${meldung.id}`} art="zweit">
              Ganze Meldung lesen
            </KnopfLink>
          ) : null}
        </div>
      </div>
    </Abschnitt>
  );
}
