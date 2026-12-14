import type { StaticImageData } from "next/image";

import elmarPreis from "@/bilder/elmar-2023-preisuebergabe.webp";
import elmarBuehne from "@/bilder/elmar-2023-buehne.webp";
import elmarGala from "@/bilder/elmar-2023-galaabend.webp";
import hausSchraeg from "@/bilder/haus-des-jahres-2025-schraeg.webp";
import hausModule from "@/bilder/photovoltaik-module-dach.webp";
import hausFront from "@/bilder/haus-des-jahres-2025-front.webp";
import hausSeite from "@/bilder/haus-des-jahres-2025-seite.webp";

export interface Foto {
  src: StaticImageData;
  alt: string;
  /** Nur bei fremden Fotos, steht klein auf dem Bild: „Foto: …“. */
  nachweis?: string;
  /** Bildausschnitt im großen Kopfbild (CSS object-position). */
  ausschnitt?: string;
  /** Dieselbe Aufnahme wie das Bild der Referenz; das Leitprojekt auf /referenzen zeigt sie deshalb nicht noch einmal. */
  wieReferenzbild?: boolean;
}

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
  bild: Foto;
  weitere: Foto[];
}

export const meldungen: Meldung[] = [
  {
    /*
     * 1. Preis bei „Häuser des Jahres 2025“, bekanntgegeben vom Callwey Verlag am 10.10.2025
     * (callwey.de/blog/haeuser-des-jahres-2025-die-sieger/). Mat hat Photovoltaik und Stromverteilung gebaut,
     * Baustellenfoto zeigt dasselbe Haus (Aleksandar, 10. und 13.12.2026). Zimmerei laut Bauschild im Foto:
     * V+E Das Bau-Team GmbH, Unterschleißheim. Fotos des fertigen Hauses: Florian Holzherr, Erlaubnis einholen.
     * Frontansicht und Wohnraum in 1920 × 1440 von heinze.de (Objekt „Wohnhaus mit zwei Wohneinheiten“), die
     * Callwey-Fotos gibt es nur in 709 px. Kopfbild seit 13.12.2026 nur das fertige Haus (Wunsch von Aleksandar).
     * Das Foto der Module (photovoltaik-module-dach.webp) zeigt nach Kamin, Dach und Gerüst dasselbe Haus,
     * von Mat noch bestätigen lassen.
     */
    id: "haus-des-jahres-2025",
    titel: "Haus des Jahres 2025: Mat-Elektrotechnik hat mitgebaut",
    datum: "2025-10-10",
    datumText: "10. Oktober 2025",
    absaetze: [
      "Den 1.\u00a0Preis beim Wettbewerb „Häuser des Jahres 2025“ hat ein Zweifamilienhaus aus Holz gewonnen, und Mat-Elektrotechnik hat daran mitgebaut: Unser Team hat die Photovoltaikanlage auf dem Dach und die Stromverteilung des Hauses gebaut.",
      "Den Wettbewerb richtet der Callwey Verlag aus. Am 10. Oktober 2025 hat er die Sieger vorgestellt. Eine sechsköpfige Fachjury wählte aus zahlreichen Einreichungen die 50 besten Einfamilienhäuser des Jahres aus. Nur eines davon bekam den 1.\u00a0Preis.",
      "Geplant haben das Haus Kuntscher Tscherning Architekten und Stadtplaner. Auf der Baustelle arbeiteten wir mit der Zimmerei Das Bau-Team aus Unterschleißheim zusammen. Die Jury lobte vor allem, wie offen das Haus ist und wie sich seine Räume mit einfachsten Mitteln abteilen lassen.",
      "Für uns ist das ein Referenzprojekt, auf das wir stolz sind: Die Module liegen sauber rund um die Dachfenster, und die Technik ordnet sich der Architektur unter.",
    ],
    bild: {
      src: hausFront,
      alt: "Das Haus des Jahres 2025 von vorn in der Abenddämmerung: Holzfassade mit Rankgerüst, auf dem Blechdach die Solarmodule",
      nachweis: "Foto: Florian Holzherr",
      ausschnitt: "50% 85%",
    },
    weitere: [
      {
        // Schrägansicht in der Dämmerung von heinze.de (13204167, 1920 × 1440, auf 3:2 zugeschnitten). Ersetzt seit
        // 14.12.2026 das Baustellenfoto (Wunsch von Aleksandar), die Seitenansicht steht schon rechts.
        src: hausSchraeg,
        alt: "Das Haus des Jahres 2025 schräg von der Gartenseite in der Dämmerung: Holzfassade mit Rankgerüst, Giebel mit rundem Fenster, auf dem Dach die Solarmodule",
        nachweis: "Foto: Florian Holzherr",
      },
      {
        src: hausModule,
        alt: "Schwarze Solarmodule auf dem Blechdach, dazwischen die Dachfenster und das Kaminrohr",
      },
      {
        // Seitenansicht wie vorn im Buch „Häuser des Jahres 2025“ (Auftakt zum 1. Preis), aus der Leseprobe von
        // Callwey ohne Schrift ausgeschnitten, 1386 px. Wunsch von Aleksandar vom 13.12.2026 statt des Innenfotos.
        src: hausSeite,
        alt: "Das Haus des Jahres 2025 von der Seite: Holzfassade mit Rankgerüst, auf dem Blechdach die Solarmodule rund um die Dachfenster",
        nachweis: "Foto: Florian Holzherr",
        wieReferenzbild: true,
      },
    ],
  },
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
      ausschnitt: "60% 20%",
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
