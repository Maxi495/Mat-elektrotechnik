import { leistungen } from "@/daten/leistungen";
import { firma } from "@/daten/firma";
import { assistentAktiv } from "@/lib/assistent/schalter";
import { Zeichen } from "./Zeichen";
import { KopfInnen, type MenueLeistung } from "./KopfInnen";

/**
 * Kopfzeile (Design.md, 9.1; Informationsarchitektur.md, 5.1 und 5.2).
 * Weiß auf jeder Seite, damit das Logo auf Weiß steht. Ausnahme seit 10.12.2026: Auf der Startseite ist sie über dem
 * Video durchsichtig, mit hellem Logo, bis man rollt. Auf der Photovoltaik-Seite steht das Logo "mat PV-Systems".
 * Die Leistungen kommen aus der Datendatei. An den Teil im Browser gehen nur die Angaben, die das Menü braucht.
 */
export const hauptpunkte = [
  { name: "Referenzen", pfad: "/referenzen" },
  { name: "News", pfad: "/news" },
  { name: "Über uns", pfad: "/unternehmen" },
  { name: "Karriere", pfad: "/karriere" },
  { name: "Kontakt", pfad: "/kontakt" },
] as const;

export function Kopfzeile() {
  const menue: MenueLeistung[] = leistungen.map((l) => ({
    id: l.id,
    name: l.name,
    pfad: l.pfad,
    zeile: l.zeile,
    zeichen: <Zeichen name={l.zeichen} />,
    bild: l.reihenBild,
    marke: l.marke,
  }));

  return (
    <KopfInnen
      leistungen={menue}
      // Der Menüpunkt zum KI-Assistenten steht nur da, wenn es den Assistenten gibt.
      hauptpunkte={[...hauptpunkte, ...(assistentAktiv ? [{ name: "KI-Assistent", pfad: "/fragen" }] : [])]}
      telefon={firma.telefon}
      firmenname={firma.kurzname}
    />
  );
}
