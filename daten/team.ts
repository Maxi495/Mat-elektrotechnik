import type { StaticImageData } from "next/image";

import geschaeftsfuehrer from "@/bilder/team/miodrag-manojlovic.webp";
import assistenz from "@/bilder/team/assistenz.webp";
import projektmanagement from "@/bilder/team/projektmanagement.webp";
import obermonteur1 from "@/bilder/team/obermonteur-1.webp";
import obermonteur2 from "@/bilder/team/obermonteur-2.webp";
import monteur1 from "@/bilder/team/monteur-1.webp";
import monteur2 from "@/bilder/team/monteur-2.webp";
import monteur3 from "@/bilder/team/monteur-3.webp";
import monteur4 from "@/bilder/team/monteur-4.webp";
import monteur5 from "@/bilder/team/monteur-5.webp";
import auszubildender1 from "@/bilder/team/auszubildender-1.webp";
import auszubildender2 from "@/bilder/team/auszubildender-2.webp";
import auszubildender3 from "@/bilder/team/auszubildender-3.webp";

/**
 * Team. Einzige Stelle für die Fotos auf "Über uns" und das Wissen des KI-Assistenten.
 * Funktionen: Kontext.md, Abschnitt 4.3 (Stand der bisherigen Webseite).
 *
 * Seit 10.12.2026 ohne Namen (Verbesserungsliste vom 07.12.2026): Wegen Headhuntern steht bei den Mitarbeitern
 * nur die Funktion, auch in Bilddatei und Alternativtext. Nur der Geschäftsführer steht mit Namen da.
 * Die Teamgröße steht in daten/firma.ts, nicht hier: Es gibt mehr Mitarbeiter als Fotos.
 */
export interface Teammitglied {
  /** Nur beim Geschäftsführer. */
  name?: string;
  funktion: string;
  bild: StaticImageData;
}

export const team: Teammitglied[] = [
  { name: "Miodrag Manojlovic", funktion: "Geschäftsführer, Elektromeister", bild: geschaeftsfuehrer },
  { funktion: "Assistenz der Geschäftsführung", bild: assistenz },
  { funktion: "Projektmanagerin", bild: projektmanagement },
  { funktion: "Obermonteur", bild: obermonteur1 },
  { funktion: "Obermonteur", bild: obermonteur2 },
  { funktion: "Monteur", bild: monteur1 },
  { funktion: "Monteur", bild: monteur2 },
  { funktion: "Monteur", bild: monteur3 },
  { funktion: "Monteur", bild: monteur4 },
  { funktion: "Monteur", bild: monteur5 },
  { funktion: "Auszubildender", bild: auszubildender1 },
  { funktion: "Auszubildender", bild: auszubildender2 },
  { funktion: "Auszubildender", bild: auszubildender3 },
];
