import type { Metadata } from "next";

import { Anfrageseite } from "@/bausteine/Anfrageseite";
import { seitenMeta } from "@/lib/seo";

/*
 * Eigene Seite für die Anfrage (gewünscht am 29.11.2026). Sie beginnt mit der Frage "Was haben Sie vor?".
 * Informationsarchitektur.md sah das Formular auf /kontakt und am Ende der Seiten vor (5.1, 7.7, Abschnitt 10).
 */
export const metadata: Metadata = seitenMeta({
  titel: "Anfrage stellen | Mat-Elektrotechnik Germering",
  beschreibung:
    "Sagen Sie uns, worum es geht: Elektroinstallation, Photovoltaik, Wallbox und mehr. Mat-Elektrotechnik aus Germering meldet sich bei Ihnen. Die Beratung ist kostenlos.",
  pfad: "/anfrage",
});

export default function Anfrage() {
  return <Anfrageseite />;
}
