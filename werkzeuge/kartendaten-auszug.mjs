// Schneidet die Rohdaten für die Karte des Einzugsgebiets aus einem OpenStreetMap-Auszug von Geofabrik
// (Format .osm.pbf) und legt sie unter _aufnahme/osm/ ab, im selben Format wie kartendaten-holen.mjs.
// Danach baut kartendaten-bauen.mjs daraus die Dateien der Karte.
//
// Seit 12.12.2026 der übliche Weg: overpass-api.de hat Abfragen von diesem Anschluss gesperrt, und der größere
// Ausschnitt (ganz München) ist für eine einzelne Abfrage ohnehin zu groß.
//
// Aufruf:  node werkzeuge/kartendaten-auszug.mjs _aufnahme/geofabrik/oberbayern-<stand>.osm.pbf
// Den Auszug gibt es unter https://download.geofabrik.de/europe/germany/bayern/oberbayern.html (rund 260 MB).
//
// Das Skript liest das PBF-Format selbst (Protocol Buffers, mit zlib gepackt) und braucht keine weiteren Pakete.
// Daten: © OpenStreetMap-Mitwirkende, Lizenz ODbL (https://www.openstreetmap.org/copyright).
import { mkdirSync, readFileSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inflateSync } from "node:zlib";
import { AUSSCHNITT } from "./kartendaten-holen.mjs";

const quelle = process.argv[2];
if (!quelle) throw new Error("Aufruf: node werkzeuge/kartendaten-auszug.mjs <datei.osm.pbf>");
const ZIEL = join(import.meta.dirname, "..", "_aufnahme", "osm");

/** Knoten werden mit Rand gesammelt, damit Gemeindegrenzen und Wege am Rand des Ausschnitts nicht abreißen. */
const RAND = 0.08;
const imAusschnitt = (lat, lon) => lat >= AUSSCHNITT.sued && lat <= AUSSCHNITT.nord && lon >= AUSSCHNITT.west && lon <= AUSSCHNITT.ost;
const imRand = (lat, lon) =>
  lat >= AUSSCHNITT.sued - RAND && lat <= AUSSCHNITT.nord + RAND && lon >= AUSSCHNITT.west - RAND && lon <= AUSSCHNITT.ost + RAND;

/* ------------------------------------------------------------------ Protocol Buffers lesen */

class Leser {
  constructor(puffer, von = 0, bis = puffer.length) {
    this.b = puffer;
    this.i = von;
    this.ende = bis;
  }
  get fertig() {
    return this.i >= this.ende;
  }
  /** Ganze Zahl ohne Vorzeichen, auch über 32 Bit (bis 2^53 genau). */
  zahl() {
    let w = 0;
    let faktor = 1;
    for (;;) {
      const byte = this.b[this.i++];
      w += (byte & 127) * faktor;
      if (byte < 128) return w;
      faktor *= 128;
    }
  }
  /** Zickzack-Zahl mit Vorzeichen */
  szahl() {
    const w = this.zahl();
    return w % 2 ? -(w + 1) / 2 : w / 2;
  }
  /** Feldkopf: [Nummer, Art] */
  kopf() {
    const k = this.zahl();
    return [Math.floor(k / 8), k % 8];
  }
  stueck() {
    const laenge = this.zahl();
    const von = this.i;
    this.i += laenge;
    return [von, this.i];
  }
  ueberspringe(art) {
    if (art === 0) this.zahl();
    else if (art === 1) this.i += 8;
    else if (art === 2) this.stueck();
    else if (art === 5) this.i += 4;
    else throw new Error(`Unbekannte Feldart ${art}`);
  }
  /** Gepackte Liste von Zahlen */
  liste(zickzack) {
    const [von, bis] = this.stueck();
    const l = new Leser(this.b, von, bis);
    const aus = [];
    while (!l.fertig) aus.push(zickzack ? l.szahl() : l.zahl());
    return aus;
  }
}

const text = (b, [von, bis]) => b.toString("utf8", von, bis);

