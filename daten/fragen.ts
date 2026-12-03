import { firma, offen } from "./firma";

/**
 * Drei Fragen zur Anfrage. Einzige Stelle für die Kontaktseite und für das Wissen des KI-Assistenten
 * (lib/assistent/wissen.ts).
 */
export const fragenZurAnfrage = [
  {
    frage: "Wie schnell melden Sie sich?",
    antwort: `Wir melden uns bei Ihnen, sobald wir Ihre Anfrage gelesen haben. ${offen("übliche Rückmeldezeit")} Wenn es eilt, rufen Sie uns an: ${firma.telefon.anzeige}.`,
  },
  {
    frage: "Was sollte in der Anfrage stehen?",
    antwort:
      "Worum es geht, wo das Objekt liegt und wie wir Sie erreichen. Fotos helfen bei der ersten Einschätzung, zum Beispiel vom Zählerschrank.",
  },
  {
    frage: "Kostet die Beratung etwas?",
    antwort: "Nein. Die Beratung ist kostenlos.",
  },
];
