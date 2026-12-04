/**
 * Ziel des Knopfs "Anfrage stellen": die eigene Anfrage-Seite.
 * Von einer Leistungsseite aus ist die Leistung dort schon gewählt.
 * (Informationsarchitektur.md, 5.1 sah das Formular auf der Seite selbst vor. Seit 29.11.2026 steht es auf /anfrage.)
 * Auf der Anfrage-Seite selbst führt der Knopf zum Formular derselben Seite: Ein Seitenwechsel würde eine
 * angefangene Anfrage leeren. Dasselbe gilt seit 05.12.2026 für /kontakt, das mit demselben Formular beginnt
 * (nicht für /kontakt/danke, dort gibt es kein Formular).
 */
export function anfrageZiel(pfad: string): string {
  if (/^\/anfrage(\/|$)/.test(pfad) || pfad === "/kontakt") return "#anfrage";
  const leistung = /^\/leistungen\/([a-z0-9-]+)$/.exec(pfad);
  return leistung ? `/anfrage/${leistung[1]}` : "/anfrage";
}

/** Menüpunkt gilt als aktiv, wenn die Seite darunter liegt. */
export function istAktiv(pfad: string, ziel: string): boolean {
  if (ziel === "/") return pfad === "/";
  return pfad === ziel || pfad.startsWith(`${ziel}/`);
}