/** Alle Datenblöcke der Datei, entpackt. Jeder Durchgang packt neu aus, entpackt passt die Datei nicht in den Speicher. */
function* bloecke(datei) {
  let i = 0;
  while (i < datei.length) {
    const kopfLaenge = datei.readUInt32BE(i);
    i += 4;
    const k = new Leser(datei, i, i + kopfLaenge);
    let art = "";
    let groesse = 0;
    while (!k.fertig) {
      const [nr, a] = k.kopf();
      if (nr === 1) art = text(datei, k.stueck());
      else if (nr === 3) groesse = k.zahl();
      else k.ueberspringe(a);
    }
    i += kopfLaenge;
    const blob = new Leser(datei, i, i + groesse);
    i += groesse;
    if (art !== "OSMData") continue;
    let inhalt = null;
    while (!blob.fertig) {
      const [nr, a] = blob.kopf();
      if (nr === 1) inhalt = datei.subarray(...blob.stueck());
      else if (nr === 3) inhalt = inflateSync(datei.subarray(...blob.stueck()));
      else blob.ueberspringe(a);
    }
    if (!inhalt) throw new Error("Block ohne unterstützte Packung");
    yield inhalt;
  }
}

/** Liest einen Datenblock und ruft je Knoten, Weg und Relation die passende Funktion auf. */
function lies(block, { knoten, weg, relation }) {
  const l = new Leser(block);
  const strings = [];
  const gruppen = [];
  let raster = 100;
  let breiteAb = 0;
  let laengeAb = 0;
  while (!l.fertig) {
    const [nr, a] = l.kopf();
    if (nr === 1) {
      const [von, bis] = l.stueck();
      const s = new Leser(block, von, bis);
      while (!s.fertig) {
        const [n2, a2] = s.kopf();
        if (n2 === 1) strings.push(text(block, s.stueck()));
        else s.ueberspringe(a2);
      }
    } else if (nr === 2) gruppen.push(l.stueck());
    else if (nr === 17) raster = l.zahl();
    else if (nr === 19) breiteAb = l.szahl();
    else if (nr === 20) laengeAb = l.szahl();
    else l.ueberspringe(a);
  }
  const grad = (wert, ab) => (ab + raster * wert) * 1e-9;
  const merkmale = (schluessel, werte) => {
    const t = {};
    for (let j = 0; j < schluessel.length; j++) t[strings[schluessel[j]]] = strings[werte[j]];
    return t;
  };

  for (const [von, bis] of gruppen) {
    const g = new Leser(block, von, bis);
    while (!g.fertig) {
      const [nr, a] = g.kopf();
      const [svon, sbis] = a === 2 ? g.stueck() : (g.ueberspringe(a), [0, 0]);
      if (a !== 2) continue;
      const e = new Leser(block, svon, sbis);
      if (nr === 2 && knoten) {
        // Dichte Knoten: Nummern und Lagen als Abstände, Merkmale als eine Liste mit 0 als Trenner
        let ids = [];
        let breiten = [];
        let laengen = [];
        let kv = [];
        while (!e.fertig) {
          const [n2, a2] = e.kopf();
          if (n2 === 1) ids = e.liste(true);
          else if (n2 === 8) breiten = e.liste(true);
          else if (n2 === 9) laengen = e.liste(true);
          else if (n2 === 10) kv = e.liste(false);
          else e.ueberspringe(a2);
        }
        let id = 0;
        let br = 0;
        let la = 0;
        let k = 0;
        for (let j = 0; j < ids.length; j++) {
          id += ids[j];
          br += breiten[j];
          la += laengen[j];
          let tags = null;
          if (kv.length) {
            while (kv[k] !== 0) {
              tags ??= {};
              tags[strings[kv[k]]] = strings[kv[k + 1]];
              k += 2;
            }
            k++;
          }
          knoten(id, grad(br, breiteAb), grad(la, laengeAb), tags);
        }
      } else if (nr === 1 && knoten) {
        let id = 0;
        let br = 0;
        let la = 0;
        let ks = [];
        let vs = [];
        while (!e.fertig) {
          const [n2, a2] = e.kopf();
          if (n2 === 1) id = e.szahl();
          else if (n2 === 2) ks = e.liste(false);
          else if (n2 === 3) vs = e.liste(false);
          else if (n2 === 8) br = e.szahl();
          else if (n2 === 9) la = e.szahl();
          else e.ueberspringe(a2);
        }
        knoten(id, grad(br, breiteAb), grad(la, laengeAb), ks.length ? merkmale(ks, vs) : null);
      } else if (nr === 3 && weg) {
        let id = 0;
        let ks = [];
        let vs = [];
        let refs = [];
        while (!e.fertig) {
          const [n2, a2] = e.kopf();
          if (n2 === 1) id = e.zahl();
          else if (n2 === 2) ks = e.liste(false);
          else if (n2 === 3) vs = e.liste(false);
          else if (n2 === 8) refs = e.liste(true);
          else e.ueberspringe(a2);
        }
        for (let j = 1; j < refs.length; j++) refs[j] += refs[j - 1];
        weg(id, merkmale(ks, vs), refs);
      } else if (nr === 4 && relation) {
        let id = 0;
        let ks = [];
        let vs = [];
        let rollen = [];
        let mitglieder = [];
        let arten = [];
        while (!e.fertig) {
          const [n2, a2] = e.kopf();
          if (n2 === 1) id = e.zahl();
          else if (n2 === 2) ks = e.liste(false);
          else if (n2 === 3) vs = e.liste(false);
          else if (n2 === 8) rollen = e.liste(false);
          else if (n2 === 9) mitglieder = e.liste(true);
          else if (n2 === 10) arten = e.liste(false);
          else e.ueberspringe(a2);
        }
        for (let j = 1; j < mitglieder.length; j++) mitglieder[j] += mitglieder[j - 1];
        relation(
          id,
          merkmale(ks, vs),
          mitglieder.map((ref, j) => ({ type: ["node", "way", "relation"][arten[j]], ref, role: strings[rollen[j]] })),
        );
      }
    }
  }
}

