import type { Gruppe } from "./leistungen";

/**
 * Auswahlen im Anfrageformular. Formular (bausteine/Anfrageformular.tsx) und Versand (app/aktionen.ts) lesen von hier.
 * Beide Angaben sind freiwillig.
 */

/** "Wer fragt an?": die drei Kundengruppen der Seite (daten/zielgruppen.ts), hier in der Einzahl. */
export const anfrageGruppen: Record<Gruppe, string> = {
  privat: "Privatkunde",
  gewerbe: "Gewerbe",
  hausverwaltung: "Hausverwaltung",
};

/** Bei diesen Gruppen fragt das Formular zusätzlich nach der Firma. */
export const gruppenMitFirma: Gruppe[] = ["gewerbe", "hausverwaltung"];

/**
 * "Wann erreichen wir Sie am besten?": erscheint, sobald eine Telefonnummer dasteht.
 * Eine Angabe des Kunden für den Betrieb, keine Zusage des Betriebs.
 */
export const rueckrufzeiten = {
  vormittags: { name: "Vormittags", inDerNachricht: "am besten vormittags" },
  nachmittags: { name: "Nachmittags", inDerNachricht: "am besten nachmittags" },
  egal: { name: "Egal", inDerNachricht: "Uhrzeit egal" },
} as const;

export type Rueckrufzeit = keyof typeof rueckrufzeiten;
