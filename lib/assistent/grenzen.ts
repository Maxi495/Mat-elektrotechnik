/**
 * KI-Assistent: Grenzen und Datenformen, die Browser und Server teilen.
 * Diese Datei enthält nur Zahlen und Typen und darf deshalb auch im Browser geladen werden.
 */

export const GRENZEN = {
  /** Länge einer Frage in Zeichen. */
  frageZeichen: 600,
  /** Nachrichten je Gespräch, Fragen und Antworten zusammen: zwölf Fragen. */
  nachrichten: 24,
  /** Länge einer Antwort, die der Browser im Verlauf zurückschickt. */
  antwortZeichen: 6000,
  /** Länge des ganzen Verlaufs in Zeichen. */
  gesamtZeichen: 24000,
} as const;

export interface Nachricht {
  rolle: "nutzer" | "assistent";
  text: string;
}

/**
 * Die Antwort kommt als Zeilen im JSON-Format, eine je Ereignis:
 * - text: ein Stück Antwort
 * - ende: fertig, an der Längengrenze gekürzt, oder abgelehnt (dann verwirft der Browser den bisherigen Text)
 * - fehler: "voll" heißt zu viele Fragen in kurzer Zeit, "stoerung" alles andere
 */
export type Ereignis =
  | { a: "text"; t: string }
  | { a: "ende"; grund: "fertig" | "gekuerzt" | "abgelehnt" }
  | { a: "fehler"; art: "voll" | "stoerung" };