/* ------------------------------------------------------------------ Was gebraucht wird (wie die Abfragen in kartendaten-holen.mjs) */

// Fußgängerzonen (pedestrian) nur für das Straßenverzeichnis, siehe kartendaten-bauen.mjs
const STRASSEN = /^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|unclassified|residential|living_street|pedestrian)$/;
const ORTE = /^(city|town|village|suburb|quarter|neighbourhood|hamlet)$/;
const istStrasse = (t) => STRASSEN.test(t.highway ?? "");
const istFlaeche = (t) => t.natural === "water" || t.landuse === "forest" || t.natural === "wood";
const istSiedlung = (t) => /^(residential|commercial|industrial|retail)$/.test(t.landuse ?? "");
const istLinie = (t) => (t.railway === "rail" && !t.service) || /^(river|canal)$/.test(t.waterway ?? "");
const istGrenze = (t) => t.boundary === "administrative" && /^(6|8|9|10)$/.test(t.admin_level ?? "");

/* ------------------------------------------------------------------ Ablauf */

console.log(`Lese ${quelle} …`);
const datei = readFileSync(quelle);

// 1. Knoten im Ausschnitt mit Rand. Die Nummern kommen aufsteigend, daher genügt später eine binäre Suche.
let kIds = new Float64Array(1 << 22);
let kBreite = new Float64Array(1 << 22);
let kLaenge = new Float64Array(1 << 22);
let kAnzahl = 0;
const orte = [];
for (const block of bloecke(datei)) {
  lies(block, {
    knoten(id, lat, lon, tags) {
      if (!imRand(lat, lon)) return;
      if (kAnzahl === kIds.length) {
        const wachse = (alt) => {
          const neu = new Float64Array(alt.length * 2);
          neu.set(alt);
          return neu;
        };
        kIds = wachse(kIds);
        kBreite = wachse(kBreite);
        kLaenge = wachse(kLaenge);
      }
      if (kAnzahl && id <= kIds[kAnzahl - 1]) throw new Error("Knoten nicht aufsteigend sortiert");
      kIds[kAnzahl] = id;
      kBreite[kAnzahl] = Math.round(lat * 1e7) / 1e7;
      kLaenge[kAnzahl] = Math.round(lon * 1e7) / 1e7;
      kAnzahl++;
      if (tags && ORTE.test(tags.place ?? "") && imAusschnitt(lat, lon)) orte.push({ type: "node", id, lat: kBreite[kAnzahl - 1], lon: kLaenge[kAnzahl - 1], tags });
    },
  });
}
console.log(`Knoten im Ausschnitt mit Rand: ${kAnzahl}, Orte: ${orte.length}`);
const lage = (id) => {
  let a = 0;
  let b = kAnzahl - 1;
  while (a <= b) {
    const m = (a + b) >> 1;
    const w = kIds[m];
    if (w === id) return { lat: kBreite[m], lon: kLaenge[m] };
    if (w < id) a = m + 1;
    else b = m - 1;
  }
  return null;
};

