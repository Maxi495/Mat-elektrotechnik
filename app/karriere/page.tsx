import type { Metadata } from "next";
import Image from "next/image";

import { Brotkrumen, Seite } from "@/bausteine/Geruest";
import { KnopfLink } from "@/bausteine/Knopf";
import { firma } from "@/daten/firma";
import { seitenMeta } from "@/lib/seo";

import teambild from "@/bilder/team-schulung.webp";

export const metadata: Metadata = seitenMeta({
  titel: "Jobs für Elektriker in Germering | Mat-Elektrotechnik",
  beschreibung:
    "Elektroinstallateur, Projektleiter oder Ausbildung zum Elektroniker: Hier geht es zur Bewerbungsseite von Mat-Elektrotechnik in Germering.",
  pfad: "/karriere",
});

/**
 * Karriere. Seit 10.12.2026 nur noch der Weg zur eigenen Bewerbungsseite (Wunsch des Auftraggebers),
 * seit 30.12.2026 mittig mit großem Knopf und Teamfoto, ohne weiteren Text. Knopf und Foto öffnen im selben Fenster.
 * Zertifikat und Urkunden stehen hier bewusst nicht mehr (Wunsch von Aleksandar), sie sind auf "Über uns".
 * Die Bewerbungsseite selbst liegt im Ordner karriere-seite/, ihre Adresse in daten/firma.ts.
 */
export default function Karriere() {
  return (
    <Seite>
      <section className="karriere-start">
        <div className="rahmen">
          <Brotkrumen krumen={[{ name: "Karriere", pfad: "/karriere" }]} />
          <div className="karriere-start__mitte">
            <h1>Karriere bei MAT</h1>
            <KnopfLink href={firma.bewerbungsseite} className="aufruf__knopf">
              Jetzt bewerben
            </KnopfLink>
          </div>
          {/* Dasselbe Ziel wie der Knopf, deshalb für Tastatur und Vorleseprogramme nur einmal. */}
          <a className="karriere-start__bild bildrahmen" href={firma.bewerbungsseite} tabIndex={-1} aria-hidden="true">
            <Image src={teambild} alt="" sizes="(min-width: 1280px) 1200px, 100vw" loading="eager" fetchPriority="high" />
          </a>
        </div>
      </section>
    </Seite>
  );
}
