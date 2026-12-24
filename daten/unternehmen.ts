import { firma } from "./firma";

/**
 * Geschichte und Werte des Betriebs. Einzige Stelle für die Seite "Über uns" und für das Wissen
 * des KI-Assistenten (lib/assistent/wissen.ts). Quelle: Kontext.md.
 */
export const geschichte = [
  {
    jahr: String(firma.gegruendet),
    titel: "Die Gründung",
    text: `${firma.geschaeftsfuehrer} macht sich als Elektromeister selbstständig. Von Beginn an gilt sein Interesse neuen Technologien und Lösungen mit Zukunft. Nach kurzer Anlaufphase wächst der Betrieb schnell.`,
  },
  {
    jahr: String(firma.gmbhSeit),
    titel: "Aus dem Einzelunternehmen wird die GmbH",
    text: "Weil der Betrieb stetig wächst, wird das Einzelunternehmen in die Mat-Elektrotechnik GmbH umgewandelt.",
  },
  {
    jahr: "2023",
    titel: "Markenpreis ELMAR",
    text: "Beim Markenforum der Elektrobranche wird Mat-Elektrotechnik mit dem Markenpreis ELMAR 2023 in Kategorie 1 ausgezeichnet.",
  },
  {
    jahr: "2024",
    titel: "Zertifiziert nach ISO 9001",
    text: `Im September 2024 wird unser Qualitätsmanagement nach ${firma.zertifikat.norm} zertifiziert. Seitdem prüft es die ${firma.zertifikat.stelle} jedes Jahr.`,
  },
  {
    jahr: "2025",
    titel: "15 Jahre in Germering",
    text: "Die Stadt Germering dankt uns mit einer Urkunde für 15 Jahre Treue zum Standort. Im selben Jahr gewinnt ein Holzhaus, an dem wir mitgebaut haben, den 1.\u00a0Preis „Häuser des Jahres 2025“.",
  },
  {
    jahr: "Heute",
    titel: "Ein Team für alles rund um Strom",
    text: `Wir sind ${firma.mitarbeiter} Mitarbeiter und ${firma.lehrlinge} Auszubildende: Elektromeister, ausgebildete Elektroinstallateure und Elektrohelfer, dazu Kolleginnen und Kollegen für Rechnungswesen und Buchhaltung.`,
  },
];

export const werte = [
  {
    titel: "Tradition und Innovation",
    text: "Neue Technik und traditionelle menschliche Werte gehören bei uns zusammen. Das ist der Kern unserer Arbeit.",
  },
  {
    titel: "Laufend geschult",
    text: "Unser Team arbeitet mit aktuellen Produkten und Anwendungen und wird dafür laufend geschult.",
  },
  {
    titel: "Ihr Anliegen ist unseres",
    text: "Wir behandeln Ihr Anliegen wie unser eigenes: mit Fachkompetenz, persönlichem Einsatz und dem Blick für die Lösung.",
  },
  {
    titel: "Zusammenarbeit über Jahre",
    text: "Uns geht es um zufriedene Kunden und dauerhafte Beziehungen. Einige Kunden sind seit der Gründung dabei.",
  },
];
