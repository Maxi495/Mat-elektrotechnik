import type { StaticImageData } from "next/image";
import type { LeistungId } from "./adressen";
import type { Gruppe } from "./leistungen";

// Symbolfotos von Unsplash (seit 12.12.2026, Wunsch von Maximilian: größeres Eigenheim, Gebäude statt Innenräume).
// Kennungen in der README unter "Fotos". Nie als Referenz verwenden.
import eigenheim from "@/bilder/symbol-eigenheim-glasgiebel.webp";
import buerogebaeude from "@/bilder/symbol-buerogebaeude-abend.webp";
import wohnanlage from "@/bilder/symbol-wohnanlage-innenhof.webp";

/**
 * Für wen wir arbeiten (Informationsarchitektur.md, 7.1, Abschnitt 4):
 * drei gleich große Karten, jede mit drei typischen Aufgaben und Links zu den passenden Leistungen.
 */
export interface Zielgruppe {
  id: Gruppe;
  titel: string;
  satz: string;
  bild: StaticImageData;
  bildAlt: string;
  /** Bildausschnitt (object-position), wenn das Motiv nicht in der Mitte liegt */
  bildLage?: string;
  aufgaben: { text: string; leistung: LeistungId }[];
}

export const zielgruppen: Zielgruppe[] = [
  {
    id: "privat",
    titel: "Privatkunden",
    satz: "Für Haus und Wohnung, vom Neubau bis zur Sanierung.",
    bild: eigenheim,
    bildAlt: "Modernes Einfamilienhaus mit Satteldach und großer Glasfront, davor ein Garten mit beleuchteten Wegen",
    bildLage: "center 30%",
    aufgaben: [
      { text: "Wallbox in Garage oder Carport", leistung: "wallbox" },
      { text: "Zählerschrank erneuern", leistung: "verteilerbau" },
      { text: "Strom vom eigenen Dach", leistung: "photovoltaik" },
    ],
  },
  {
    id: "gewerbe",
    titel: "Gewerbe",
    satz: "Für Büro, Praxis, Werkstatt und Produktionshalle.",
    bild: buerogebaeude,
    bildAlt: "Mehrstöckiges Bürogebäude in der Abenddämmerung, im Erdgeschoss brennt Licht",
    aufgaben: [
      { text: "Anlagen und Geräte prüfen lassen", leistung: "pruefung" },
      { text: "Netzwerk für Büro und Praxis", leistung: "netzwerktechnik" },
      { text: "Betriebsinstallation planen und bauen", leistung: "elektroinstallation" },
    ],
  },
  {
    id: "hausverwaltung",
    titel: "Hausverwaltungen",
    satz: "Für Wohnanlagen, Tiefgaragen und Gemeinschaftsanlagen.",
    bild: wohnanlage,
    bildAlt: "Moderne Wohnanlage mit Balkonen und begrüntem Innenhof",
    aufgaben: [
      { text: "Blitzschutz prüfen und warten", leistung: "blitzschutz" },
      { text: "Ladepunkte in der Tiefgarage", leistung: "wallbox" },
      { text: "Empfangsanlage für alle Wohnungen", leistung: "antennentechnik" },
    ],
  },
];
