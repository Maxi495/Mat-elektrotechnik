/**
 * Einzugsgebiet. Einzige Stelle für Karte, Ortsliste und strukturierte Daten.
 * Liste: Informationsarchitektur.md, Abschnitt 12 (dort als Vorschlag markiert, bitte von Mat prüfen lassen).
 *
 * lon und lat sind die Ortsmitte laut OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL).
 * Die Karte führt die Strecke vom Betrieb zu dieser Stelle.
 *
 * Seit 12.12.2026 (Wunsch von Maximilian): ganz München und die größeren Orte um München.
 * vorschlag: die größten Orte laut Einwohnerzahl in OpenStreetMap (München 1,5 Mio., Dachau 45.600, Fürstenfeldbruck 34.600,
 * Olching 28.300, Unterschleißheim 26.400, Unterhaching 23.200; Germering ist der Sitz). Sie stehen als Knöpfe unter
 * dem Suchfeld, am Rechner sechs, am Handy die ersten drei. Alle übrigen erst nach "Alle Orte zeigen" (seit 12.12.2026).
 */
export interface Ort {
  name: string;
  bereich: "kern" | "umkreis" | "muenchen" | "umland";
  lon: number;
  lat: number;
  /** Entfernung von Germering. Nicht geliefert. */
  entfernungKm: number | null;
  hinweis?: string;
  /** Knopf unter dem Suchfeld, in dieser Reihenfolge (1 = größter Ort). Am Handy nur 1 bis 3. */
  vorschlag?: number;
}

export const orte: Ort[] = [
  { name: "Germering", bereich: "kern", lon: 11.3614, lat: 48.1374, entfernungKm: 0 },
  { name: "Puchheim", bereich: "umkreis", lon: 11.3526, lat: 48.1705, entfernungKm: null },
  { name: "Eichenau", bereich: "umkreis", lon: 11.3223, lat: 48.1726, entfernungKm: null },
  { name: "Gröbenzell", bereich: "umkreis", lon: 11.3709, lat: 48.1942, entfernungKm: null },
  { name: "Olching", bereich: "umkreis", lon: 11.3279, lat: 48.2078, entfernungKm: null, vorschlag: 4 },
  { name: "Fürstenfeldbruck", bereich: "umkreis", lon: 11.2547, lat: 48.1795, entfernungKm: null, vorschlag: 3 },
  { name: "Gilching", bereich: "umkreis", lon: 11.2922, lat: 48.114, entfernungKm: null },
  { name: "Krailling", bereich: "umkreis", lon: 11.4051, lat: 48.0993, entfernungKm: null },
  { name: "Planegg", bereich: "umkreis", lon: 11.422, lat: 48.1037, entfernungKm: null },
  { name: "Gräfelfing", bereich: "umkreis", lon: 11.43, lat: 48.1212, entfernungKm: null },
  { name: "Gauting", bereich: "umkreis", lon: 11.3803, lat: 48.0668, entfernungKm: null },
  { name: "München", bereich: "muenchen", lon: 11.5754, lat: 48.1371, entfernungKm: null, vorschlag: 1 },
  { name: "Pasing", bereich: "muenchen", lon: 11.4607, lat: 48.1478, entfernungKm: null },
  { name: "Freiham", bereich: "muenchen", lon: 11.4066, lat: 48.1421, entfernungKm: null },
  { name: "Aubing", bereich: "muenchen", lon: 11.4141, lat: 48.1584, entfernungKm: null },
  { name: "Lochhausen", bereich: "muenchen", lon: 11.4058, lat: 48.1802, entfernungKm: null },
  { name: "Laim", bereich: "muenchen", lon: 11.5022, lat: 48.1396, entfernungKm: null },
  { name: "Hadern", bereich: "muenchen", lon: 11.4818, lat: 48.1181, entfernungKm: null },
  { name: "Sendling", bereich: "muenchen", lon: 11.5391, lat: 48.118, entfernungKm: null },
  { name: "Solln", bereich: "muenchen", lon: 11.5181, lat: 48.0766, entfernungKm: null },
  { name: "Neuhausen", bereich: "muenchen", lon: 11.5315, lat: 48.1542, entfernungKm: null },
  { name: "Moosach", bereich: "muenchen", lon: 11.5104, lat: 48.1804, entfernungKm: null },
  { name: "Schwabing", bereich: "muenchen", lon: 11.59, lat: 48.1689, entfernungKm: null },
  { name: "Bogenhausen", bereich: "muenchen", lon: 11.615, lat: 48.1452, entfernungKm: null },
  { name: "Giesing", bereich: "muenchen", lon: 11.5762, lat: 48.1109, entfernungKm: null },
  { name: "Trudering", bereich: "muenchen", lon: 11.6641, lat: 48.1232, entfernungKm: null },
  { name: "Dachau", bereich: "umland", lon: 11.4347, lat: 48.2595, entfernungKm: null, vorschlag: 2 },
  { name: "Karlsfeld", bereich: "umland", lon: 11.4676, lat: 48.2266, entfernungKm: null },
  { name: "Unterschleißheim", bereich: "umland", lon: 11.5703, lat: 48.2731, entfernungKm: null, vorschlag: 5 },
  { name: "Garching", bereich: "umland", lon: 11.651, lat: 48.2514, entfernungKm: null },
  { name: "Ismaning", bereich: "umland", lon: 11.6715, lat: 48.2242, entfernungKm: null },
  { name: "Unterföhring", bereich: "umland", lon: 11.6402, lat: 48.1921, entfernungKm: null },
  { name: "Haar", bereich: "umland", lon: 11.7265, lat: 48.1096, entfernungKm: null },
  { name: "Ottobrunn", bereich: "umland", lon: 11.6648, lat: 48.0648, entfernungKm: null },
  { name: "Unterhaching", bereich: "umland", lon: 11.6102, lat: 48.0662, entfernungKm: null, vorschlag: 6 },
  { name: "Pullach", bereich: "umland", lon: 11.5217, lat: 48.0556, entfernungKm: null },
  { name: "Grünwald", bereich: "umland", lon: 11.5301, lat: 48.0487, entfernungKm: null },
  { name: "Starnberg", bereich: "umland", lon: 11.3411, lat: 48.0, entfernungKm: null },
];

export const kernort = orte.find((o) => o.bereich === "kern")!;
export const umkreis = orte.filter((o) => o.bereich === "umkreis");
export const muenchen = orte.filter((o) => o.bereich === "muenchen");
export const umland = orte.filter((o) => o.bereich === "umland");

/** Orte für die strukturierten Daten (SEO-Optimierung.md, 11.4). */
export const areaServed = ["Germering", "Puchheim", "Gilching", "Fürstenfeldbruck", "München"];
