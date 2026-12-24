import type { Metadata } from "next";

import { Seite, Seitenkopf } from "@/bausteine/Geruest";
import { KnopfLink } from "@/bausteine/Knopf";
import { firma } from "@/daten/firma";
import { seitenMeta } from "@/lib/seo";

export const metadata: Metadata = seitenMeta({
  titel: "Jobs für Elektriker in Germering | Mat-Elektrotechnik",
  beschreibung:
    "Elektroinstallateur, Projektleiter oder Ausbildung zum Elektroniker: Hier geht es zur Bewerbungsseite von Mat-Elektrotechnik in Germering.",
  pfad: "/karriere",
});

/**
 * Karriere. Seit 10.12.2026 nur noch der Link zur eigenen Bewerbungsseite (Wunsch des Auftraggebers).
 * Zertifikat und Urkunden stehen hier bewusst nicht mehr (Wunsch von Aleksandar), sie sind auf "Über uns".
 * Die Bewerbungsseite selbst liegt im Ordner karriere-seite/, ihre Adresse in daten/firma.ts.
 */
export default function Karriere() {
  return (
    <Seite>
      <div className="karriere-link">
        <Seitenkopf krumen={[{ name: "Karriere", pfad: "/karriere" }]} titel="Karriere">
          <div className="reihe-knoepfe">
            <KnopfLink href={firma.bewerbungsseite} extern>
              Zur Bewerbungsseite
            </KnopfLink>
          </div>
        </Seitenkopf>
      </div>
    </Seite>
  );
}
