// Holt die Rohdaten für die Karte des Einzugsgebiets von OpenStreetMap (Overpass-Schnittstelle)
// und legt sie unter _aufnahme/osm/ ab. Der Ordner steht in .gitignore.
//
// Aufruf:  node werkzeuge/kartendaten-holen.mjs [name ...]
// Ohne Namen werden alle Abfragen geholt, die noch nicht im Ordner liegen. Mit Namen wird neu geholt.
//
// Daten: © OpenStreetMap-Mitwirkende, Lizenz ODbL (https://www.openstreetmap.org/copyright).
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Ausschnitt: Süd, West, Nord, Ost. Seit 12.12.2026 ganz München und die größeren Orte rundherum
 * (Dachau, Unterschleißheim, Garching, Haar, Ottobrunn, Starnberg …) mit rund 2 km Rand.
 * Vorher (26.11.2026): { sued: 48.04, west: 11.19, nord: 48.235, ost: 11.51 }, nur Germering und der Münchner Westen.
 */
export const AUSSCHNITT = { sued: 47.975, west: 11.19, nord: 48.3, ost: 11.765 };

const STRASSEN =
  "motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|unclassified|residential|living_street|pedestrian";

/** Jede Abfrage als Funktion des Kastens B ("süd,west,nord,ost"). */
export const ABFRAGEN = {
  // Fahrbare Straßen mit Knotennummern (für die Kreuzungen) und Verlauf
  strassen: (B) => `way["highway"~"^(${STRASSEN})$"](${B}); out body geom qt;`,
  // Ortsnamen für Beschriftung und Zielpunkte
  orte: (B) => `node["place"~"^(city|town|village|suburb|quarter|neighbourhood|hamlet)$"](${B}); out body qt;`,
  // Gemeinden und Münchner Stadtbezirke, damit jede Straße ihren Ort bekommt
  grenzen: (B) => `relation["boundary"="administrative"]["admin_level"~"^(6|8|9|10)$"](${B}); out body geom qt;`,
  // Wasser und Wald als Flächen
  flaechen: (B) => `(way["natural"="water"](${B}); relation["natural"="water"](${B}); way["landuse"="forest"](${B}); relation["landuse"="forest"](${B}); way["natural"="wood"](${B}); relation["natural"="wood"](${B});); out body geom qt;`,
  // Bebaute Flächen: Wohnen, Gewerbe, Industrie, Handel
  siedlung: (B) => `(way["landuse"~"^(residential|commercial|industrial|retail)$"](${B}); relation["landuse"~"^(residential|commercial|industrial|retail)$"](${B});); out body geom qt;`,
  // Bahnstrecken und Flüsse als Linien
  linien: (B) => `(way["railway"="rail"]["service"!~"."](${B}); way["waterway"~"^(river|canal)$"](${B});); out body geom qt;`,
};

/**
 * Große Abfragen in Kacheln teilen (Spalten × Zeilen). Seit dem größeren Ausschnitt vom 12.12.2026 bricht
 * der Server die Straßen in einem Stück ab. Wege an Kachelgrenzen kommen doppelt und werden zusammengelegt.
 */
const KACHELN = { strassen: [4, 3], flaechen: [2, 2], siedlung: [2, 2] };

const SERVER = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
const ZIEL = join(import.meta.dirname, "..", "_aufnahme", "osm");

async function holeKasten(name, B) {
  // Fertige Kacheln liegen im Zwischenordner, ein Abbruch fängt nicht von vorn an
  const zwischen = join(ZIEL, "_kacheln", `${name}_${B}.json`);
  if (existsSync(zwischen)) return JSON.parse(readFileSync(zwischen, "utf8")).elements;
  // Der Server ist oft kurz überlastet (502, 504, 429): mehrmals mit Pause versuchen
  for (const pause of [0, 20, 60, 120]) {
    if (pause) {
      console.log(`  ${pause} s Pause, dann neuer Versuch`);
      await new Promise((r) => setTimeout(r, pause * 1000));
    }
    const elemente = await versuche(name, B);
    if (elemente) {
      mkdirSync(join(ZIEL, "_kacheln"), { recursive: true });
      writeFileSync(zwischen, JSON.stringify({ elements: elemente }));
      return elemente;
    }
  }
  throw new Error(`${name}: kein Server hat geantwortet`);
}

async function versuche(name, B) {
  const abfrage = `[out:json][timeout:240];${ABFRAGEN[name](B)}`;
  for (const server of SERVER) {
    try {
      const antwort = await fetch(server, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "kartendaten-skript/1.0" },
        body: "data=" + encodeURIComponent(abfrage),
      });
      if (!antwort.ok) throw new Error(`${antwort.status} ${antwort.statusText}`);
      const text = await antwort.text();
      const daten = JSON.parse(text);
      console.log(`${name} ${B}: ${daten.elements.length} Elemente, ${(text.length / 1e6).toFixed(1)} MB (${new URL(server).host})`);
      return daten.elements;
    } catch (fehler) {
      console.log(`${name}: ${new URL(server).host} antwortet nicht (${fehler.message})`);
    }
  }
  return null;
}

async function hole(name) {
  const [spalten, zeilen] = KACHELN[name] ?? [1, 1];
  const { sued, west, nord, ost } = AUSSCHNITT;
  const gesehen = new Map();
  for (let z = 0; z < zeilen; z++) {
    for (let sp = 0; sp < spalten; sp++) {
      const s = sued + ((nord - sued) * z) / zeilen;
      const n = sued + ((nord - sued) * (z + 1)) / zeilen;
      const w = west + ((ost - west) * sp) / spalten;
      const o = west + ((ost - west) * (sp + 1)) / spalten;
      const kasten = [s, w, n, o].map((x) => x.toFixed(4)).join(",");
      for (const e of await holeKasten(name, kasten)) gesehen.set(`${e.type}/${e.id}`, e);
      if (spalten * zeilen > 1) await new Promise((r) => setTimeout(r, 3000)); // den Server schonen
    }
  }
  const elements = [...gesehen.values()];
  const text = JSON.stringify({ elements });
  writeFileSync(join(ZIEL, `${name}.json`), text);
  rmSync(join(ZIEL, "_kacheln"), { recursive: true, force: true });
  console.log(`${name}: ${elements.length} Elemente, ${(text.length / 1e6).toFixed(1)} MB`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync(ZIEL, { recursive: true });
  const gewuenscht = process.argv.slice(2);
  const namen = gewuenscht.length ? gewuenscht : Object.keys(ABFRAGEN).filter((n) => !existsSync(join(ZIEL, `${n}.json`)));
  for (const name of namen) {
    if (!ABFRAGEN[name]) throw new Error(`Unbekannte Abfrage: ${name}`);
    await hole(name);
    await new Promise((r) => setTimeout(r, 2000)); // den Server schonen
  }
}