// 2. Relationen: Grenzen, Wasser, Wald und Siedlung. Ihre Wege werden im nächsten Schritt mitgelesen.
const relationen = [];
const mitgliedsWege = new Set();
for (const block of bloecke(datei)) {
  lies(block, {
    relation(id, tags, members) {
      if (!(istGrenze(tags) || ((tags.type === "multipolygon" || tags.type === "boundary") && (istFlaeche(tags) || istSiedlung(tags))))) return;
      relationen.push({ type: "relation", id, tags, members });
      for (const m of members) if (m.type === "way") mitgliedsWege.add(m.ref);
    },
  });
}

// 3. Wege mit Verlauf. Knoten außerhalb des Rands fallen weg.
const wege = { strassen: [], flaechen: [], siedlung: [], linien: [] };
const verlaufVon = new Map();
for (const block of bloecke(datei)) {
  lies(block, {
    weg(id, tags, refs) {
      const gesucht = istStrasse(tags) || istFlaeche(tags) || istSiedlung(tags) || istLinie(tags);
      if (!gesucht && !mitgliedsWege.has(id)) return;
      const nodes = [];
      const geometry = [];
      let drin = false;
      for (const ref of refs) {
        const p = lage(ref);
        if (!p) continue;
        nodes.push(ref);
        geometry.push(p);
        drin ||= imAusschnitt(p.lat, p.lon);
      }
      if (geometry.length < 2) return;
      if (mitgliedsWege.has(id)) verlaufVon.set(id, geometry);
      if (!drin) return;
      const w = { type: "way", id, nodes, geometry, tags };
      if (istStrasse(tags)) wege.strassen.push(w);
      if (istFlaeche(tags)) wege.flaechen.push(w);
      if (istSiedlung(tags)) wege.siedlung.push(w);
      if (istLinie(tags)) wege.linien.push(w);
    },
  });
}

// Relationen mit Verlauf ihrer Wege, nur solche, die in den Ausschnitt reichen
const mitVerlauf = relationen
  .map((r) => ({
    ...r,
    members: r.members.filter((m) => m.type === "way" && verlaufVon.has(m.ref)).map((m) => ({ ...m, geometry: verlaufVon.get(m.ref) })),
  }))
  .filter((r) => r.members.some((m) => m.geometry.some((p) => imAusschnitt(p.lat, p.lon))));

/* ------------------------------------------------------------------ Schreiben */

mkdirSync(ZIEL, { recursive: true });
const dateien = {
  strassen: wege.strassen,
  orte,
  grenzen: mitVerlauf.filter((r) => istGrenze(r.tags)),
  flaechen: [...wege.flaechen, ...mitVerlauf.filter((r) => istFlaeche(r.tags))],
  siedlung: [...wege.siedlung, ...mitVerlauf.filter((r) => istSiedlung(r.tags))],
  linien: wege.linien,
};
// Stand der Daten: Tag des Auszugs laut Dateiname (oberbayern-261211.osm.pbf), sonst heute
const tag = /-(\d{2})(\d{2})(\d{2})\.osm\.pbf$/.exec(quelle);
const stand = tag ? new Date(`20${tag[1]}-${tag[2]}-${tag[3]}T12:00:00Z`) : new Date();
for (const [name, elements] of Object.entries(dateien)) {
  const ziel = join(ZIEL, `${name}.json`);
  const inhalt = JSON.stringify({ elements });
  writeFileSync(ziel, inhalt);
  // kartendaten-bauen.mjs liest den Stand der Daten am Änderungsdatum von strassen.json ab
  utimesSync(ziel, stand, stand);
  console.log(`${name}: ${elements.length} Elemente, ${(inhalt.length / 1e6).toFixed(1)} MB`);
}
