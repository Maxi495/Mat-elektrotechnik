import { CatmullRomCurve3, MathUtils, Vector3 } from "three";
import { M } from "./haus";
import type { Flug, Halt } from "./kamera";
import { DRAUSSEN, WEGNETZ, WEGPUNKTE, type P, type Wegpunkt } from "./orte";

/**
 * Plant Kameraflüge von dort, wo die Kamera gerade steht, zu einer Leistung.
 *
 * Der Weg: Sieht die Kamera ihr Ziel schon, fliegt sie geradewegs hin. Von draußen ins Haus sucht der Plan den
 * kürzesten Weg durch die Türen (Wegpunkte aus orte.ts) und lässt jeden Wegpunkt weg, an dem sie nicht abbiegen
 * muss. Draußen fliegt sie im Bogen um das Haus. Steht sie im Haus und sieht ihr Ziel nicht (anderer Raum,
 * anderes Geschoss, draußen), blendet die Szene über und die Kamera fährt nur das letzte Stück.
 *
 * Das Tempo: Jeder Flug fährt weich an und bremst weich ab. Im Haus geht die Kamera im Schritttempo und wird
 * in Kurven langsamer, draußen fliegt sie zügig.
 *
 * Der Blick: Im Haus schwenkt er auf dem kürzesten Weg von der alten zur neuen Richtung. Draußen bleibt er
 * am Haus und geht beim Anflug auf die Tür, durch die es hineingeht. Der Blick springt nie.
 */

