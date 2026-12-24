/**
 * Firmendaten für die Karriere-Seite.
 * Übernommen aus daten/firma.ts der Hauptseite (Stand 10.12.2026). Nichts davon ist erfunden.
 * Ändert sich dort etwas, hier nachziehen, bis beide Seiten aus einer Datei lesen.
 */
export const firma = {
  name: "Mat-Elektrotechnik GmbH",
  kurzname: "Mat-Elektrotechnik",
  /** Slogan im Auftakt, vom Auftraggeber am 10.12.2026. Passt er nicht in eine Zeile, bricht er zwischen den Teilen um. */
  slogan: ["Deine Zukunft –", "MAT"],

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

  /** Angaben für Impressum und Datenschutz, wie auf der Hauptseite */
  geschaeftsfuehrer: "Miodrag Manojlovic",
  geschaeftsfuehrerTitel: "Elektromeister",
  handelsregister: "HRB 246899",
  registergericht: "Amtsgericht München",
  ustId: "DE 323 580 611",
  unternehmensgegenstand: "Elektrotechnik",

  /**
   * Mess-ID von Google Analytics ("G-..."). Leer: Google Analytics bleibt aus, Vercel Analytics läuft trotzdem.
   * Geladen wird beides nur nach Zustimmung im Cookie-Banner (lib/messung.ts).
   * Die alte Webseite nutzt G-4FX6HS42SH. Vor dem Eintragen klären, wem dieses Konto gehört (Mat oder der alten Agentur).
   */
  googleAnalytics: "",

  gegruendet: 2010,
  /** Laut Kundengespräch vom 06.12.2026: 16 Mitarbeiter und 4 Lehrlinge. Bewusst zwei Zahlen ohne Summe. */
  mitarbeiter: 16,
  lehrlinge: 4,

  auszeichnung: "Markenpreis ELMAR 2023",
} as const;

/**
 * Der Firmenfilm vom YouTube-Kanal des Betriebs und die stumme Bildfolge für den Auftakt.
 * Dateien: werkzeuge/videos-holen.sh. Der Kurzfilm (kurzfilm-*.mp4) liegt noch im Ordner, ist seit 10.12.2026
 * aber nicht mehr eingebaut.
 */
export const filme = {
  lang: {
    dauer: "6:25",
    datei: "/videos/firmenfilm-720.mp4",
  },
  vorschau: {
    gross: "/videos/start-1080.mp4",
    klein: "/videos/start-720.mp4",
    standbild: "/videos/start-standbild.webp",
  },
} as const;
