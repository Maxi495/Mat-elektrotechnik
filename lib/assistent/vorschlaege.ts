import { leistungen } from "@/daten/leistungen";

/**
 * KI-Assistent: Fragen zum Antippen, solange das Gespräch leer ist.
 * Auf einer Leistungsseite sind es die ersten drei häufigen Fragen dieser Leistung, also Fragen,
 * auf die das Wissen eine Antwort hat. "*" gilt für alle übrigen Seiten.
 */
export const assistentVorschlaege: Record<string, string[]> = {
  "*": ["Welche Leistungen bieten Sie an?", "In welchen Orten arbeiten Sie?", "Wie läuft eine Anfrage ab?"],
  "/karriere": ["Welche Stellen sind offen?", "Was bieten Sie Ihren Mitarbeitern?", "Wie bewerbe ich mich?"],
  ...Object.fromEntries(
    leistungen.flatMap((l) => {
      const fragen = l.fragen.slice(0, 3).map((f) => f.frage);
      return [
        [l.pfad, fragen],
        [`/anfrage/${l.slug}`, fragen],
      ];
    }),
  ),
};
