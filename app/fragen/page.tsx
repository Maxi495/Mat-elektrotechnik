import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Assistent } from "@/bausteine/Assistent";
import { Seite } from "@/bausteine/Geruest";
import { firma } from "@/daten/firma";
import { assistentAktiv } from "@/lib/assistent/schalter";
import { assistentTippfragen, assistentVorschlaege } from "@/lib/assistent/vorschlaege";
import { seitenMeta } from "@/lib/seo";

export const metadata: Metadata = seitenMeta({
  titel: "KI-Assistent | Mat-Elektrotechnik Germering",
  beschreibung:
    "Stellen Sie dem KI-Assistenten von Mat-Elektrotechnik Ihre Frage zu Leistungen, Ablauf und Betrieb. Preise und Termine klärt das Team persönlich.",
  pfad: "/fragen",
  index: false,
});

/**
 * Der KI-Assistent als eigene Seite, schlicht wie ein Chat (gewünscht am 03.12.2026). Im Menü: "KI-Assistent".
 * Auf dieser Seite entfallen Fußzeile und Leitung (stil/assistent.css), so wollte es der Auftraggeber.
 * Ohne Schlüssel der Claude Console gibt es die Seite nicht (lib/assistent/schalter.ts).
 */
export default function Fragen() {
  if (!assistentAktiv) notFound();
  return (
    <Seite>
      <Assistent
        seite
        firmenname={firma.kurzname}
        telefon={{ anzeige: firma.telefon.anzeige, href: firma.telefon.href }}
        email={firma.email}
        vorschlaege={assistentVorschlaege}
        tippfragen={assistentTippfragen}
      />
    </Seite>
  );
}
