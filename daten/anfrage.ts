import type { LeistungId } from "./adressen";
import type { Gruppe, ZeichenName } from "./leistungen";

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

/**
 * Schritt 2 der Anfrage in drei Schritten (Kontakt und /anfrage, seit 04.12.2026): Erst wählt man einen
 * Bereich, dann klappen darunter die Leistungen dieses Bereichs auf. Jede der neun Leistungen steht in genau
 * einem Bereich. Der Bereich selbst wird nicht mitgeschickt, nur die Leistungen.
 * `vorschau`: kurze Zeile unter dem Namen des Bereichs, damit man vor dem Aufklappen sieht, was darin ist.
 */
export const anfrageBereiche: {
  id: string;
  name: string;
  vorschau: string;
  zeichen: ZeichenName;
  leistungen: LeistungId[];
}[] = [
  {
    id: "haus",
    name: "Strom im Haus",
    vorschau: "Elektroinstallation, Smart Home",
    zeichen: "steckdose",
    leistungen: ["elektroinstallation", "smart-home"],
  },
  {
    id: "energie",
    name: "Energie & Laden",
    vorschau: "Photovoltaik, Wallbox, Zählerschrank",
    zeichen: "solarzelle",
    leistungen: ["photovoltaik", "wallbox", "verteilerbau"],
  },
  {
    id: "sicherheit",
    name: "Sicherheit & Prüfung",
    vorschau: "Blitzschutz, Anlagenprüfung",
    zeichen: "messgeraet",
    leistungen: ["blitzschutz", "pruefung"],
  },
  {
    id: "netz",
    name: "Netz & Empfang",
    vorschau: "Netzwerk, SAT und Antenne",
    zeichen: "datendose",
    leistungen: ["netzwerktechnik", "antennentechnik"],
  },
];
