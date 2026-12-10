/**
 * Firmendaten für die Karriere-Seite.
 * Übernommen aus daten/firma.ts der Hauptseite (Stand 10.12.2026). Nichts davon ist erfunden.
 * Ändert sich dort etwas, hier nachziehen, bis beide Seiten aus einer Datei lesen.
 */
export const firma = {
  name: "Mat-Elektrotechnik GmbH",
  kurzname: "Mat-Elektrotechnik",

  /**
   * Adresse der Hauptseite. Solange die Domain mat-elektrotechnik.de noch auf den alten Server zeigt,
   * führt der Link zur neuen Seite auf Vercel. Nach dem Umzug: https://www.mat-elektrotechnik.de
   */
  hauptseite: "https://matelektrotechnik.vercel.app",
  hauptseiteAnzeige: "mat-elektrotechnik.de",

  adresse: {
    strasse: "Industriestraße 12",
    plz: "82110",
    ort: "Germering",
  },
  routenplaner:
    "https://www.google.com/maps/dir/?api=1&destination=Industriestra%C3%9Fe+12%2C+82110+Germering",

  telefon: {
    anzeige: "089 23750352",
    href: "tel:+498923750352",
  },
  email: "info@mat-elektrotechnik.de",

  gegruendet: 2010,
  /** Laut Kundengespräch vom 06.12.2026: 16 Mitarbeiter und 4 Lehrlinge. Bewusst zwei Zahlen ohne Summe. */
  mitarbeiter: 16,
  lehrlinge: 4,

  auszeichnung: {
    name: "Markenpreis ELMAR 2023",
    text: "Ausgezeichnet in Kategorie 1 beim Markenforum der Elektrobranche am 7. Dezember 2023.",
  },
} as const;

/** Die beiden Filme vom YouTube-Kanal des Betriebs. Dateien: werkzeuge/videos-holen.sh */
export const filme = {
  kurz: {
    dauer: "2:06",
    gross: "/videos/kurzfilm-1080.mp4",
    klein: "/videos/kurzfilm-720.mp4",
  },
  lang: {
    dauer: "6:25",
    datei: "/videos/firmenfilm-720.mp4",
  },
  vorschau: {
    gross: "/videos/vorschau-1080.mp4",
    klein: "/videos/vorschau-720.mp4",
    standbild: "/videos/vorschau-standbild.webp",
  },
} as const;
