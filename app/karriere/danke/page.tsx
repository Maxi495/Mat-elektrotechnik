import type { Metadata } from "next";
import Link from "next/link";

import { Verbindung } from "@/bausteine/Abschnitte";
import { Seite } from "@/bausteine/Geruest";
import { KnopfLink } from "@/bausteine/Knopf";
import { firma } from "@/daten/firma";
import { seitenMeta } from "@/lib/seo";

/* Nicht im Menü, nicht in Google. Ziel des Bewerbungsformulars, wenn im Browser kein Skript läuft. */
export const metadata: Metadata = seitenMeta({
  titel: "Danke für Ihre Bewerbung | Mat-Elektrotechnik",
  beschreibung: "Ihre Bewerbung ist bei Mat-Elektrotechnik angekommen. Wir melden uns bei Ihnen.",
  pfad: "/karriere/danke",
  index: false,
});

/** Danke-Seite für Bewerbungen. Aufbau wie /kontakt/danke, Wortlaut für Bewerber statt für Kunden. */
export default function DankeBewerbung() {
  return (
    <Seite>
      <section className="abschnitt">
        <div className="rahmen mitte">
          <Verbindung verbunden />
          <h1>Ihre Bewerbung ist angekommen</h1>
          <p className="vorspann">Danke. So geht es jetzt weiter:</p>
          <ol className="naechste-schritte">
            <li>
              <span>Wir lesen Ihre Bewerbung und sehen uns mitgeschickte Unterlagen an.</span>
            </li>
            <li>
              <span>Wir melden uns bei Ihnen per Telefon oder E-Mail.</span>
            </li>
          </ol>
          <p>
            Sie haben vorab eine Frage? Rufen Sie uns an:{" "}
            <a className="textlink" href={firma.telefon.href}>
              {firma.telefon.anzeige}
            </a>
          </p>
          <div className="reihe-knoepfe">
            <KnopfLink href="/karriere" art="zweit">
              Zurück zur Karriereseite
            </KnopfLink>
            <Link className="textlink" href="/unternehmen">
              Team und Geschichte kennenlernen
            </Link>
          </div>
        </div>
      </section>
    </Seite>
  );
}