const MITTE = new Vector3(4.7, 3.2, 3.9);
const punkt = (p: P) => new Vector3(p[0], p[1], p[2]);
/** Fährt weicher an und aus als "smoothstep": Tempo und Beschleunigung sind an beiden Enden null */
const weich = (t: number) => {
  const x = MathUtils.clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
/** Für Schwenks: gleichmäßiger als "weich", die Drehrate steigt in der Mitte weniger hoch */
const sanft = (t: number) => {
  const x = MathUtils.clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

export type Zone = "eg" | "og" | "dg" | null;

/** In welchem Teil des Hauses steht dieser Punkt? null = im Freien, auch auf der Dachterrasse und in der Eingangsnische. */
export function imHaus(p: Vector3): Zone {
  if (p.x < 0 || p.x > M.X1 || p.z < 0 || p.y < 0) return null;
  if (p.y >= M.DG - 0.15) return p.y < M.DACH + 0.2 && p.x > M.D0 && p.z < M.DZ ? "dg" : null;
  if (p.z > M.KRAG) return null;
  if (p.y < M.OG - 0.1) {
    // Die Eingangsnische liegt im Freien
    const nische = p.x > M.FLUR0 && p.x < M.FLUR1;
    return p.z > (nische ? M.NISCHE + 0.2 : M.Z1) ? null : "eg";
  }
  return "og";
}

/** Abstand eines Punkts zum Baukörper (0 = im oder am Haus) */
export function abstandZumHaus(p: Vector3): number {
  const dx = Math.max(0, -p.x, p.x - M.X1);
  const dy = Math.max(0, -p.y, p.y - (M.DACH + 0.25));
  const dz = Math.max(0, -p.z, p.z - M.KRAG);
  return Math.hypot(dx, dy, dz);
}

/** Ist die Strecke von a nach b frei? "luft" ist der Abstand, den die Kamera seitlich zu Wänden hält. */
export type Frei = (a: Vector3, b: Vector3, luft?: number) => boolean;

export interface Ziel {
  auge: P;
  blick: P;
  /** Wird nicht mehr gebraucht: Der Plan sucht den Weg selbst. Bleibt als Angabe in orte.ts stehen. */
  weg?: readonly Wegpunkt[];
}

export interface Plan extends Flug {
  /**
   * Gesetzt, wenn es keinen vernünftigen Weg gibt: Die Szene blendet das alte Bild aus,
   * die Kamera beginnt an diesem Halt und fährt nur das letzte Stück.
   */
  schnitt?: Halt;
}

/** Bogen um das Haus von a nach b: Winkel, Abstand und Höhe gehen gleichmäßig über. */
function bogen(a: Vector3, b: Vector3): Vector3[] {
  const wa = Math.atan2(a.x - MITTE.x, a.z - MITTE.z);
  const wb = Math.atan2(b.x - MITTE.x, b.z - MITTE.z);
  let dw = wb - wa;
  while (dw > Math.PI) dw -= Math.PI * 2;
  while (dw < -Math.PI) dw += Math.PI * 2;
  const ra = Math.hypot(a.x - MITTE.x, a.z - MITTE.z);
  const rb = Math.hypot(b.x - MITTE.x, b.z - MITTE.z);
  const weit = Math.min(1, Math.abs(dw) / (Math.PI * 0.5));
  const schritte = Math.max(6, Math.round(6 + Math.abs(dw) * 5));
  const aus: Vector3[] = [];
  for (let i = 1; i <= schritte; i++) {
    const t = i / schritte;
    const bauch = Math.sin(Math.PI * t) * weit;
    // Bei weiten Schwenks außen herum und etwas höher, damit die Kamera nicht durch Haus und Bäume fliegt
    const r = MathUtils.lerp(ra, rb, t) + Math.max(0, 12.5 - MathUtils.lerp(ra, rb, t)) * bauch;
    const w = wa + dw * t;
    // Die Höhe geht weich über: Die Kamera kippt am Ende nicht aus dem Sinkflug in die Waagrechte
    const hoehe = MathUtils.lerp(a.y, b.y, MathUtils.smoothstep(t, 0, 1));
    const y = hoehe + Math.max(0, 4.5 - hoehe) * bauch * 0.6;
    aus.push(new Vector3(MITTE.x + Math.sin(w) * r, y, MITTE.z + Math.cos(w) * r));
  }
  aus[aus.length - 1].copy(b);
  return aus;
}

const laenge = (p: Vector3[]) => {
  let l = 0;
  for (let i = 1; i < p.length; i++) l += p[i].distanceTo(p[i - 1]);
  return l;
};

/** Drehung um die Hochachse von a nach b auf dem kürzeren Weg, in Bogenmaß */
function seitwaerts(a: Vector3, b: Vector3): number {
  let d = Math.atan2(b.x, b.z) - Math.atan2(a.x, a.z);
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Wie weit der Blick von a nach b schwenken muss, in Bogenmaß */
function schwenkweite(a: Vector3, b: Vector3): number {
  if (Math.abs(a.y) > 0.985 || Math.abs(b.y) > 0.985) return a.angleTo(b);
  const hoch = Math.asin(b.y) - Math.asin(a.y);
  const neigung = Math.cos((Math.asin(a.y) + Math.asin(b.y)) / 2);
  return Math.hypot(seitwaerts(a, b) * neigung, hoch);
}

/**
 * Schwenkt den Blick um den Anteil w von a nach b, wie ein Kamerakopf: seitlich drehen und neigen.
 * So bleibt der Horizont gerade, und der Blick kippt auch bei einer halben Drehung nie über die Decke.
 * Beide Richtungen haben die Länge 1.
 */
function schwenk(a: Vector3, b: Vector3, w: number, aus: Vector3): Vector3 {
  if (Math.abs(a.y) > 0.985 || Math.abs(b.y) > 0.985) {
    // Fast senkrecht nach oben oder unten gibt es kein "seitlich": dann auf dem kürzesten Weg
    const winkel = a.angleTo(b);
    if (winkel < 1e-5) return aus.copy(b);
    const achse = new Vector3().crossVectors(a, b);
    if (achse.lengthSq() < 1e-10) achse.set(1, 0, 0);
    return aus.copy(a).applyAxisAngle(achse.normalize(), winkel * w).normalize();
  }
  const gier = Math.atan2(a.x, a.z) + seitwaerts(a, b) * w;
  const hoch = MathUtils.lerp(Math.asin(a.y), Math.asin(b.y), w);
  const c = Math.cos(hoch);
  return aus.set(Math.sin(gier) * c, Math.sin(hoch), Math.cos(gier) * c);
}

/** Stützpunkte des Wegs ohne den Start. null: kein vernünftiger Weg. */
function sucheWeg(von: Vector3, nach: Vector3, frei: Frei): Vector3[] | null {
  const zVon = imHaus(von);
  const zNach = imHaus(nach);
  const draussen = (z: Zone) => z === null;

  // Beide im Freien: geradewegs, wenn nichts im Weg steht, sonst im Bogen um das Haus
  const aussenweg = (a: Vector3, b: Vector3) => (frei(a, b, 0.7) ? [b.clone()] : bogen(a, b));
  if (draussen(zVon) && draussen(zNach)) return aussenweg(von, nach);

  // Freie Sicht im selben Teil des Hauses oder auf kurze Entfernung: geradewegs
  const weite = von.distanceTo(nach);
  if ((zVon === zNach || weite < 7) && frei(von, nach)) return [nach.clone()];

  // Steht die Kamera im Haus und sieht ihr Ziel nicht, blendet die Szene über: von Raum zu Raum, zwischen den
  // Geschossen und auch hinaus ins Freie. Ein Gang durch Flur und Türen wäre lang, und die Kamera sähe unterwegs
  // vor allem Wände und die Treppe von unten. Gegangen wird nur hinein: von draußen durch die Tür zur Leistung.
  if (!draussen(zVon)) return null;

  // Kürzester Weg über die Wegpunkte. Kanten: vom Start zu jedem Wegpunkt, den er sieht, von dort durchs Netz,
  // und von jedem Wegpunkt, der das Ziel sieht, dorthin. Im Freien führt außerdem ein Bogen zu den Zugängen.
  const namen = Object.keys(WEGPUNKTE) as Wegpunkt[];
  const orte = new Map(namen.map((n) => [n, punkt(WEGPUNKTE[n])]));
  const ort = (n: Wegpunkt) => orte.get(n) as Vector3;
  type Knoten = Wegpunkt | "start" | "ende";
  const kanten = new Map<Knoten, { nach: Knoten; kosten: number; ueber?: Vector3[] }[]>();
  const kante = (a: Knoten, b: Knoten, kosten: number, ueber?: Vector3[]) => {
    if (!kanten.has(a)) kanten.set(a, []);
    kanten.get(a)?.push({ nach: b, kosten, ueber });
  };
  for (const [a, b] of WEGNETZ) {
    const d = ort(a).distanceTo(ort(b));
    kante(a, b, d);
    kante(b, a, d);
  }
  for (const n of namen) {
    const p = ort(n);
    const aussen = DRAUSSEN.includes(n);
    if (von.distanceTo(p) < 14 && frei(von, p)) kante("start", n, von.distanceTo(p));
    else if (draussen(zVon) && aussen) {
      const w = bogen(von, p);
      kante("start", n, laenge([von, ...w]) + 2, w);
    }
    if (nach.distanceTo(p) < 14 && frei(p, nach)) kante(n, "ende", p.distanceTo(nach));
    else if (draussen(zNach) && aussen) {
      const w = aussenweg(p, nach);
      kante(n, "ende", laenge([p, ...w]) + 2, w);
    }
  }

  // Dijkstra über die wenigen Knoten
  const kosten = new Map<Knoten, number>([["start", 0]]);
  const vorher = new Map<Knoten, { von: Knoten; ueber?: Vector3[] }>();
  const offen = new Set<Knoten>(["start"]);
  const erledigt = new Set<Knoten>();
  while (offen.size) {
    let hier: Knoten | null = null;
    for (const k of offen) if (hier === null || (kosten.get(k) ?? Infinity) < (kosten.get(hier) ?? Infinity)) hier = k;
    if (hier === null || hier === "ende") break;
    offen.delete(hier);
    erledigt.add(hier);
    for (const k of kanten.get(hier) ?? []) {
      if (erledigt.has(k.nach)) continue;
      const neu = (kosten.get(hier) ?? 0) + k.kosten;
      if (neu < (kosten.get(k.nach) ?? Infinity)) {
        kosten.set(k.nach, neu);
        vorher.set(k.nach, { von: hier, ueber: k.ueber });
        offen.add(k.nach);
      }
    }
  }
  if (!vorher.has("ende")) return null;

  // Weg zurückverfolgen. Bögen im Freien werden als Ganzes übernommen, Wegpunkte im Haus als einzelne Punkte.
  const stuecke: { punkte: Vector3[]; fest: boolean }[] = [];
  let k: Knoten = "ende";
  while (k !== "start") {
    const schritt = vorher.get(k);
    if (!schritt) return null;
    const hier = k === "ende" ? nach.clone() : ort(k as Wegpunkt).clone();
    if (schritt.ueber) stuecke.unshift({ punkte: schritt.ueber.map((p) => p.clone()), fest: true });
    else stuecke.unshift({ punkte: [hier], fest: false });
    k = schritt.von;
  }
  const punkte: { p: Vector3; fest: boolean }[] = [];
  for (const s of stuecke) for (const p of s.punkte) punkte.push({ p, fest: s.fest });

  // Abkürzen: Jeder Wegpunkt fällt weg, wenn der Punkt davor den Punkt dahinter sieht. Punkte eines Bogens bleiben.
  const reihe = [{ p: von, fest: true }, ...punkte];
  for (let i = 0; i < reihe.length - 2; ) {
    if (!reihe[i + 1].fest && frei(reihe[i].p, reihe[i + 2].p)) reihe.splice(i + 1, 1);
    else i++;
  }
  return reihe.slice(1).map((r) => r.p);
}

/**
 * Tempo im Haus in Metern je Sekunde: ruhig auf dem Weg zur Leistung, zügiger auf dem Rückweg hinaus
 * (rückwärts aus einem Raum zu fahren verträgt mehr Tempo als hineinzugehen).
 */
const GEHEN = 3.6;
const HINAUS = 5.2;
const SCHRITT = 0.12;

/**
 * Legt die Zeit auf den Weg: weiches Anfahren und Bremsen, Schritttempo im Haus, langsamer in Kurven.
 * "drin" sagt je Punkt, ob er im Haus liegt, "ankunft", ob er zum letzten Stück vor dem Ziel gehört.
 */
function taktung(orte: Vector3[], ds: number, drin: boolean[], ankunft: boolean[], gehen = GEHEN): number[] {
  const n = orte.length - 1;
  const grenze: number[] = [];
  const zug: number[] = [];
  for (let i = 0; i <= n; i++) {
    const d = abstandZumHaus(orte[i]);
    if (drin[i]) grenze.push(ankunft[i] ? gehen : HINAUS);
    else grenze.push(MathUtils.lerp(7, Math.min(30, 12 + d * 2), MathUtils.smoothstep(d, 0.3, 4)));
    zug.push(drin[i] ? 5 : MathUtils.lerp(6, 30, MathUtils.smoothstep(d, 0.5, 6)));
  }
  // Kurven: je enger, desto langsamer
  const a = new Vector3();
  const b = new Vector3();
  for (let i = 1; i < n; i++) {
    a.subVectors(orte[i], orte[i - 1]);
    b.subVectors(orte[i + 1], orte[i]);
    const kruemmung = a.angleTo(b) / ds;
    if (kruemmung > 1e-4) grenze[i] = Math.min(grenze[i], Math.sqrt((drin[i] ? 5.5 : 22) / kruemmung));
  }
  const tempo = new Array<number>(n + 1).fill(0);
  for (let i = 1; i <= n; i++) tempo[i] = Math.min(grenze[i], Math.sqrt(tempo[i - 1] * tempo[i - 1] + 2 * zug[i] * ds));
  tempo[n] = 0;
  for (let i = n - 1; i >= 0; i--) tempo[i] = Math.min(tempo[i], Math.sqrt(tempo[i + 1] * tempo[i + 1] + 2 * zug[i] * ds));
  tempo[0] = 0;
  // Glätten, damit das Tempo nicht in Stufen wechselt
  for (let lauf = 0; lauf < 3; lauf++) {
    const alt = tempo.slice();
    for (let i = 1; i < n; i++) tempo[i] = (alt[i - 1] + alt[i] * 2 + alt[i + 1]) / 4;
  }
  const zeiten = [0];
  for (let i = 1; i <= n; i++) zeiten.push(zeiten[i - 1] + ds / Math.max(0.06, (tempo[i - 1] + tempo[i]) / 2));
  return zeiten;
}

/** Baut den Flug: Weg, Zeit und Blick. */
function baueFlug(von: Halt, auge: Vector3, blick: Vector3, stuetzen: Vector3[]): Flug {
  const start = von.ort.clone();
  const d0 = new Vector3().subVectors(von.blick, von.ort);
  const r0 = Math.max(0.3, d0.length());
  d0.normalize();
  const d1 = new Vector3().subVectors(blick, auge);
  const r1 = Math.max(0.3, d1.length());
  d1.normalize();

  // Weg als weiche Kurve durch die Stützpunkte, in gleich lange Stücke geteilt
  const alle = [start, ...stuetzen];
  let orte: Vector3[];
  let ds: number;
  const luftlinie = laenge(alle);
  if (luftlinie < 0.02) {
    orte = [start.clone(), auge.clone()];
    ds = Math.max(1e-4, start.distanceTo(auge));
  } else {
    const kurve = new CatmullRomCurve3(alle, false, "centripetal");
    kurve.arcLengthDivisions = MathUtils.clamp(Math.ceil(luftlinie * 14), 60, 1400);
    const gesamt = kurve.getLength();
    const n = MathUtils.clamp(Math.ceil(gesamt / SCHRITT), 6, 800);
    orte = kurve.getSpacedPoints(n);
    orte[n].copy(auge);
    ds = gesamt / n;
  }
  const n = orte.length - 1;

  // Abschnitte drinnen und draußen. Ihre Grenzen sind die Türen.
  const drin = orte.map((p) => imHaus(p) !== null);
  const abschnitte: { von: number; bis: number; drin: boolean }[] = [];
  for (let i = 0; i <= n; i++) {
    const letzter = abschnitte[abschnitte.length - 1];
    if (letzter && letzter.drin === drin[i]) letzter.bis = i;
    else abschnitte.push({ von: i, bis: i, drin: drin[i] });
  }
  // Sehr kurze Abschnitte (ein Punkt streift die Grenze) dem Nachbarn zuschlagen
  for (let i = abschnitte.length - 2; i > 0; i--) {
    if ((abschnitte[i].bis - abschnitte[i].von) * ds < 0.5) {
      abschnitte[i - 1].bis = abschnitte[i + 1].bis;
      abschnitte.splice(i, 2);
      i--;
    }
  }
  const schluss = abschnitte[abschnitte.length - 1];
  const ankunft = orte.map((_, i) => i >= schluss.von);
  let zeiten = taktung(orte, ds, drin, ankunft);
  const voraus = Math.max(1, Math.round(3 / ds));
  if (schluss.drin && abschnitte.length > 1) {
    // Hinein: Hinter der Tür schwenkt der Blick von der Laufrichtung zur Leistung. Ist der Weg dorthin kurz und der
    // Schwenk groß, geht die Kamera langsamer, damit der Schwenk ruhig bleibt.
    const tor = orte[schluss.von];
    const lauf = new Vector3().subVectors(orte[Math.min(n, schluss.von + voraus)], tor);
    if (lauf.lengthSq() > 1e-6) {
      const braucht = 0.6 + schwenkweite(lauf.normalize(), d1);
      const hat = zeiten[n] - zeiten[schluss.von];
      if (hat < braucht) zeiten = taktung(orte, ds, drin, ankunft, GEHEN * Math.max(0.4, hat / braucht));
    }
  }

  // Mindestdauer: Der Schwenk braucht seine Zeit, und auch ein kurzer Flug ist kein Ruck
  const schwenkwinkel = schwenkweite(d0, d1);
  const mindestens = Math.max(0.85, 0.5 + schwenkwinkel / 0.9);
  if (zeiten[n] < mindestens) {
    const k = mindestens / zeiten[n];
    zeiten = zeiten.map((t) => t * k);
  }
  const dauer = zeiten[n];

  /** Standort zur Zeit t */
  const ortBei = (t: number, aus: Vector3): Vector3 => {
    if (t <= 0) return aus.copy(orte[0]);
    if (t >= dauer) return aus.copy(orte[n]);
    let lo = 0;
    let hi = n;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (zeiten[m] <= t) lo = m;
      else hi = m;
    }
    const spanne = zeiten[hi] - zeiten[lo];
    return aus.lerpVectors(orte[lo], orte[hi], spanne > 0 ? (t - zeiten[lo]) / spanne : 0);
  };
  /** Anteil des Wegs zur Zeit t */
  const anteilBei = (t: number): number => {
    if (t <= 0) return 0;
    if (t >= dauer) return 1;
    let lo = 0;
    let hi = n;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (zeiten[m] <= t) lo = m;
      else hi = m;
    }
    const spanne = zeiten[hi] - zeiten[lo];
    return (lo + (spanne > 0 ? (t - zeiten[lo]) / spanne : 0)) / n;
  };

  // Blick als Tabelle, rund 30 Einträge je Sekunde, der letzte genau am Ende
  const zahl = Math.max(2, Math.ceil(dauer * 30) + 1);
  const takt = dauer / (zahl - 1);
  const blicke: Vector3[] = [];
  const hilf = new Vector3();
  const p = new Vector3();
  /** Richtung am Anfang jedes Abschnitts und der Punkt, auf den ein Abschnitt im Freien zuerst blickt */
  let richtungVorher = d0.clone();
  const plan = abschnitte.map((a, nr) => {
    const erster = nr === 0;
    const letzter = nr === abschnitte.length - 1;
    const t0 = zeiten[a.von];
    const t1 = zeiten[a.bis];
    const anfang = richtungVorher.clone();
    let ende: Vector3;
    let ziel: Vector3 | null = null;
    let quelle: Vector3 | null = null;
    if (a.drin) {
      if (letzter) ende = d1.clone();
      else {
        // Hinaus: Die Kamera fährt rückwärts durch die Tür und blickt dabei zurück ins Haus
        const tor = orte[a.bis];
        ende = new Vector3().subVectors(orte[Math.max(a.von, a.bis - voraus)], tor);
        if (ende.lengthSq() < 1e-6) ende.copy(anfang);
        ende.normalize();
      }
    } else {
      // Im Freien blickt die Kamera auf einen Punkt, der vom alten Blick zum neuen wandert
      quelle = orte[a.von].clone().addScaledVector(anfang, erster ? Math.max(r0, 8) : 8);
      if (letzter) ziel = auge.clone().addScaledVector(d1, Math.max(r1, 6));
      else ziel = orte[Math.min(n, a.bis + voraus)].clone();
      ende = new Vector3().subVectors(ziel, orte[a.bis]).normalize();
    }
    richtungVorher = ende.clone();
    return { t0, t1, drin: a.drin, anfang, ende, ziel, quelle };
  });

  /*
   * Ganz im Haus genügt ein einziger ruhiger Schwenk von der alten zur neuen Richtung. Dasselbe gilt für den Weg
   * hinaus, solange dabei das Haus im Bild bleibt: Die Kamera fährt rückwärts aus dem Raum und schwenkt dabei
   * auf ihr neues Ziel. Sonst gilt der Plan je Abschnitt (beim Weg hinein: erst auf die Tür, drinnen zur Leistung).
   */
  let einSchwenk = abschnitte.every((a) => a.drin);
  // Steht die Kamera schon dicht vor dem Eingang, lohnt der Blick auf die Tür nicht: gleich zur Leistung schwenken
  const imFreien = abschnitte.filter((a) => !a.drin).reduce((summe, a) => summe + (a.bis - a.von) * ds, 0);
  if (!einSchwenk && abschnitte.some((a) => a.drin) && imFreien < 7) einSchwenk = true;
  if (!einSchwenk && abschnitte.length === 2 && abschnitte[0].drin) {
    einSchwenk = true;
    const zumHaus = new Vector3();
    for (let k = 1; k <= 8 && einSchwenk; k++) {
      const t = MathUtils.lerp(plan[1].t0, dauer, k / 8);
      ortBei(t, p);
      const d = abstandZumHaus(p);
      if (d < 2.5) continue;
      schwenk(d0, d1, sanft(t / dauer), hilf);
      // Nah am Haus füllt es das halbe Blickfeld, da darf der Blick weiter von der Hausmitte abweichen
      if (hilf.angleTo(zumHaus.subVectors(MITTE, p)) > 1.15 + 0.7 * MathUtils.clamp(1 - d / 12, 0, 1)) einSchwenk = false;
    }
  }

  let nr = 0;
  for (let j = 0; j < zahl; j++) {
    const t = Math.min(dauer, j * takt);
    if (einSchwenk) {
      blicke.push(schwenk(d0, d1, sanft(t / dauer), new Vector3()));
      continue;
    }
    while (nr < plan.length - 1 && t > plan[nr].t1) nr++;
    const a = plan[nr];
    const x = a.t1 > a.t0 ? MathUtils.clamp((t - a.t0) / (a.t1 - a.t0), 0, 1) : 1;
    const lauf = a.drin ? sanft(x) : weich(x);
    // Im Haus ein ruhiger Schwenk von der Laufrichtung an der Tür zur Leistung. Ein Blick voraus in jede Kurve
    // zeigte zwar mehr vom Weg, ließe das Bild aber hin und her schwenken.
    if (a.drin || !a.ziel || !a.quelle) blicke.push(schwenk(a.anfang, a.ende, lauf, new Vector3()));
    else {
      ortBei(t, p);
      hilf.lerpVectors(a.quelle, a.ziel, lauf).sub(p);
      blicke.push(hilf.lengthSq() > 1e-8 ? hilf.clone().normalize() : a.ende.clone());
    }
  }
  // Glätten über die Grenzen der Abschnitte, Anfang und Ende bleiben genau
  for (let lauf = 0; lauf < 2; lauf++) {
    const alt = blicke.map((b) => b.clone());
    for (let j = 1; j < zahl - 1; j++) blicke[j].copy(alt[j - 1]).addScaledVector(alt[j], 2).add(alt[j + 1]).normalize();
  }
  blicke[0].copy(d0);
  blicke[zahl - 1].copy(d1);

  const lr0 = Math.log(r0);
  const lr1 = Math.log(r1);
  return {
    dauer,
    ort: ortBei,
    richtung: (t, aus) => {
      const x = MathUtils.clamp(t / takt, 0, zahl - 1);
      const j = Math.min(zahl - 2, Math.floor(x));
      return aus.copy(blicke[j]).lerp(blicke[j + 1], x - j).normalize();
    },
    // Der Abstand zum gedachten Drehpunkt (und damit der Öffnungswinkel) geht gleichmäßig mit dem Weg über
    weite: (t) => Math.exp(MathUtils.lerp(lr0, lr1, weich(luftlinie < 0.02 ? t / dauer : anteilBei(t)))),
    ende: { ort: auge.clone(), blick: blick.clone() },
  };
}

/**
 * Plant den Flug von "von" zum Ziel. "frei" prüft, ob zwischen zwei Punkten eine Wand steht.
 */
export function planeFlug(von: Halt, ziel: Ziel, frei: Frei): Plan {
  const auge = punkt(ziel.auge);
  const blick = punkt(ziel.blick);
  const stuetzen = sucheWeg(von.ort, auge, frei);
  if (stuetzen) return baueFlug(von, auge, blick, stuetzen);

  // Kein Weg: Die Szene blendet über, die Kamera fährt nur das letzte Stück.
  // Im Haus fährt sie auf die Leistung zu. Aus dem Haus ins Freie beginnt das neue Bild näher am Haus
  // und fährt zurück auf den Standort: Der Blick öffnet sich.
  const d1 = new Vector3().subVectors(blick, auge);
  const weite = Math.max(0.3, d1.length());
  d1.normalize();
  const hinaus = imHaus(von.ort) !== null && imHaus(auge) === null;
  const start = new Vector3();
  const versuche = hinaus ? [Math.min(8, weite * 0.3), Math.min(4, weite * 0.2), 0.5] : [-1.5, -1.1, -0.8, -0.5];
  let versatz = hinaus ? 0.3 : -0.25;
  for (const versuch of versuche) {
    if (frei(start.copy(auge).addScaledVector(d1, versuch), auge, 0.2)) {
      versatz = versuch;
      break;
    }
  }
  start.copy(auge).addScaledVector(d1, versatz);
  const dauer = hinaus ? 1.6 : 1.15;
  const ortBei = (t: number, aus: Vector3) => aus.lerpVectors(start, auge, 1 - Math.pow(1 - MathUtils.clamp(t / dauer, 0, 1), 3));
  const hilf = new Vector3();
  return {
    dauer,
    // Kommt in Fahrt an und bremst weich ab
    ort: ortBei,
    richtung: (_t, aus) => aus.copy(d1),
    // Der Blickpunkt bleibt stehen, die Kamera fährt auf ihn zu oder von ihm weg
    weite: (t) => Math.max(0.3, ortBei(t, hilf).distanceTo(blick)),
    ende: { ort: auge.clone(), blick: blick.clone() },
    schnitt: { ort: start.clone(), blick: blick.clone() },
  };
}
