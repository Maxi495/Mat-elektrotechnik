/**
 * Firmendaten. Einzige Stelle für Name, Adresse, Telefon, Zeiten, Bewertungsstand und Auszeichnungen.
 * Quelle der Fakten: Kontext.md, Abschnitt 1, und SEO-Optimierung.md.
 *
 * Was nicht gesichert ist, steht hier als Platzhalter im Format [OFFEN: ...]
 * oder als Schalter mit dem Wert false. Nichts davon ist erfunden.
 */

export const firma = {
  name: "Mat-Elektrotechnik GmbH",
  kurzname: "Mat-Elektrotechnik",
  /** Adresse der Seite im Netz, sobald die Domain umgezogen ist. */
  domain: "https://www.mat-elektrotechnik.de",

  adresse: {
    strasse: "Industriestraße 12",
    plz: "82110",
    ort: "Germering",
    bundesland: "BY",
    land: "DE",
    /** Lage des Betriebs laut Firmeneintrag bei Google Maps. Startpunkt der Strecken auf der Karte. */
    lage: { lon: 11.3763343, lat: 48.1314877 },
  },

  telefon: {
    anzeige: "089 23750352",
    international: "+49 89 23750352",
    href: "tel:+498923750352",
  },
  email: "info@mat-elektrotechnik.de",

  geschaeftsfuehrer: "Miodrag Manojlovic",
  geschaeftsfuehrerTitel: "Elektromeister",
  handelsregister: "HRB 246899",
  registergericht: "Amtsgericht München",
  ustId: "DE 323 580 611",
  unternehmensgegenstand: "Elektrotechnik",

  gegruendet: 2010,
  gmbhSeit: 2018,
  /** Laut Auftrag und Kontext.md: Geschäftsführer ist Elektromeister. */
  meisterbetrieb: true,

  /**
   * Teamgröße laut Kundengespräch vom 06.12.2026: 16 Mitarbeiter und 4 Lehrlinge.
   * Bewusst zwei Zahlen ohne Summe, so wie Mat sie genannt hat.
   */
  mitarbeiter: 16,
  lehrlinge: 4,

  erreichbarkeit: {
    tage: "Montag bis Freitag",
    /**
     * Uhrzeiten sind nicht bestätigt. Kontext.md nennt keine, die SEO-Datei schlägt 7 bis 16 Uhr vor
     * und verlangt, die Zeiten vor dem Einbau zu prüfen. Sobald Mat sie bestätigt:
     * bestaetigt auf true setzen. Dann erscheinen sie auf der Seite, in der Meta-Beschreibung
     * der Kontaktseite und in den strukturierten Daten.
     */
    bestaetigt: false,
    von: "07:00",
    bis: "16:00",
    anzeige: "7 bis 16 Uhr",
  },

  /** Stand laut SEO-Optimierung.md vom 25.11.2026. */
  google: {
    note: 4.9,
    noteAnzeige: "4,9",
    anzahl: 67,
    stand: "2026-11-26",
    /** Direkter Link zum Firmenprofil bei Google Maps (Kennung des Eintrags). */
    profil: "https://www.google.com/maps?cid=13594713047195406870",
  },

  routenplaner:
    "https://www.google.com/maps/dir/?api=1&destination=Industriestra%C3%9Fe+12%2C+82110+Germering",

  /**
   * Mess-ID von Google Analytics ("G-..."). Leer: Google Analytics bleibt aus, Vercel Analytics läuft trotzdem.
   * Geladen wird beides nur nach Zustimmung im Cookie-Banner (lib/messung.ts).
   * Die alte Webseite nutzt G-4FX6HS42SH. Vor dem Eintragen klären, wem dieses Konto gehört (Mat oder der alten Agentur).
   */
  googleAnalytics: "",

  facebook: "https://www.facebook.com/MAT.Elektrotechnik/",
  instagram: "https://www.instagram.com/mat_elektrotechnik/",

  auszeichnungen: [
    {
      name: "Markenpreis ELMAR 2023",
      kurz: "ELMAR-Preis 2023",
      detail: "Kategorie 1",
      text: "Am 7. Dezember 2023 wurde der Markenpreis ELMAR beim Markenforum der Elektrobranche in fünf Kategorien verliehen. Mat-Elektrotechnik wurde in Kategorie 1 ausgezeichnet und setzte sich gegen zahlreiche Mitbewerber aus ganz Deutschland durch. Den Preis vergibt die Initiative „Elektromarken. Starke Partner.“ jedes Jahr für herausragendes Markenbewusstsein.",
    },
    {
      // Zwei Schreiben der Stadt Germering vom April 2025, unterschrieben von Oberbürgermeister Andreas Haas
      // (Scans von Aleksandar, 24.12.2026; Bilder: urkunde-germering-*.webp).
      name: "Ehrung der Stadt Germering",
      kurz: "15 Jahre in Germering",
      detail: "April 2025",
      text: "Im April 2025 dankte die Stadt Germering Mat-Elektrotechnik mit einer Urkunde, unterschrieben von Oberbürgermeister Andreas Haas, für 15 Jahre Treue zum Standort und gratulierte zum Firmenjubiläum. Im selben Monat gratulierte die Stadt auch zum Markenpreis ELMAR 2023.",
    },
  ],

  /*
   * ISO-Zertifikat (Scan von Aleksandar, 24.12.2026; Bild: urkunde-iso-9001-2015.webp, Siegel: siegel-iso-9001-qas.webp).
   * Laut Zertifikat darf der Betrieb es während der Gültigkeit öffentlich zeigen. Nach dem 29.09.2027 neues Zertifikat
   * anfordern und hier eintragen.
   */
  zertifikat: {
    norm: "ISO 9001:2015",
    titel: "Qualitätsmanagementsystem",
    stelle: "QAS International GmbH",
    nummer: "GM3617",
    erstmals: "26. September 2024",
    gueltigBis: "29. September 2027",
    bereich:
      "Elektroinstallationen aller Art, von der Beratung über Planung und Ausführung bis zum Service",
  },

  /*
   * Mat ist kein Innungsbetrieb (Kundengespräch vom 06.12.2026). "E-CHECK" ist eine geschützte Marke der
   * Elektro-Innungen (SEO-Optimierung.md, 6.3). Die Prüfleistung heißt deshalb "Anlagenprüfung & DGUV V3",
   * und die Seite nennt weder Innung noch E-CHECK.
   */

  /** Langer Firmenfilm vom YouTube-Kanal des Betriebs, dieselbe Datei wie auf der Bewerbungsseite. */
  video: { datei: "/videos/firmenfilm-720.mp4", dauer: "6:25" },

  /** Eigene Bewerbungsseite (Ordner karriere-seite/). Sobald sie ihre Domain hat, hier eintragen. */
  bewerbungsseite: "https://mat-elektrotechnik-karriere.vercel.app",

  einzugsgebietZeile:
    "Elektro-Meisterbetrieb in Germering, tätig im Landkreis Fürstenfeldbruck und im Raum München.",
} as const;

/** Sichtbarer Platzhalter für fehlende Inhalte. Alle Vorkommen stehen in der Liste offener Punkte. */
export function offen(wasFehlt: string): string {
  return `[OFFEN: ${wasFehlt}]`;
}

export const adresszeile = `${firma.adresse.strasse}, ${firma.adresse.plz} ${firma.adresse.ort}`;

/** Erreichbarkeit als Satzteil. Ohne bestätigte Uhrzeiten mit sichtbarem Platzhalter. */
export const erreichbarkeitText = firma.erreichbarkeit.bestaetigt
  ? `${firma.erreichbarkeit.tage}, ${firma.erreichbarkeit.anzeige}`
  : `${firma.erreichbarkeit.tage} ${offen("Uhrzeiten bestätigen, Vorschlag der SEO-Datei: 7 bis 16 Uhr")}`;

export const jahreAmMarkt = (jahr: number) => jahr - firma.gegruendet;
