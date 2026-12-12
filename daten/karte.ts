/**
 * Dateien und Ausschnitt der Karte des Einzugsgebiets.
 * Geschrieben von werkzeuge/kartendaten-bauen.mjs. Nicht von Hand ändern.
 * Kartendaten: © OpenStreetMap-Mitwirkende, Lizenz ODbL.
 */
export const karte = {
  dateien: {
    "strassen": "/karte/strassen.b32b445b86.bin",
    "gelaende": "/karte/gelaende.3630af3c3a.bin",
    "namen": "/karte/namen.9f41896f49.json"
  },
  /** Sichtbarer Ausschnitt in Grad. */
  ausschnitt: {"sued":47.975,"west":11.19,"nord":48.3,"ost":11.765},
  /** Tag, an dem die Daten von OpenStreetMap geholt wurden. */
  stand: "2026-12-11",
} as const;
