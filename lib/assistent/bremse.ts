/**
 * KI-Assistent: einfache Bremse gegen Dauerfeuer.
 *
 * Zählt Fragen je Absender im Arbeitsspeicher. Auf Vercel laufen mehrere Instanzen nebeneinander und
 * jede zählt für sich: Die Bremse hält einzelne Vielfrager auf, sie ist keine harte Kostengrenze.
 * Die harte Grenze ist die Ausgabengrenze für den Schlüssel in der Claude Console (README, "Assistent").
 */

const MINUTE = 60_000;
const STUNDE = 60 * MINUTE;

/** Je Absender: acht Fragen in der Minute, vierzig in der Stunde. */
const JE_MINUTE = 8;
const JE_STUNDE = 40;
/** Alle Absender zusammen, je Instanz. */
const ALLE_JE_MINUTE = 60;

const zugriffe = new Map<string, number[]>();
let alle: number[] = [];

export function frageErlaubt(absender: string, jetzt: number = Date.now()): boolean {
  alle = alle.filter((t) => jetzt - t < MINUTE);
  if (alle.length >= ALLE_JE_MINUTE) return false;

  const bisher = (zugriffe.get(absender) ?? []).filter((t) => jetzt - t < STUNDE);
  const letzteMinute = bisher.filter((t) => jetzt - t < MINUTE).length;
  if (letzteMinute >= JE_MINUTE || bisher.length >= JE_STUNDE) {
    zugriffe.set(absender, bisher);
    return false;
  }

  bisher.push(jetzt);
  zugriffe.set(absender, bisher);
  alle.push(jetzt);

  // Der Speicher wächst nicht unbegrenzt: Wer eine Stunde nichts gefragt hat, fällt heraus.
  if (zugriffe.size > 2000) {
    for (const [wer, zeiten] of zugriffe) {
      if (zeiten.every((t) => jetzt - t >= STUNDE)) zugriffe.delete(wer);
    }
    if (zugriffe.size > 2000) zugriffe.clear();
  }
  return true;
}
