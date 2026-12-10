import type { StaticImageData } from "next/image";

import elmarPreis from "@/bilder/elmar-2023-preisuebergabe.webp";
import elmarBuehne from "@/bilder/elmar-2023-buehne.webp";
import elmarGala from "@/bilder/elmar-2023-galaabend.webp";

/**
 * Meldungen der Seite /news, die neueste zuerst. Text und Fotos des ELMAR stammen von der News-Seite der
 * bisherigen Webseite (mat-elektrotechnik.de/de/news).
 */
export interface Meldung {
  id: string;
  titel: string;
  /** ISO-Datum für das Zeitelement, dazu die Schreibweise auf der Seite. */
  datum: string;
  datumText: string;
  absaetze: string[];
  bild: { src: StaticImageData; alt: string };
  weitere: { src: StaticImageData; alt: string }[];
}

export const meldungen: Meldung[] = [
  {
    id: "elmar-2023",
    titel: "Markenpreis ELMAR 2023 für Mat-Elektrotechnik",
    datum: "2023-12-07",
    datumText: "7. Dezember 2023",
    absaetze: [
      "Am 7. Dezember 2023 fanden das „Markenforum der Elektrobranche“ und die ELMAR Night mit Galadinner statt. Das Highlight war die Preisverleihung: Der Markenpreis ELMAR 2023 wurde in fünf Kategorien verliehen.",
      "Mat-Elektrotechnik freut sich über die Auszeichnung. Den Preis vergeben die „Elektromarken. Starke Partner.“ jedes Jahr für herausragendes Markenbewusstsein. Dabei konnte sich das Unternehmen gegen eine Vielzahl von Mitbewerbern aus ganz Deutschland durchsetzen.",
    ],
    bild: {
      src: elmarPreis,
      alt: "Preisverleihung: Zwei Männer in Anzügen auf der Bühne des Markenforums, einer hält den Markenpreis ELMAR 2023",
    },
    weitere: [
      {
        src: elmarBuehne,
        alt: "Alle Preisträger des Markenforums 2023 auf der Bühne im Konfettiregen",
      },
      {
        src: elmarGala,
        alt: "Gäste von Mat-Elektrotechnik vor der Fotowand der ELMAR Night",
      },
    ],
  },
];
