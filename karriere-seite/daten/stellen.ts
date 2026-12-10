/**
 * Offene Stellen.
 * Übernommen aus daten/stellen.ts der Hauptseite (Stand 10.12.2026). Die Inhalte stammen aus den
 * Stellenanzeigen der bisherigen Webseite. Gehalt, Arbeitszeit und Ansprechperson nennt sie nicht.
 */
export interface Stelle {
  id: string;
  titel: string;
  art: "Fachkraft" | "Meister" | "Ausbildung" | "Büro";
  kurz: string;
  einleitung: string;
  aufgaben: string[];
  anforderungen: string[];
  angebot: string[];
  offen: boolean;
}

export const stellen: Stelle[] = [
  {
    id: "elektroinstallateur",
    titel: "Elektroinstallateur (m/w/d)",
    art: "Fachkraft",
    kurz: "Installation, Kundendienst und Beleuchtung bei Privat- und Gewerbekunden.",
    einleitung:
      "Sie installieren, warten und reparieren elektrische Anlagen bei unseren Kunden im Raum München und beraten sie vor Ort.",
    aufgaben: [
      "Elektroinstallation, Sicherheits- und Kommunikationstechnik",
      "Wartung, Instandsetzung und Kundendienst mit Fehlersuche und Reparaturen",
      "Austausch und Erneuerung von Beleuchtung",
      "Beratung der Kunden",
      "Termin-, Einsatz- und Materialplanung",
      "Dokumentation für die Abrechnung (Regienachweise)",
    ],
    anforderungen: [
      "Ausbildung als Elektroniker für Energie- und Gebäudetechnik oder vergleichbar",
      "Mehrjährige Erfahrung mit Stark- und Schwachstromanlagen",
      "Gute Deutschkenntnisse",
      "Selbstständige, zuverlässige und kundenorientierte Arbeitsweise",
      "Führerschein Klasse B",
    ],
    angebot: [
      "Überdurchschnittliche Vergütung",
      "Betreuung durch Obermonteur oder Projektleiter",
      "Weiterentwicklung bis zum Kundendienst-Obermonteur",
      "Arbeitskleidung, Werkzeug, Maschinen und Fahrzeug werden gestellt",
      "Gutes Betriebsklima",
    ],
    offen: true,
  },
  {
    id: "projektleiter",
    titel: "Projektleiter / Elektromeister (m/w/d)",
    art: "Meister",
    kurz: "Projekte vom Angebot bis zur Abnahme führen, mit eigenem Team.",
    einleitung:
      "Elektrotechnik auf höchster Stufe: Sie führen Projekte vom Angebot bis zur Abnahme und leiten Ihr Team.",
    aufgaben: [
      "Projekte planen und steuern, Material einkaufen, Personal einteilen",
      "Schriftverkehr nach VOB, Besprechungen mit Bauherrenvertretern und Gewerken",
      "Montage-, Werk- und Bestandspläne erstellen",
      "Aufmaße prüfen, Abschlags- und Schlussrechnungen vorbereiten",
      "Budget und Qualität überwachen",
      "Mitarbeiter und Subunternehmer koordinieren",
      "Nachtragsangebote erstellen, Kunden gewinnen und betreuen",
      "Team führen, Ausbildung unterstützen, Abläufe verbessern",
    ],
    anforderungen: [
      "Elektromeister oder vergleichbare Qualifikation",
      "Idealerweise Erfahrung als Bau- oder Projektleiter größerer Vorhaben",
      "Mehrjährige Erfahrung als Obermonteur",
      "Kenntnisse in Gebäude- und Energietechnik, Normen und VOB/B",
      "Führungserfahrung und Durchsetzungsvermögen",
      "Führerschein Klasse B",
    ],
    angebot: [
      "Führungsaufgabe mit Eigenverantwortung",
      "Attraktive Vergütung",
      "Unbefristeter Vertrag",
      "Fortbildung",
      "Sehr gute Aufstiegsmöglichkeiten",
    ],
    offen: true,
  },
  {
    id: "ausbildung",
    titel: "Ausbildung zum Elektroniker für Energie- und Gebäudetechnik (m/w/d)",
    art: "Ausbildung",
    kurz: "Handwerk lernen im kollegialen Team, mit moderner Ausrüstung und Aufstiegschancen.",
    einleitung:
      "In der Ausbildung lernen Sie das Handwerk von Grund auf, direkt auf Baustellen und an der Seite erfahrener Monteure.",
    aufgaben: [
      "Handwerkliche Tätigkeiten nach der Ausbildungsordnung",
      "Mitarbeit auf Baustellen und im Kundendienst",
    ],
    anforderungen: [
      "Qualifizierender Mittelschulabschluss oder höher",
      "Interesse am Handwerk",
      "Zuverlässig, teamfähig, belastbar und ehrgeizig",
      "Interesse an Weiterbildung",
    ],
    angebot: [
      "Ausbildungsvergütung nach Tarif",
      "Aufstiegschancen",
      "Moderne Ausrüstung",
      "Schulungsangebot",
      "Kollegiale Unternehmenskultur",
    ],
    offen: true,
  },
  {
    // Vierte Stelle, Wunsch des Auftraggebers vom 10.12.2026. [OFFEN: Aufgaben, Anforderungen und Angebot vom Betrieb]
    id: "buero",
    titel: "Sachbearbeiter, Buchhalter oder Backoffice (m/w/d)",
    art: "Büro",
    kurz: "Verstärkung für unser Büro in Germering.",
    einleitung: "",
    aufgaben: [],
    anforderungen: [],
    angebot: [],
    offen: true,
  },
];

export const offeneStellen = stellen.filter((s) => s.offen);

/** Zahl als Wort für Überschriften, wie auf der Hauptseite ("Drei offene Stellen"). */
export function zahlwort(n: number): string {
  const woerter = ["Keine", "Eine", "Zwei", "Drei", "Vier", "Fünf", "Sechs", "Sieben", "Acht", "Neun"];
  return woerter[n] ?? String(n);
}
