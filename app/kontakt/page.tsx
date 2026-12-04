import type { Metadata } from "next";

import { Gebiet } from "@/bausteine/Abschnitte";
import { Anfrageblock } from "@/bausteine/Anfrageseite";
import { Offen } from "@/bausteine/Fliesstext";
import { Abschnitt, JsonLd, Seite } from "@/bausteine/Geruest";
import { KnopfLink } from "@/bausteine/Knopf";
import { adresszeile, firma } from "@/daten/firma";
import { brotkrumenLd, seitenMeta } from "@/lib/seo";

/*
 * Titel, Hauptüberschrift und Meta-Beschreibung: SEO-Optimierung.md, Kapitel 8.
 * Die Uhrzeiten erscheinen in der Beschreibung erst, wenn sie in daten/firma.ts bestätigt sind.
 */
export const metadata: Metadata = seitenMeta({
  titel: "Kontakt & Anfahrt | Mat-Elektrotechnik Germering",
  beschreibung: firma.erreichbarkeit.bestaetigt
    ? `${adresszeile}. Telefon ${firma.telefon.anzeige}. Mo–Fr 7–16 Uhr. Schreiben Sie uns oder rufen Sie an.`
    : `${adresszeile}. Telefon ${firma.telefon.anzeige}. Montag bis Freitag erreichbar. Schreiben Sie uns oder rufen Sie an.`,
  pfad: "/kontakt",
});

/**
 * Kontakt. Abschnitte: Informationsarchitektur.md, 7.7. Das Formular steht zusätzlich für sich auf /anfrage.
 * Seit 04.12.2026 beginnt die Seite direkt mit der Anfrage (Wunsch des Auftraggebers): Der Seitenkopf mit
 * Brotkrumen, Überschrift "Kontakt" und dem Satz zur Erreichbarkeit ist entfallen. Die Hauptüberschrift ist
 * jetzt "Ihre Anfrage an Mat-Elektrotechnik". Die Brotkrumen bleiben für Suchmaschinen in den strukturierten Daten.
 * Ebenfalls am 04.12.2026 entfallen: der Abschnitt "Drei Fragen zur Anfrage". Die Fragen selbst stehen weiter in
 * daten/fragen.ts, der KI-Assistent kennt sie von dort. Das rote Abschlussband am Ende ist ebenfalls entfallen,
 * die Seite endet mit der Anfahrt.
 * Seit 05.12.2026 (Wunsch des Auftraggebers vom 04.12.) steht die Anfrage schmal und mittig wie auf /anfrage
 * (Anfrageblock), mit derselben Überschriftgröße. Vorher stand sie links im breiten Raster, rechts blieb der
 * halbe Bildschirm leer. Zurückgekommen ist dabei nichts von dem, was am 04.12. entfiel.
 */
export default function Kontakt() {
  return (
    <Seite>
      <JsonLd
        daten={brotkrumenLd([
          { name: "Start", pfad: "/" },
          { name: "Kontakt", pfad: "/kontakt" },
        ])}
      />

      {/* 1. Das Anfrageformular, darunter die Telefonnummer */}
      <Anfrageblock
        teil
        titel="Ihre Anfrage an Mat-Elektrotechnik"
        text="Schreiben Sie uns, was Sie vorhaben. Wir melden uns und beraten Sie."
      />

      {/* 2. Karte und Anfahrt. Hier endet die Leitung (abschnitt--ende in leitung.css). */}
      <Abschnitt
        art="nebel"
        className="abschnitt--ende"
        titel="So finden Sie uns in Germering"
        vorspann={
          <>
            {firma.name}, {adresszeile}. Wir freuen uns auf Ihren Besuch.
          </>
        }
      >
        <p className="reihe-knoepfe" style={{ marginBottom: "var(--a-7)" }}>
          <KnopfLink href={firma.routenplaner} art="zweit" extern>
            Route in Google Maps planen
          </KnopfLink>
        </p>
        <Gebiet />
        <p className="klein" style={{ marginTop: "var(--a-6)" }}>
          <Offen>Anfahrtsbeschreibung und Parkmöglichkeiten</Offen>
        </p>
      </Abschnitt>
    </Seite>
  );
}
