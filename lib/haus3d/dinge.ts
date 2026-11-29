import {
  AdditiveBlending,
  Box3,
  BoxGeometry,
  BufferAttribute,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  RingGeometry,
  Shape,
  Sphere,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Curve,
  type Material,
  type Object3D,
  type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import type { LeistungId } from "@/daten/adressen";
import { Sammler, kacheln, lage, st, type Loch } from "./bau";
import { M, RAEUME, TON, type RaumId } from "./haus";
import { ROT, type Stoffe } from "./stoffe";

/**
 * Die neun Leistungen als Geräte im Haus, jedes gebaut wie sein Vorbild und mit eigener Bewegung:
 * Zählerschrank mit Zählern und Automaten, Installationstester mit Prüfprotokoll, Wallbox mit Auto,
 * Solarmodule auf Gestellen, Schalter und Steckdosen mit Leuchten, Bedienfeld, Netzwerkschrank,
 * Fangstange mit Ableitung, SAT-Schüssel mit Antenne.
 *
 * Jedes Gerät bekommt je Bild seine "kraft" (0 = ruht, 1 = gewählt) und die Sekunden "seit" Beginn der Vorführung.
 * Solange die Kamera noch unterwegs ist, bleibt "seit" bei 0: Das Gerät ist dann schon wach (Tür offen, Anzeige an),
 * die Vorführung beginnt erst danach. Bei "weniger Bewegung" steht "seit" fest auf 5: Dort ist jedes Gerät fertig.
 *
 * Regeln, damit nichts flimmert:
 * - Keine zwei Flächen liegen in derselben Ebene. Was auf einer Fläche sitzt, steht mindestens 3 mm vor.
 * - Was von außen zu sehen ist, ist mindestens 2,5 cm dick. Dünneres zerfällt in der Übersicht in einzelne Bildpunkte.
 * - Durchsichtiges schreibt keine Tiefe und hat eine feste Reihenfolge.
 * - Jede Bewegung rechnet sich allein aus der Zeit. Was sich bewegt, wirft keinen Schatten.
 */

export interface Wunsch {
  /** Helligkeit des Raumlichts, das die Leistung selbst schaltet (0 bis 1). Ohne Angabe: voll an. */
  raumlicht?: number;
  /** Jalousien im Wohnraum: 0 oben, 1 unten */
  jalousien?: number;
  /** Aufblitzen der ganzen Szene (Blitzschlag), 0 bis 1 */
  blitz?: number;
}

export interface Ding {
  id: LeistungId;
  /** Unsichtbare Kästen um das Ding: Ein Klick hinein wählt die Leistung */
  griffe: Box3[];
  /** Ein Bild weiter. Liefert, was das Ding vom Haus will. */
  schritt: (kraft: number, seit: number, zeit: number) => Wunsch | void;
}

export interface Dinge {
  gruppe: Group;
  liste: Ding[];
  /** Linien brauchen die Größe der Zeichenfläche */
  groesse: (breite: number, hoehe: number) => void;
  entferne: () => void;
}

type P3 = readonly [number, number, number];

const GRUEN = 0x3fd47c;
const GELB = 0xffb648;
const WARM = 0xffe2b0;

const klemme = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const weich = (t: number) => {
  const x = klemme(t);
  return x * x * (3 - 2 * x);
};
/** 0 vor a, 1 nach b, dazwischen weich */
const rampe = (t: number, a: number, b: number) => weich((t - a) / (b - a));
const mische = (a: number, b: number, t: number) => a + (b - a) * t;
const puls = (zeit: number, tempo = 1, versatz = 0) => 0.5 + 0.5 * Math.sin(zeit * tempo * Math.PI * 2 + versatz);
/** Fester "Zufall" aus einer Zahl: immer derselbe Wert für dieselbe Zahl */
const zufall = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Hält die Zeit an, sobald die Kraft sinkt: Ein Gerät, das abgewählt wird, blendet in seinem letzten Zustand aus
 * und fängt nicht noch einmal von vorn an.
 */
const uhr = () => {
  let vorher = 0;
  let stand = 0;
  return (kraft: number, seit: number) => {
    if (kraft >= vorher) stand = seit;
    vorher = kraft;
    return stand;
  };
};

const SEGMENTE: Record<string, string> = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg", "-": "g" };

/** Zeichnet Ziffern wie auf einer Flüssigkristallanzeige. Liefert die Stelle hinter dem letzten Zeichen. */
function siebenSegment(g: CanvasRenderingContext2D, text: string, x: number, y: number, hoehe: number, farbe: string): number {
  const b = hoehe * 0.52;
  const d = hoehe * 0.13;
  const luft = hoehe * 0.2;
  const halb = (hoehe - d) / 2;
  g.fillStyle = farbe;
  for (const zeichen of text) {
    if (zeichen === "," || zeichen === ".") {
      g.fillRect(x - luft * 0.6, y + hoehe - d, d, d);
      x += d * 0.8;
      continue;
    }
    if (zeichen === " ") {
      x += b * 0.6;
      continue;
    }
    const an = SEGMENTE[zeichen] ?? "";
    if (an.includes("a")) g.fillRect(x + d * 0.6, y, b - d * 1.2, d);
    if (an.includes("g")) g.fillRect(x + d * 0.6, y + halb, b - d * 1.2, d);
    if (an.includes("d")) g.fillRect(x + d * 0.6, y + hoehe - d, b - d * 1.2, d);
    if (an.includes("f")) g.fillRect(x, y + d * 0.6, d, halb - d * 0.2);
    if (an.includes("b")) g.fillRect(x + b - d, y + d * 0.6, d, halb - d * 0.2);
    if (an.includes("e")) g.fillRect(x, y + halb + d * 0.6, d, halb - d * 0.2);
    if (an.includes("c")) g.fillRect(x + b - d, y + halb + d * 0.6, d, halb - d * 0.2);
    x += b + luft;
  }
  return x;
}

/** Rechteck mit runden Ecken als Pfad */
function rundesRechteck(g: CanvasRenderingContext2D, x: number, y: number, b: number, h: number, r: number): void {
  const k = Math.min(r, b / 2, h / 2);
  g.beginPath();
  g.moveTo(x + k, y);
  g.arcTo(x + b, y, x + b, y + h, k);
  g.arcTo(x + b, y + h, x, y + h, k);
  g.arcTo(x, y + h, x, y, k);
  g.arcTo(x, y, x + b, y, k);
  g.closePath();
}

/** Haken ("bestanden") als Linienzug */
function haken(g: CanvasRenderingContext2D, x: number, y: number, groesse: number, farbe: string, dicke: number): void {
  g.strokeStyle = farbe;
  g.lineWidth = dicke;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(x - groesse * 0.5, y);
  g.lineTo(x - groesse * 0.12, y + groesse * 0.36);
  g.lineTo(x + groesse * 0.5, y - groesse * 0.36);
  g.stroke();
}

const SCHRIFT = "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

/**
 * Baut die neun Dinge. Zwischen den Dingen bekommt der Browser Luft ("pause"):
 * Der Aufbau läuft in mehreren kurzen Schritten statt in einem langen und hält die Seite nicht an.
 */
export async function baueDinge(stoffe: Stoffe, pause: () => Promise<void>): Promise<Dinge> {
  const gruppe = new Group();
  const geometrien: BufferGeometry[] = [];
  const eigene: Material[] = [];
  const texturen: Texture[] = [];
  const linien: LineMaterial[] = [];
  const liste: Ding[] = [];
  /** Alles, was stillsteht, über alle neun Geräte hinweg: am Ende je Werkstoff ein einziges Netz */
  const fest = new Sammler();

  /* ---------- Helfer */
  const merke = <T extends BufferGeometry>(g: T): T => {
    geometrien.push(g);
    return g;
  };
  const eigen = <T extends Material>(m: T): T => {
    eigene.push(m);
    return m;
  };
  const R = (raum: RaumId, ton: number) => st(RAEUME[raum].stoff, ton);
  const raumstoff = (raum: RaumId) => stoffe.nach[RAEUME[raum].stoff];
  const kasten = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => new Box3(new Vector3(x0, y0, z0), new Vector3(x1, y1, z1));
  const m4 = new Matrix4();
  const v3 = new Vector3();

  /** Selbstleuchtende Fläche: Anzeige, Lämpchen, Lichtschein. */
  const leuchte = (farbe: number, opt: { durchsichtig?: boolean; additiv?: boolean; beidseitig?: boolean; bild?: Texture } = {}) => {
    const grund = new Color(farbe);
    const m = eigen(new MeshBasicMaterial({ color: grund.clone(), toneMapped: false, transparent: !!opt.durchsichtig || !!opt.additiv, map: opt.bild ?? null }));
    if (opt.beidseitig) m.side = DoubleSide;
    if (opt.durchsichtig || opt.additiv) m.depthWrite = false;
    if (opt.additiv) m.blending = AdditiveBlending;
    return {
      stoff: m,
      /** 0 = dunkel, 1 = volle Farbe. "sockel" ist die Resthelligkeit im Dunkeln. */
      helle: (kraft: number, sockel = 0.07) => m.color.copy(grund).multiplyScalar(sockel + (1 - sockel) * klemme(kraft)),
      /** Deckkraft für Durchsichtiges. Bei 0 wird die Fläche gar nicht gezeichnet. */
      deck: (kraft: number) => {
        m.opacity = klemme(kraft);
        m.visible = m.opacity > 0.004;
      },
    };
  };
  /** Netz ohne Schatten: für alles, was leuchtet oder sich bewegt */
  const netz = (g: BufferGeometry, m: Material, eltern: Object3D = gruppe, ebene = 0) => {
    const n = new Mesh(merke(g), m);
    if (ebene) n.renderOrder = ebene;
    eltern.add(n);
    return n;
  };
  /** Bewegliches Teil aus einem Sammler: je Werkstoff ein Netz, ohne Schattenwurf */
  const teil = (s: Sammler, eltern: Object3D) => {
    for (const name of s.stoffe()) {
      const n = new Mesh(merke(s.geometrie(name)), stoffe.nach[name]);
      n.receiveShadow = true;
      eltern.add(n);
    }
  };
  /** Gibt jeder Ecke dieselbe Farbe. Die Werkstoffe des Hauses lesen ihre Farbe aus den Ecken. */
  const faerbe = <T extends BufferGeometry>(g: T, ton: number): T => {
    const anzahl = g.getAttribute("position").count;
    const c = new Color(ton);
    const werte = new Float32Array(anzahl * 3);
    for (let i = 0; i < anzahl; i++) werte.set([c.r, c.g, c.b], i * 3);
    g.setAttribute("color", new BufferAttribute(werte, 3));
    return g;
  };
  /** Kasten mit runden Kanten */
  const rund = (b: number, h: number, t: number, radius: number, teile = 3) => new RoundedBoxGeometry(b, h, t, teile, radius);
  /** Rundstab von a nach b in einen Sammler */
  const stab = (s: Sammler, stoff: string, a: P3, b: P3, radius: number, ecken = 8, radiusB = radius) => {
    const va = new Vector3(a[0], a[1], a[2]);
    const vb = new Vector3(b[0], b[1], b[2]);
    const richtung = vb.clone().sub(va);
    const laenge = richtung.length();
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), richtung.normalize());
    s.nimm(stoff, new CylinderGeometry(radiusB, radius, laenge, ecken), new Matrix4().compose(va.add(vb).multiplyScalar(0.5), q, new Vector3(1, 1, 1)));
  };
  /** Rundstab durch mehrere Punkte, mit Kugeln in den Knicken */
  const zug = (s: Sammler, stoff: string, punkte: readonly P3[], radius: number, ecken = 8) => {
    for (let i = 1; i < punkte.length; i++) stab(s, stoff, punkte[i - 1], punkte[i], radius, ecken);
    for (let i = 1; i < punkte.length - 1; i++) s.nimm(stoff, new SphereGeometry(radius, ecken, 6), lage(punkte[i][0], punkte[i][1], punkte[i][2]));
  };
  /** Kurve durch Punkte. Mit "eckig" bleibt sie ein Linienzug mit kaum gerundeten Knicken. */
  const kurveDurch = (punkte: readonly P3[], eckig = false) =>
    new CatmullRomCurve3(punkte.map((p) => new Vector3(p[0], p[1], p[2])), false, "catmullrom", eckig ? 0.01 : 0.5);
  /** Zeichenfläche für Anzeigen: Ziffern, Kacheln, Formulare */
  const leinwand = (breite: number, hoehe: number) => {
    const flaeche = document.createElement("canvas");
    flaeche.width = breite;
    flaeche.height = hoehe;
    const t = new CanvasTexture(flaeche);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    texturen.push(t);
    return { g: flaeche.getContext("2d"), t, b: breite, h: hoehe };
  };
  /** Viele kleine Lichter in einem Netz: Lämpchen und Leuchtfelder. Jedes hat Ort, Größe und Farbe. */
  const lichter = (anzahl: number, form: BufferGeometry, opt: { additiv?: boolean; bild?: Texture; ebene?: number } = {}) => {
    const m = eigen(new MeshBasicMaterial({ color: 0xffffff, toneMapped: false, map: opt.bild ?? null, transparent: !!opt.additiv }));
    if (opt.additiv) {
      m.blending = AdditiveBlending;
      m.depthWrite = false;
    }
    const n = new InstancedMesh(merke(form), m, anzahl);
    if (opt.ebene) n.renderOrder = opt.ebene;
    const schwarz = new Color(0x000000);
    for (let i = 0; i < anzahl; i++) n.setColorAt(i, schwarz);
    gruppe.add(n);
    const hilf = new Color();
    return {
      netz: n,
      lege: (i: number, matrix: Matrix4) => n.setMatrixAt(i, matrix),
      /** Farbe mal Helligkeit */
      faerbe: (i: number, farbe: Color, helle = 1) => n.setColorAt(i, hilf.copy(farbe).multiplyScalar(helle)),
      /** Mischung aus zwei Farben */
      mische: (i: number, a: Color, b: Color, anteil: number) => n.setColorAt(i, hilf.copy(a).lerp(b, klemme(anteil))),
      fertig: () => {
        n.instanceMatrix.needsUpdate = true;
        if (n.instanceColor) n.instanceColor.needsUpdate = true;
      },
    };
  };
  /**
   * Leuchtpunkte, die Kurven entlanglaufen: Strom im Kabel. Ein Netz für alle Punkte.
   * "setze" bekommt je Punkt die Stelle auf seiner Kurve (0 bis 1, außerhalb unsichtbar).
   */
  const laeufer = (kurven: Curve<Vector3>[], jeKurve: number, farbe: number, radius: number) => {
    const stoff = leuchte(farbe);
    const anzahl = kurven.length * jeKurve;
    const n = new InstancedMesh(merke(new SphereGeometry(radius, 12, 8)), stoff.stoff, anzahl);
    // Die Punkte wandern: Als Hülle für die Sichtprüfung gilt deshalb der ganze Weg
    n.boundingSphere = new Sphere().setFromPoints(kurven.flatMap((k) => k.getPoints(24)));
    n.boundingSphere.radius += radius;
    gruppe.add(n);
    const weg = new Matrix4().makeScale(0, 0, 0);
    const ort = new Vector3();
    const lege = new Matrix4();
    for (let i = 0; i < anzahl; i++) n.setMatrixAt(i, weg);
    let versteckt = true;
    return {
      stoff,
      setze: (lauf: (punkt: number, kurve: number) => number, groesse = 1) => {
        if (groesse <= 0.01) {
          if (versteckt) return;
          for (let i = 0; i < anzahl; i++) n.setMatrixAt(i, weg);
          n.instanceMatrix.needsUpdate = true;
          versteckt = true;
          return;
        }
        versteckt = false;
        for (let k = 0; k < kurven.length; k++) {
          for (let j = 0; j < jeKurve; j++) {
            const u = lauf(j, k);
            // an den Enden weich ein- und ausblenden, damit kein Punkt aufspringt
            const g = groesse * Math.min(1, u * 8, (1 - u) * 8);
            if (!(g > 0.01)) {
              n.setMatrixAt(k * jeKurve + j, weg);
              continue;
            }
            kurven[k].getPointAt(klemme(u), ort);
            n.setMatrixAt(k * jeKurve + j, lege.makeScale(g, g, g).setPosition(ort));
          }
        }
        n.instanceMatrix.needsUpdate = true;
      },
    };
  };
  /** Dicke Linie durch Punkte. Nur für den Blitz. */
  const linie = (punkte: Vector3[], farbe: number, breite: number, deckkraft = 1) => {
    const g = merke(new LineGeometry());
    g.setPositions(punkte.flatMap((p) => [p.x, p.y, p.z]));
    // Mit Tiefenprüfung: Steht das Haus vor dem Blitz, verdeckt es ihn. Ohne sie schiene er durch Dach und Wände.
    const m = new LineMaterial({ color: farbe, linewidth: breite, transparent: true, opacity: deckkraft, depthWrite: false, toneMapped: false });
    linien.push(m);
    const l = new Line2(g, m);
    l.computeLineDistances();
    l.renderOrder = 6;
    l.frustumCulled = false;
    l.visible = false;
    gruppe.add(l);
    return { l, m, g };
  };
  /** Weicher runder Lichtfleck als Bild: in der Mitte hell, zum Rand hin aus */
  const fleck = (() => {
    const l = leinwand(128, 128);
    if (l.g) {
      const verlauf = l.g.createRadialGradient(64, 64, 2, 64, 64, 62);
      verlauf.addColorStop(0, "rgba(255,255,255,1)");
      verlauf.addColorStop(0.45, "rgba(255,255,255,0.42)");
      verlauf.addColorStop(1, "rgba(255,255,255,0)");
      l.g.fillStyle = verlauf;
      l.g.fillRect(0, 0, 128, 128);
    }
    return l.t;
  })();
  /** Lichtkegel an einer Wand: an der Leuchte hell und schmal, mit dem Abstand breiter und blasser. Zu allen Rändern läuft er auf null aus. */
  const kegel = (() => {
    const l = leinwand(128, 128);
    if (l.g) {
      const daten = l.g.createImageData(128, 128);
      for (let y = 0; y < 128; y++) {
        for (let x = 0; x < 128; x++) {
          const dx = (x - 63.5) / 64;
          const dy = (y + 0.5) / 128;
          // Winkel zur Achse des Kegels: außen dunkel. Abstand von der Leuchte: nach unten blasser.
          const winkel = Math.atan2(Math.abs(dx), dy + 0.06);
          const seite = 1 - weich((winkel - 0.28) / 0.42);
          const weite = Math.pow(Math.max(0, 1 - Math.hypot(dx * 1.05, dy) / 0.98), 1.6);
          const rand = 1 - weich((Math.abs(dx) - 0.78) / 0.2);
          const helle = Math.round(255 * seite * weite * rand);
          daten.data.set([helle, helle, helle, 255], (y * 128 + x) * 4);
        }
      }
      l.g.putImageData(daten, 0, 0);
      l.t.needsUpdate = true;
    }
    return l.t;
  })();

  /* ============================================================ 5 Zählerschrank & Verteilerbau, 6 Prüfung */
  // Beide Leistungen spielen am selben Schrank. Links das Verteilerfeld mit den Automaten, rechts das Zählerfeld.
  // Für die Prüfung öffnet nur der linke Flügel: Dort klemmen die Messleitungen, und der Fehlerstromschalter löst aus.
  {
    const T: RaumId = "technik";
    const TS = RAEUME.technik.stoff;
    const x0 = 1.2;
    const x1 = 2.3;
    const y0 = 0.35;
    const y1 = 2.05;
    const z0 = M.W;
    /** Vorderkante des Gehäuses, davor liegen die Türen */
    const zT = 0.5;
    /** Vorderseite der Abdeckungen und der Gerätenasen */
    const zAb = 0.455;
    const zNase = 0.468;
    const weiss = R(T, 0xeef0f2);
    const abdeckung = R(T, 0xe2e5e8);
    const dunkel = R(T, 0x23272e);
    const xa = x0 + 0.02;
    const xm0 = 1.742;
    const xm1 = 1.758;
    const xd = x1 - 0.02;

    // Gehäuse aus Stahlblech: Rückwand, Seiten, Deckel, Boden, Steg zwischen den Feldern
    fest.flaecheZ(weiss, z0 + 0.004, xa, xd, y0 + 0.02, y1 - 0.02, true);
    fest.quader(weiss, x0, xa, y0, y1, z0, zT, "-z").quader(weiss, xd, x1, y0, y1, z0, zT, "-z");
    fest.quader(weiss, xa, xd, y1 - 0.02, y1, z0, zT, "-z-x+x").quader(weiss, xa, xd, y0, y0 + 0.02, z0, zT, "-z-x+x");
    fest.quader(weiss, xm0, xm1, y0 + 0.02, y1 - 0.02, z0 + 0.004, 0.462, "-z-y+y");

    /* ---------- Verteilerfeld: fünf Hutschienen und eine Klemmenreihe hinter Abdeckungen mit Schlitzen */
    /** Teilungseinheit: Breite eines einpoligen Automaten */
    const TE = 0.0205;
    const reihen = [1.84, 1.6, 1.36, 1.12, 0.88];
    const klemmenY = 0.6;
    const xs = xa + (xm0 - xa - 24 * TE) / 2;
    const loecher: Loch[] = reihen.map((y) => ({ a0: xs - 0.004, a1: xs + 24 * TE + 0.004, b0: y - 0.028, b1: y + 0.028 }));
    loecher.push({ a0: xs - 0.004, a1: xs + 24 * TE + 0.004, b0: klemmenY - 0.036, b1: klemmenY + 0.036 });
    for (const [a0, a1, b0, b1] of kacheln(xa, xm0, y0 + 0.02, y1 - 0.02, loecher)) fest.flaecheZ(abdeckung, zAb, a0, a1, b0, b1, true);
    for (const l of loecher) fest.flaecheZ(dunkel, zAb - 0.008, l.a0, l.a1, l.b0, l.b1, true);
    for (const y of reihen) {
      // Beschriftungsstreifen unter jeder Reihe, darüber die Fuge zur nächsten Abdeckung
      fest.flaecheZ(R(T, 0xfafafa), zAb + 0.003, xs, xs + 24 * TE, y - 0.052, y - 0.036, true);
      for (let i = 0; i < 24; i++) fest.flaecheZ(R(T, 0x7c838b), zAb + 0.006, xs + i * TE + 0.004, xs + (i + 1) * TE - 0.004, y - 0.046, y - 0.042, true);
      fest.flaecheZ(R(T, 0xb4bac1), zAb + 0.003, xa + 0.004, xm0 - 0.004, y + 0.1185, y + 0.1215, true);
      for (const x of [xa + 0.018, xm0 - 0.018]) fest.ton(0x9aa1a9).nimm(TS, new CylinderGeometry(0.006, 0.006, 0.004, 10), lage(x, y + 0.085, zAb + 0.002, Math.PI / 2, 0, 0));
    }

    interface Lampe {
      x: number;
      y: number;
      z: number;
      b: number;
      h: number;
    }
    interface Hebel {
      x: number;
      y: number;
      /** Breite als Vielfaches eines einpoligen Hebels */
      breit: number;
      /** Sekunde der Runde, in der er einschaltet */
      an: number;
      rot?: boolean;
      /** Der Fehlerstromschalter, der bei der Prüfung auslöst */
      fi?: boolean;
      lampe: number;
    }
    const lampenListe: Lampe[] = [];
    const hebelListe: Hebel[] = [];
    const lampe = (x: number, y: number, b = 0.007, h = 0.004, z = zNase + 0.003): number => lampenListe.push({ x, y, z, b, h }) - 1;
    const hebel = (x: number, y: number, breit: number, an: number, art: { rot?: boolean; fi?: boolean } = {}) => {
      hebelListe.push({ x, y, breit, an, lampe: lampe(x, y + 0.0195), ...art });
    };
    /** Gerät in einer Reihe: helle Nase, die durch den Schlitz der Abdeckung ragt. "von" und "breite" in Teilungseinheiten. */
    const nase = (reihe: number, von: number, breite: number, ton = 0xf3f4f5) => {
      const a = xs + von * TE + 0.0007;
      const b = xs + (von + breite) * TE - 0.0007;
      fest.quader(R(T, ton), a, b, reihen[reihe] - 0.025, reihen[reihe] + 0.025, zAb - 0.012, zNase, "-z");
      return { a, b, mitte: (a + b) / 2, y: reihen[reihe] };
    };
    /** Dunkler Schlitz, in dem der Hebel läuft */
    const schlitz = (x: number, y: number, breite: number) => fest.flaecheZ(dunkel, zNase + 0.003, x - breite / 2, x + breite / 2, y - 0.013, y + 0.013, true);
    /** Blindabdeckung für freie Plätze */
    const blind = (reihe: number, von: number, bis: number) => fest.flaecheZ(R(T, 0xd5d9dd), zAb + 0.003, xs + von * TE, xs + bis * TE, reihen[reihe] - 0.025, reihen[reihe] + 0.025, true);

    // Reihe 1: Überspannungsschutz, Hauptschalter, Netzteil
    const schutz = nase(0, 0, 4, 0xeef0f2);
    const schutzLampen = [0, 1, 2, 3].map((i) => lampe(schutz.a + (i + 0.5) * TE, schutz.y + 0.004, 0.009, 0.007));
    const haupt = nase(0, 5, 3, 0xe9ebed);
    schlitz(haupt.mitte, haupt.y, 0.04);
    hebel(haupt.mitte, haupt.y, 4.2, 0.85, { rot: true });
    const netzteil = nase(0, 9, 4, 0xd9dde1);
    const netzLampe = lampe(netzteil.a + 0.012, netzteil.y + 0.014, 0.006, 0.006);
    fest.flaecheZ(dunkel, zNase + 0.003, netzteil.a + 0.03, netzteil.b - 0.008, netzteil.y - 0.012, netzteil.y + 0.006, true);
    blind(0, 4, 5);
    blind(0, 8, 9);
    blind(0, 13, 24);

    // Reihen 2 bis 4: je ein Fehlerstromschalter und zwanzig Leitungsschutzschalter
    const automaten: { x: number; y: number }[] = [];
    for (let r = 1; r <= 3; r++) {
      const fi = nase(r, 0, 4);
      schlitz(fi.a + 1.3 * TE, fi.y, 0.026);
      hebel(fi.a + 1.3 * TE, fi.y, 2.6, 1.05 + (r - 1) * 0.1);
      // Prüftaste
      fest.quader(R(T, 0x9fb2c4), fi.b - 0.024, fi.b - 0.01, fi.y + 0.004, fi.y + 0.014, zNase, zNase + 0.0035, "-z");
      for (let i = 0; i < 20; i++) {
        const x = xs + (4.5 + i) * TE;
        hebel(x, reihen[r], 1, 1.5 + automaten.length * 0.04);
        automaten.push({ x, y: reihen[r] });
      }
    }
    // Reihe 5: Fehlerstromschalter, drei dreipolige Automaten (Herd, Wallbox, Wechselrichter), zwei Schaltaktoren
    {
      const fi = nase(4, 0, 4);
      schlitz(fi.a + 1.3 * TE, fi.y, 0.026);
      hebel(fi.a + 1.3 * TE, fi.y, 2.6, 1.35, { fi: true });
      fest.quader(R(T, 0x9fb2c4), fi.b - 0.024, fi.b - 0.01, fi.y + 0.004, fi.y + 0.014, zNase, zNase + 0.0035, "-z");
      for (let k = 0; k < 3; k++) {
        const d = nase(4, 4 + k * 3, 3);
        schlitz(d.mitte, d.y, 0.046);
        hebel(d.mitte, d.y, 5, 3.95 + k * 0.1);
      }
      blind(4, 13, 14);
      blind(4, 22, 24);
    }
    const aktorLampen: number[] = [];
    for (const von of [14, 18]) {
      const a = nase(4, von, 4, 0xe9ebed);
      for (let i = 0; i < 4; i++) {
        aktorLampen.push(lampe(a.a + 0.012 + i * 0.0186, a.y + 0.012, 0.006, 0.006));
        fest.flaecheZ(R(T, 0x5a6068), zNase + 0.003, a.a + 0.008 + i * 0.0186, a.a + 0.016 + i * 0.0186, a.y - 0.014, a.y - 0.006, true);
      }
    }
    // Klemmenreihe unten: Außenleiter grau, Neutralleiter blau, Schutzleiter grün-gelb
    for (let i = 0; i < 29; i++) {
      const x = xs + 0.008 + i * 0.0165;
      const ton = i < 14 ? 0xa9b0b7 : i < 21 ? 0x4a78b5 : 0x86b356;
      fest.quader(R(T, ton), x, x + 0.0155, klemmenY - 0.03, klemmenY + 0.03, zAb - 0.012, zAb + 0.012, "-z");
      if (i >= 21) fest.flaecheZ(R(T, 0xe2c84a), zAb + 0.015, x, x + 0.0155, klemmenY - 0.008, klemmenY + 0.008, true);
      for (const dy of [-0.02, 0.016]) fest.flaecheZ(R(T, 0x3a4047), zAb + 0.015, x + 0.005, x + 0.0105, klemmenY + dy, klemmenY + dy + 0.005, true);
    }

    /* ---------- Zählerfeld: zwei elektronische Zähler, darunter die Hauptsicherungen */
    const zPlatte = 0.4;
    fest.flaecheZ(R(T, 0xd9dde1), zPlatte, xm1, xd, 0.98, 1.66, true);
    fest.flaecheZ(abdeckung, zAb, xm1, xd, 1.66, y1 - 0.02, true);
    fest.flaecheY(R(T, 0xcfd4d9), 1.66, xm1, xd, zPlatte, zAb, false).flaecheY(R(T, 0xcfd4d9), 0.98, xm1, xd, zPlatte, zAb, true);
    fest.flaecheZ(R(T, 0xfafafa), zAb + 0.003, xm1 + 0.07, xd - 0.07, 1.895, 1.92, true);
    const hauptschlitz: Loch = { a0: 1.87, a1: 2.17, b0: 0.664, b1: 0.736 };
    for (const [a0, a1, b0, b1] of kacheln(xm1, xd, y0 + 0.02, 0.98, [hauptschlitz])) fest.flaecheZ(abdeckung, zAb, a0, a1, b0, b1, true);
    fest.flaecheZ(dunkel, zAb - 0.008, hauptschlitz.a0, hauptschlitz.a1, hauptschlitz.b0, hauptschlitz.b1, true);
    fest.flaecheZ(R(T, 0xfafafa), zAb + 0.003, 1.9, 2.14, 0.6, 0.62, true);
    [1.945, 2.095].forEach((x, k) => {
      fest.quader(R(T, 0xeef0f2), x - 0.065, x + 0.065, 0.67, 0.73, zAb - 0.012, zNase, "-z");
      schlitz(x, 0.7, 0.062);
      hebel(x, 0.7, 6.4, 0.5 + k * 0.14);
    });
    const zaehlerLampen: number[] = [];
    const zaehlerX = [1.888, 2.148];
    const zaehlerY = 1.32;
    for (const mx of zaehlerX) {
      const my = zaehlerY;
      const vorn = 0.4655;
      fest.ton(0xdfe3e7).nimm(TS, rund(0.19, 0.3, 0.064, 0.012), lage(mx, my, 0.4335));
      // Rahmen der Anzeige, Typenschild, Schnittstelle, Taste, Klemmendeckel mit Plombenschrauben
      fest.quader(R(T, 0x15181c), mx - 0.068, mx + 0.068, my + 0.058, my + 0.128, vorn, vorn + 0.0035, "-z");
      [0.092, 0.06, 0.078].forEach((breite, i) => fest.flaecheZ(R(T, 0x6c737b), vorn + 0.003, mx - 0.07, mx - 0.07 + breite, my + 0.036 - i * 0.009, my + 0.039 - i * 0.009, true));
      fest.ton(0xaab1b8).nimm(TS, new TorusGeometry(0.012, 0.003, 8, 20), lage(mx - 0.048, my - 0.022, vorn + 0.002));
      fest.ton(0x15181c).nimm(TS, new CircleGeometry(0.0095, 16), lage(mx - 0.048, my - 0.022, vorn + 0.0035));
      fest.ton(0x8fa0b3).nimm(TS, new CylinderGeometry(0.008, 0.008, 0.006, 14), lage(mx + 0.05, my - 0.022, vorn + 0.003, Math.PI / 2, 0, 0));
      zaehlerLampen.push(lampe(mx, my - 0.022, 0.007, 0.007, vorn + 0.003));
      fest.quader(R(T, 0xc6ccd2), mx - 0.085, mx + 0.085, my - 0.142, my - 0.07, vorn, vorn + 0.006, "-z");
      for (const dx of [-0.06, 0.06]) fest.ton(0x5a6068).nimm(TS, new CircleGeometry(0.006, 10), lage(mx + dx, my - 0.106, vorn + 0.009));
    }
    // Anzeigen beider Zähler auf einer Zeichenfläche
    const zaehlerbild = leinwand(512, 128);
    const zaehlerstoff = leuchte(0xffffff, { bild: zaehlerbild.t });
    {
      const felder = zaehlerX.map((mx, i) => {
        const p = new PlaneGeometry(0.122, 0.061).translate(mx, zaehlerY + 0.093, 0.4655 + 0.0067);
        const uv = p.getAttribute("uv");
        for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) + i) / 2);
        return p;
      });
      netz(mergeGeometries(felder) as BufferGeometry, zaehlerstoff.stoff);
    }
    const zeichneZaehler = (staende: string[], an: boolean) => {
      const g = zaehlerbild.g;
      if (!g) return;
      staende.forEach((text, i) => {
        const x = i * 256;
        g.fillStyle = an ? "#c9d6c6" : "#515a54";
        g.fillRect(x, 0, 256, 128);
        const tinte = an ? "#11181a" : "#2a312e";
        siebenSegment(g, text, x + 16, 24, 46, tinte);
        g.fillStyle = tinte;
        g.textBaseline = "alphabetic";
        g.font = `600 22px ${SCHRIFT}`;
        g.fillText("kWh", x + 192, 112);
        g.font = `600 18px ${SCHRIFT}`;
        g.fillText(i === 0 ? "1.8.0" : "2.8.0", x + 16, 112);
      });
      zaehlerbild.t.needsUpdate = true;
    };

    /* ---------- Hausanschluss links an der Rückwand, Hauptleitung zum Schrank, Potentialausgleich darunter */
    fest.ton(TON.grau).nimm(TS, rund(0.24, 0.44, 0.135, 0.012), lage(0.92, 1.08, 0.3715));
    fest.quader(R(T, 0x9ba2a9), 0.825, 1.015, 0.9, 1.26, 0.439, 0.443, "-z");
    fest.dreieck(R(T, 0xf2c230), [0.888, 1.045, 0.446], [0.952, 1.045, 0.446], [0.92, 1.1, 0.446]);
    for (const [x, y] of [[0.84, 0.915], [1.0, 1.245]] as const) fest.ton(0x3a4047).nimm(TS, new CircleGeometry(0.008, 10), lage(x, y, 0.446));
    zug(fest, R(T, 0x1c1f24), [[0.36, 0.01, 0.36], [0.36, 1.08, 0.36], [0.8, 1.08, 0.36]], 0.02, 10);
    stab(fest, R(T, 0xc6ccd2), [1.04, 1.1, 0.336], [x0, 1.1, 0.336], 0.016, 10);
    fest.quader(R(T, 0xd5d9dd), 1.6, 1.9, 0.19, 0.25, z0 + 0.003, z0 + 0.014, "-z");
    fest.quader(R(T, TON.metall), 1.62, 1.88, 0.208, 0.232, z0 + 0.014, z0 + 0.026, "-z");
    for (let i = 0; i < 6; i++) fest.ton(0x5a6068).nimm(TS, new CircleGeometry(0.006, 8), lage(1.645 + i * 0.042, 0.22, z0 + 0.029));
    stab(fest, R(T, 0x86b356), [1.75, 0.208, z0 + 0.02], [1.75, 0.01, z0 + 0.02], 0.007, 8);

    /* ---------- Türen: zwei Flügel, Band außen */
    const tuerL = new Group();
    tuerL.position.set(x0, 0, zT);
    const tuerR = new Group();
    tuerR.position.set(x1, 0, zT);
    gruppe.add(tuerL, tuerR);
    const fluegel = (links: boolean) => {
      const s = new Sammler();
      const blech = R(T, 0xf2f3f4);
      const kante = R(T, 0xd9dde1);
      /** Von bis, gemessen vom Band */
      const von = (a: number, b: number): [number, number] => (links ? [a, b] : [-b, -a]);
      s.quader(blech, ...von(0.002, 0.548), y0 + 0.003, y1 - 0.003, 0.002, 0.018);
      // Falz innen: gibt dem offenen Flügel Tiefe
      s.quader(kante, ...von(0.03, 0.52), y1 - 0.06, y1 - 0.035, -0.012, 0.002, "+z").quader(kante, ...von(0.03, 0.52), y0 + 0.035, y0 + 0.06, -0.012, 0.002, "+z");
      s.quader(kante, ...von(0.03, 0.055), y0 + 0.06, y1 - 0.06, -0.012, 0.002, "+z+y-y").quader(kante, ...von(0.495, 0.52), y0 + 0.06, y1 - 0.06, -0.012, 0.002, "+z+y-y");
      // Lüftungsschlitze oben und unten
      for (const yy of [y1 - 0.2, y0 + 0.09]) for (let i = 0; i < 6; i++) s.flaecheZ(R(T, 0x4b5159), 0.021, ...von(0.19, 0.36), yy + i * 0.018, yy + i * 0.018 + 0.007, true);
      // Bänder
      for (const yy of [y0 + 0.2, (y0 + y1) / 2, y1 - 0.2]) s.ton(0xb8bcc1).nimm(TS, new CylinderGeometry(0.009, 0.009, 0.07, 10), lage(0, yy, 0.009));
      return s;
    };
    {
      const s = fluegel(true);
      // Plantasche innen mit Unterlagen
      s.quader(R(T, 0xb9bfc6), 0.13, 0.43, 0.95, 1.18, -0.016, 0.002, "+z");
      s.flaecheZ(R(T, 0xfafafa), -0.008, 0.15, 0.41, 1.18, 1.25, false);
      teil(s, tuerL);
    }
    {
      const s = fluegel(false);
      // Schloss mit Drehgriff an der Kante zur Mitte
      s.quader(R(T, 0x23272e), -0.522, -0.49, 1.13, 1.27, 0.018, 0.026, "-z");
      s.ton(0x23272e).nimm(TS, new CylinderGeometry(0.013, 0.013, 0.014, 14), lage(-0.506, 1.2, 0.033, Math.PI / 2, 0, 0));
      s.quader(R(T, 0x23272e), -0.512, -0.5, 1.165, 1.235, 0.04, 0.048);
      teil(s, tuerR);
    }

    /* ---------- Automaten, Hebel und Lämpchen als Vielfache */
    const nasenform = mergeGeometries([faerbe(new BoxGeometry(TE - 0.0014, 0.05, 0.028), 0xf3f4f5), faerbe(new PlaneGeometry(0.0085, 0.026).translate(0, 0, 0.0172), 0x23272e)]) as BufferGeometry;
    const automatennetz = new InstancedMesh(merke(nasenform), raumstoff(T), automaten.length);
    automaten.forEach((p, i) => automatennetz.setMatrixAt(i, m4.makeTranslation(p.x, p.y, zNase - 0.014)));
    gruppe.add(automatennetz);
    const hebelnetz = new InstancedMesh(merke(faerbe(new BoxGeometry(0.0085, 0.011, 0.02).translate(0, 0, 0.01), 0xffffff)), raumstoff(T), hebelListe.length);
    {
      const grau = new Color(0x2d3238);
      const rot = new Color(ROT);
      hebelListe.forEach((h, i) => hebelnetz.setColorAt(i, h.rot ? rot : grau));
    }
    gruppe.add(hebelnetz);
    const lampen = lichter(lampenListe.length, new BoxGeometry(1, 1, 1));
    lampenListe.forEach((l, i) => lampen.lege(i, m4.makeScale(l.b, l.h, 0.002).setPosition(l.x, l.y, l.z + 0.001)));

    /* ---------- Bewegung des Schranks */
    const farbeAus = new Color(0x14171a);
    const farbeGruen = new Color(GRUEN);
    const farbeRot = new Color(ROT);
    /** Dauer einer Runde und Beginn der Welle, in der alles abschaltet */
    const RUNDE = 14;
    const AUS = 12.3;
    let vKraft = 0;
    let vZeit = 0;
    let pKraft = 0;
    /** Bei der Prüfung löst der Fehlerstromschalter aus: 1 = ausgelöst */
    let pAusgeloest = 0;
    let energie = 0;
    let zeitVorher = 0;
    let gezeichnet = "";
    const zahl = (wert: number, stellen: number) => (Math.floor(wert * 10) / 10).toFixed(1).replace(".", ",").padStart(stellen + 2, "0");
    const wende = () => {
      const phase = vZeit % RUNDE;
      const vAn = rampe(vKraft, 0.35, 0.85);
      const pAn = weich(pKraft);
      const wach = Math.max(weich(vKraft), pAn);
      let last = 0;
      hebelListe.forEach((h, i) => {
        const auf = rampe(phase, h.an, h.an + 0.13);
        const ende = AUS + (1 - h.an / 4.3) * 0.5;
        const reihe = vAn * auf * (1 - rampe(phase, ende, ende + 0.12));
        const ein = Math.max(reihe, pAn * (h.fi ? 1 - pAusgeloest : 1));
        last += reihe;
        hebelnetz.setMatrixAt(i, m4.makeRotationX(mische(0.6, -0.6, ein)).scale(v3.set(h.breit, 1, 1)).setPosition(h.x, h.y, zNase - 0.006));
        lampen.mische(h.lampe, farbeAus, h.rot ? farbeRot : farbeGruen, ein);
      });
      last /= hebelListe.length;
      hebelnetz.instanceMatrix.needsUpdate = true;
      for (const l of schutzLampen) lampen.mische(l, farbeAus, farbeGruen, 0.25 + 0.75 * wach);
      lampen.mische(netzLampe, farbeAus, farbeGruen, wach);
      aktorLampen.forEach((l, i) => {
        const an = 4.3 + i * 0.07;
        lampen.mische(l, farbeAus, farbeGruen, Math.max(vAn * rampe(phase, an, an + 0.1) * (1 - rampe(phase, AUS, AUS + 0.2)), pAn));
      });
      // Der Zähler läuft: Je mehr Stromkreise an sind, desto schneller zählt er und desto schneller blinkt seine Leuchte
      energie += klemme(vZeit - zeitVorher, 0, 0.1) * last;
      zeitVorher = vZeit;
      zaehlerLampen.forEach((l, i) => lampen.mische(l, farbeAus, farbeRot, wach > 0.5 && last > 0.02 && (energie * (i === 0 ? 2.2 : 0.9)) % 1 < 0.28 ? 1 : 0.12 * wach));
      lampen.fertig();
      const staende = [zahl(12345.6 + energie * 0.3, 6), zahl(4208.3 + energie * 0.1, 6)];
      const schluessel = `${staende.join("|")}|${wach > 0.3}`;
      if (schluessel !== gezeichnet) {
        gezeichnet = schluessel;
        zeichneZaehler(staende, wach > 0.3);
      }
      zaehlerstoff.helle(wach, 0.3);
      // Der linke Flügel öffnet für beide Leistungen, der rechte nur für den Verteilerbau, und etwas später
      tuerL.rotation.y = -1.9 * wach;
      tuerR.rotation.y = 1.75 * weich(vKraft * 1.4 - 0.4);
    };

    const vUhr = uhr();
    liste.push({
      id: "verteilerbau",
      griffe: [kasten(x0 - 0.05, x1 + 0.05, y0 - 0.05, y1 + 0.05, z0, 0.78)],
      schritt: (kraft, seit) => {
        vKraft = kraft;
        vZeit = vUhr(kraft, seit);
        wende();
      },
    });

    /* ============================================================ 6 Prüfung: Installationstester am Verteiler */
    // Rollwagen: zwei Böden mit Rand, vier Rohre, Rollen
    const wx0 = 2.55;
    const wx1 = 3.1;
    const wz0 = 0.55;
    const wz1 = 1.0;
    const wagen = R(T, 0x4b5159);
    for (const y of [0.28, 0.915]) {
      fest.quader(R(T, TON.mittel), wx0, wx1, y, y + 0.025, wz0, wz1);
      fest.quader(wagen, wx0, wx1, y + 0.025, y + 0.05, wz0, wz0 + 0.012, "-y").quader(wagen, wx0, wx0 + 0.012, y + 0.025, y + 0.05, wz0 + 0.012, wz1, "-y-z").quader(wagen, wx1 - 0.012, wx1, y + 0.025, y + 0.05, wz0 + 0.012, wz1, "-y-z");
    }
    for (const [x, z] of [[wx0 + 0.022, wz0 + 0.022], [wx1 - 0.022, wz0 + 0.022], [wx0 + 0.022, wz1 - 0.022], [wx1 - 0.022, wz1 - 0.022]] as const) {
      stab(fest, wagen, [x, 0.09, z], [x, 0.93, z], 0.014, 10);
      fest.ton(0x16181b).nimm(TS, new CylinderGeometry(0.045, 0.045, 0.03, 16), lage(x, 0.047, z, 0, 0, Math.PI / 2));
    }
    // Messkoffer auf dem unteren Boden
    fest.ton(0x30353c).nimm(TS, rund(0.42, 0.2, 0.3, 0.02), lage(2.83, 0.408, 0.775));
    for (const x of [2.72, 2.94]) fest.quader(R(T, ROT), x - 0.018, x + 0.018, 0.43, 0.465, 0.925, 0.932, "-z");
    fest.quader(R(T, 0x16181b), 2.76, 2.9, 0.508, 0.522, 0.76, 0.79, "-y");

    // Der Tester: Gehäuse im Gummischutz, Anzeige, Drehschalter, Taste "Test". Er lehnt auf seinem Aufsteller.
    const geraet = new Group();
    geraet.rotation.order = "YXZ";
    geraet.position.set(2.72, 0.992, 0.82);
    geraet.rotation.set(-0.6, 0.3, 0);
    gruppe.add(geraet);
    {
      const k = new Sammler();
      k.ton(0x30353c).nimm(TS, rund(0.275, 0.205, 0.075, 0.02), lage(0, 0.095, -0.0375));
      k.ton(0xe8eaec).nimm(TS, rund(0.245, 0.175, 0.012, 0.006), lage(0, 0.095, 0.0005));
      k.quader(st(TS, 0x15181c), -0.118, 0.032, 0.085, 0.172, 0.0065, 0.0105, "-z");
      for (let i = 0; i < 4; i++) k.quader(st(TS, 0x8a9199), -0.112 + i * 0.037, -0.084 + i * 0.037, 0.03, 0.046, 0.0065, 0.0105, "-z");
      k.ton(ROT).nimm(TS, new CylinderGeometry(0.019, 0.019, 0.006, 20), lage(0.078, 0.04, 0.0095, Math.PI / 2, 0, 0));
      k.ton(0xcdd2d7).nimm(TS, new CylinderGeometry(0.044, 0.044, 0.003, 28), lage(0.078, 0.122, 0.008, Math.PI / 2, 0, 0));
      [-0.06, -0.025].forEach((x, i) => k.ton(i === 0 ? ROT : 0x1b1e23).nimm(TS, new CylinderGeometry(0.011, 0.011, 0.02, 12), lage(x, 0.203, -0.03)));
      k.ton(0x30353c).nimm(TS, new BoxGeometry(0.16, 0.012, 0.15), lage(0, 0.035, -0.125, 1.0, 0, 0));
      teil(k, geraet);
    }
    const drehschalter = new Group();
    drehschalter.position.set(0.078, 0.122, 0.0095);
    geraet.add(drehschalter);
    {
      const k = new Sammler();
      k.ton(0x23272e).nimm(TS, new CylinderGeometry(0.03, 0.034, 0.016, 28), lage(0, 0, 0.008, Math.PI / 2, 0, 0));
      k.quader(st(TS, 0xf4f4f2), -0.003, 0.003, 0.006, 0.03, 0.016, 0.0195, "-z");
      teil(k, drehschalter);
    }
    const anzeige = leinwand(352, 200);
    const anzeigestoff = leuchte(0xffffff, { bild: anzeige.t });
    netz(new PlaneGeometry(0.14, 0.0795).translate(-0.043, 0.1285, 0.0138), anzeigestoff.stoff, geraet);
    const MESSUNGEN = [
      { name: "ZS", zusatz: "Schleife", wert: "0,42", vor: "", einheit: "Ω", von: 0.5, bis: 1.6 },
      { name: "RISO", zusatz: "500 V", wert: "999", vor: ">", einheit: "MΩ", von: 1.9, bis: 3.0 },
      { name: "RCD", zusatz: "30 mA", wert: "24", vor: "", einheit: "ms", von: 3.3, bis: 4.2 },
    ];
    const zeichneAnzeige = (nr: number, lauf: number, fertig: boolean, an: boolean) => {
      const g = anzeige.g;
      if (!g) return;
      const tinte = "#141b1d";
      g.fillStyle = an ? "#dbe7d9" : "#6f7a72";
      g.fillRect(0, 0, 352, 200);
      if (!an) {
        anzeige.t.needsUpdate = true;
        return;
      }
      g.textBaseline = "alphabetic";
      if (fertig) {
        // Alle drei Messungen bestanden
        g.fillStyle = "#1e7b4a";
        g.beginPath();
        g.arc(88, 100, 56, 0, Math.PI * 2);
        g.fill();
        haken(g, 88, 102, 62, "#ffffff", 13);
        g.fillStyle = tinte;
        g.font = `700 54px ${SCHRIFT}`;
        g.fillText("3 / 3", 178, 104);
        g.font = `600 24px ${SCHRIFT}`;
        g.fillText("bestanden", 178, 142);
      } else {
        const m = MESSUNGEN[Math.max(0, nr)];
        g.fillStyle = tinte;
        g.font = `700 30px ${SCHRIFT}`;
        g.fillText(m.name, 16, 38);
        g.font = `500 21px ${SCHRIFT}`;
        g.fillText(m.zusatz, 22 + g.measureText(m.name).width * 1.45, 38);
        g.fillRect(16, 50, 320, 2);
        const misst = nr < 0 || lauf < 1;
        if (m.vor && !misst) {
          g.font = `700 60px ${SCHRIFT}`;
          g.fillText(m.vor, 18, 132);
        }
        const ende = siebenSegment(g, misst ? "---" : m.wert, m.vor ? 62 : 22, 70, 72, tinte);
        g.fillStyle = tinte;
        g.font = `600 34px ${SCHRIFT}`;
        g.fillText(m.einheit, ende + 2, 142);
        if (misst) {
          // Balken der laufenden Messung
          g.strokeStyle = tinte;
          g.lineWidth = 2;
          g.strokeRect(17, 166, 318, 18);
          g.fillRect(20, 169, 312 * (nr < 0 ? 0 : lauf), 12);
        } else {
          g.fillStyle = "#1e7b4a";
          rundesRechteck(g, 232, 160, 104, 30, 15);
          g.fill();
          haken(g, 254, 176, 18, "#ffffff", 4);
          g.fillStyle = "#ffffff";
          g.font = `700 20px ${SCHRIFT}`;
          g.fillText("OK", 276, 183);
        }
      }
      anzeige.t.needsUpdate = true;
    };

    // Prüfprotokoll auf dem Klemmbrett: Nach jeder Messung kommt ein Haken dazu, am Ende die Unterschrift
    fest.quader(R(T, 0x4b5159), 2.875, 3.082, 0.943, 0.95, 0.6, 0.9, "-y");
    fest.quader(R(T, TON.mittel), 2.94, 3.02, 0.95, 0.962, 0.602, 0.632, "-y");
    const blatt = leinwand(256, 360);
    const blattstoff = eigen(new MeshStandardMaterial({ map: blatt.t, roughness: 0.9, emissive: 0xffffff, emissiveMap: blatt.t, emissiveIntensity: 0.22 }));
    netz(new PlaneGeometry(0.19, 0.267).rotateX(-Math.PI / 2).translate(2.978, 0.9535, 0.762), blattstoff).receiveShadow = true;
    const zeichneBlatt = (haken3: number, unterschrift: boolean) => {
      const g = blatt.g;
      if (!g) return;
      g.fillStyle = "#fbfbf8";
      g.fillRect(0, 0, 256, 360);
      g.fillStyle = "#30353c";
      g.fillRect(20, 44, 150, 12);
      g.fillStyle = "#9aa2aa";
      g.fillRect(20, 66, 216, 4);
      g.fillRect(20, 78, 170, 4);
      for (let i = 0; i < 3; i++) {
        const y = 116 + i * 58;
        g.strokeStyle = "#30353c";
        g.lineWidth = 3;
        g.strokeRect(22, y, 30, 30);
        g.fillStyle = "#9aa2aa";
        g.fillRect(68, y + 5, 150, 5);
        g.fillRect(68, y + 19, 104, 5);
        if (i < haken3) haken(g, 38, y + 14, 30, "#1e7b4a", 6);
      }
      g.fillStyle = "#30353c";
      g.fillRect(20, 328, 130, 2);
      if (unterschrift) {
        g.strokeStyle = "#1d2b4f";
        g.lineWidth = 3;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(26, 318);
        g.bezierCurveTo(46, 282, 54, 330, 72, 304);
        g.bezierCurveTo(84, 288, 92, 326, 108, 306);
        g.bezierCurveTo(120, 296, 126, 316, 144, 300);
        g.stroke();
      }
      blatt.t.needsUpdate = true;
    };

    // Prüfplakette: springt am Ende auf den rechten Türflügel
    const plakettenbild = leinwand(128, 128);
    if (plakettenbild.g) {
      const g = plakettenbild.g;
      g.fillStyle = "#d70036";
      g.beginPath();
      g.arc(64, 64, 63, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#ffffff";
      g.lineWidth = 4;
      g.beginPath();
      g.arc(64, 64, 45, 0, Math.PI * 2);
      g.stroke();
      for (let i = 0; i < 12; i++) {
        const w = (i / 12) * Math.PI * 2;
        g.beginPath();
        g.moveTo(64 + Math.cos(w) * 50, 64 + Math.sin(w) * 50);
        g.lineTo(64 + Math.cos(w) * 58, 64 + Math.sin(w) * 58);
        g.stroke();
      }
      haken(g, 64, 66, 44, "#ffffff", 10);
      plakettenbild.t.needsUpdate = true;
    }
    const plakette = netz(new CircleGeometry(0.046, 36), leuchte(0xffffff, { bild: plakettenbild.t }).stoff, tuerR);
    plakette.position.set(-0.27, 1.5, 0.0215);

    // Messleitungen: Sie liegen nur während der Prüfung am Schrank. Dann wachsen sie vom Tester zur Klemmenreihe,
    // und die Prüfspitzen setzen auf. In Ruhe ist die Tür zu, und nichts ragt hindurch.
    geraet.updateMatrix();
    const richtung = new Vector3(0.42, 0.22, 1).normalize();
    const spitzen = new Group();
    gruppe.add(spitzen);
    const leitungen: { netz: Mesh; ecken: number }[] = [];
    {
      const s = new Sammler();
      [
        { x: 1.5, ton: ROT, buchse: -0.06 },
        { x: 1.585, ton: 0x1b1e23, buchse: -0.025 },
      ].forEach((l, i) => {
        const spitze = new Vector3(l.x, klemmenY + 0.012, zAb + 0.014);
        const griff0 = spitze.clone().addScaledVector(richtung, 0.035);
        const griff1 = spitze.clone().addScaledVector(richtung, 0.15);
        const p = (v: Vector3): P3 => [v.x, v.y, v.z];
        stab(s, R(T, TON.mittel), p(spitze), p(griff0), 0.003, 6);
        stab(s, R(T, l.ton), p(griff0), p(griff1), 0.009, 10);
        s.ton(l.ton).nimm(TS, new SphereGeometry(0.013, 10, 8), lage(griff0.x, griff0.y, griff0.z));
        const buchse = new Vector3(l.buchse, 0.212, -0.03).applyMatrix4(geraet.matrix);
        const kurve = new CatmullRomCurve3([
          buchse,
          new Vector3(2.62, 1.1, 0.8 - i * 0.02),
          new Vector3(2.535, 0.99, 0.9 - i * 0.04),
          new Vector3(2.42, 0.52 + i * 0.03, 1.0 - i * 0.05),
          new Vector3(2.05 + i * 0.06, 0.4, 0.98),
          griff1.clone().add(new Vector3(0.12, -0.16, 0.2)),
          griff1,
        ]);
        const rohr = new Sammler().ton(l.ton).nimm(TS, new TubeGeometry(kurve, 64, 0.0045, 6)).geometrie(TS);
        const n = new Mesh(merke(rohr), raumstoff(T));
        gruppe.add(n);
        leitungen.push({ netz: n, ecken: rohr.getAttribute("position").count });
      });
      teil(s, spitzen);
    }
    /** Legt die Messleitungen aus: 0 = aufgeräumt, 1 = am Schrank */
    const legeLeitungen = (anteil: number) => {
      for (const l of leitungen) {
        l.netz.visible = anteil > 0.003;
        // Ein Rohrstück hat 36 Ecken: immer nur ganze Stücke zeichnen
        l.netz.geometry.setDrawRange(0, Math.floor((anteil * l.ecken) / 36) * 36);
      }
      spitzen.visible = anteil > 0.985;
    };

    const pUhr = uhr();
    const PRUEFRUNDE = 9.4;
    let anzeigeGezeichnet = "";
    let blattGezeichnet = "";
    liste.push({
      id: "pruefung",
      griffe: [kasten(2.5, 3.15, 0, 1.3, 0.5, 1.05)],
      schritt: (kraft, seit) => {
        pKraft = kraft;
        const phase = pUhr(kraft, seit) % PRUEFRUNDE;
        const wach = weich(kraft);
        let nr = -1;
        let lauf = 0;
        let bestanden = 0;
        MESSUNGEN.forEach((m, i) => {
          if (phase >= m.von) {
            nr = i;
            lauf = klemme((phase - m.von) / (m.bis - m.von));
          }
          if (phase >= m.bis) bestanden = i + 1;
        });
        const fertig = phase >= 4.45 && phase < 8.8;
        if (phase >= 8.8) {
          nr = -1;
          bestanden = 0;
        }
        // Beim dritten Schritt löst der Fehlerstromschalter aus und wird danach wieder eingeschaltet
        pAusgeloest = rampe(phase, 3.95, 4.03) - rampe(phase, 4.7, 4.85);
        const a = [-0.9, -0.2, 0.5];
        drehschalter.rotation.z = -(a[0] + (a[1] - a[0]) * rampe(phase, 1.62, 1.88) + (a[2] - a[1]) * rampe(phase, 3.02, 3.28) - (a[2] - a[0]) * rampe(phase, 8.85, 9.3));
        const bild = kraft <= 0.02 ? "aus" : `${fertig}|${nr}|${Math.floor(lauf * 16)}`;
        if (bild !== anzeigeGezeichnet) {
          anzeigeGezeichnet = bild;
          zeichneAnzeige(nr, lauf, fertig, kraft > 0.02);
        }
        anzeigestoff.helle(wach, 0.16);
        const unterschrift = phase >= 4.95 && phase < 8.8;
        const seite = kraft <= 0.02 ? "leer" : `${bestanden}|${unterschrift}`;
        if (seite !== blattGezeichnet) {
          blattGezeichnet = seite;
          zeichneBlatt(kraft <= 0.02 ? 0 : bestanden, kraft > 0.02 && unterschrift);
        }
        // Plakette: klebt mit kurzem Überschwingen auf, verschwindet vor der nächsten Runde
        const u = klemme((phase - 4.6) / 0.32);
        const klebt = (u < 1 ? weich(u) * (1 + 0.28 * Math.sin(u * Math.PI)) : 1) * (1 - rampe(phase, 8.8, 9.0)) * rampe(kraft, 0.2, 0.7);
        plakette.visible = klebt > 0.005;
        plakette.scale.setScalar(Math.max(0.001, klebt));
        legeLeitungen(rampe(kraft, 0.5, 1));
        wende();
      },
    });
  }

  await pause();

  /* ============================================================ 2 Wallbox mit Auto */
  {
    const T: RaumId = "garage";
    const TS = RAEUME.garage.stoff;
    const ax0 = 1.36;
    const ax1 = 3.16;
    /** z-Stelle der hinteren Stoßstange. Das Auto steht mit der Front zum Tor. */
    const heck = 2.75;
    const mitte = (ax0 + ax1) / 2;

    /**
     * Karosserie aus dem Seitenriss: Der Umriss wird über die Wagenbreite gezogen, die Längskanten sind gerundet.
     * Im Umriss läuft x vom Heck (0) nach vorn, gespiegelt, damit die Front nach der Drehung zum Tor zeigt.
     */
    const ziehe = (umriss: Shape, x0: number, x1: number, kante: number, ton: number) => {
      const roh = new ExtrudeGeometry(umriss, { depth: x1 - x0 - 2 * kante, bevelEnabled: true, bevelThickness: kante, bevelSize: kante * 0.75, bevelOffset: -kante * 0.75, bevelSegments: 4, curveSegments: 14, steps: 1 });
      roh.rotateY(Math.PI / 2);
      const glatt = toCreasedNormals(roh, 0.62);
      fest.ton(ton).nimm(TS, glatt, lage(x0 + kante, 0, heck));
      roh.dispose();
      glatt.dispose();
    };
    const karosse = new Shape();
    karosse.moveTo(-0.06, 0.24);
    karosse.lineTo(-0.4, 0.24);
    karosse.absarc(-0.78, 0.33, 0.385, -0.236, Math.PI + 0.236, false);
    karosse.lineTo(-2.92, 0.24);
    karosse.absarc(-3.3, 0.33, 0.385, -0.236, Math.PI + 0.236, false);
    karosse.lineTo(-4.0, 0.24);
    karosse.quadraticCurveTo(-4.1, 0.24, -4.1, 0.36);
    karosse.lineTo(-4.1, 0.58);
    karosse.quadraticCurveTo(-4.1, 0.74, -3.96, 0.78);
    karosse.quadraticCurveTo(-3.4, 0.9, -2.92, 0.96);
    karosse.lineTo(-0.42, 1.0);
    karosse.quadraticCurveTo(-0.06, 1.0, -0.03, 0.84);
    karosse.lineTo(0, 0.5);
    karosse.quadraticCurveTo(0, 0.26, -0.06, 0.24);
    ziehe(karosse, ax0, ax1, 0.07, TON.auto);
    // Kabine in Wagenfarbe, schmaler als der Wagen. Die Scheiben sitzen als dunkle Flächen davor.
    const kabine = new Shape();
    kabine.moveTo(-2.96, 0.93);
    kabine.lineTo(-2.2, 1.47);
    kabine.quadraticCurveTo(-1.5, 1.57, -0.8, 1.47);
    kabine.lineTo(-0.22, 1.0);
    kabine.lineTo(-0.22, 0.93);
    const kx0 = ax0 + 0.13;
    const kx1 = ax1 - 0.13;
    ziehe(kabine, kx0, kx1, 0.1, TON.auto);
    const scheibe = R(T, TON.autoglas);
    /** Punkt der Karosserie: s vom Heck nach vorn, y Höhe, x quer */
    const k = (x: number, s: number, y: number): P3 => [x, y, heck + s];
    // Frontscheibe und Heckscheibe liegen 4 mm vor den schrägen Flächen der Kabine
    {
      const [nz, ny] = [0.579 * 0.004, 0.815 * 0.004];
      const unten: [number, number] = [2.876 + nz, 0.99 + ny];
      const oben: [number, number] = [2.27 + nz, 1.42 + ny];
      fest.viereck(scheibe, k(kx0 + 0.12, ...unten), k(kx1 - 0.12, ...unten), k(kx1 - 0.14, ...oben), k(kx0 + 0.14, ...oben));
    }
    {
      const [nz, ny] = [-0.63 * 0.004, 0.777 * 0.004];
      const unten: [number, number] = [0.294 + nz, 1.06 + ny];
      const oben: [number, number] = [0.738 + nz, 1.42 + ny];
      fest.viereck(scheibe, k(kx1 - 0.12, ...unten), k(kx0 + 0.12, ...unten), k(kx0 + 0.14, ...oben), k(kx1 - 0.14, ...oben));
    }
    // Seitenscheiben: vorn und hinten, dazwischen bleibt die Säule stehen
    for (const seite of [-1, 1]) {
      const x = seite < 0 ? kx0 - 0.004 : kx1 + 0.004;
      const vorn: [number, number][] = [[1.58, 1.03], [2.62, 1.03], [2.15, 1.36], [1.58, 1.4]];
      const hinten: [number, number][] = [[0.46, 1.03], [1.5, 1.03], [1.5, 1.4], [0.86, 1.36]];
      for (const feld of [vorn, hinten]) {
        const ecken = feld.map(([s, y]) => k(x, s, y));
        // Von außen gesehen gegen den Uhrzeigersinn: links andersherum als rechts
        if (seite > 0) fest.viereck(scheibe, ecken[1], ecken[0], ecken[3], ecken[2]);
        else fest.viereck(scheibe, ecken[0], ecken[1], ecken[2], ecken[3]);
      }
    }
    // Unterboden: verschließt die Radkästen
    fest.quader(R(T, 0x16181b), ax0 + 0.07, ax1 - 0.07, 0.19, 0.74, heck + 0.3, heck + 3.85, "+y");
    // Räder mit Felgen
    for (const z of [heck + 0.78, heck + 3.3]) {
      for (const seite of [-1, 1]) {
        const x = seite < 0 ? ax0 + 0.123 : ax1 - 0.123;
        fest.ton(TON.reifen).nimm(TS, new CylinderGeometry(0.335, 0.335, 0.225, 28), lage(x, 0.335, z, 0, 0, Math.PI / 2));
        fest.ton(0xc4c9cf).nimm(TS, new CylinderGeometry(0.215, 0.215, 0.231, 24), lage(x, 0.335, z, 0, 0, Math.PI / 2));
        fest.ton(0x8a9199).nimm(TS, new CylinderGeometry(0.045, 0.045, 0.24, 14), lage(x, 0.335, z, 0, 0, Math.PI / 2));
        // Fünf dunkle Felder zwischen den Speichen, nur auf der Außenseite
        for (let k = 0; k < 5; k++) {
          const w = ((k * 72 + 18) * Math.PI) / 180;
          fest.ton(0x23272e).nimm(TS, new BoxGeometry(0.004, 0.11, 0.072), lage(x + seite * 0.1185, 0.335 + Math.sin(w) * 0.125, z + Math.cos(w) * 0.125, Math.PI / 2 - w, 0, 0));
        }
      }
    }
    // Front: Lufteinlass, Kennzeichen, Spiegel
    const bug = heck + 4.1;
    fest.quader(R(T, 0x16181b), ax0 + 0.42, ax1 - 0.42, 0.37, 0.43, bug, bug + 0.004, "-z");
    fest.quader(R(T, 0x23272e), mitte - 0.275, mitte + 0.275, 0.445, 0.575, bug, bug + 0.004, "-z");
    fest.flaecheZ(R(T, 0xf4f6f8), bug + 0.007, mitte - 0.26, mitte + 0.26, 0.458, 0.562, true);
    for (const x of [ax0 - 0.03, ax1 + 0.03]) fest.ton(TON.auto).nimm(TS, rund(0.1, 0.07, 0.16, 0.025), lage(x, 1.03, heck + 2.74));
    // Scheinwerfer: dunkles Gehäuse, darin ein schmales Tagfahrlicht. Beides folgt der Wölbung der Front.
    for (const x of [ax0 + 0.34, ax1 - 0.34]) fest.ton(0x16181b).nimm(TS, new BoxGeometry(0.4, 0.07, 0.012), lage(x, 0.686, heck + 4.0745, -0.33, 0, 0));
    const scheinwerfer = leuchte(0xf4fbff);
    netz(
      mergeGeometries([ax0 + 0.34, ax1 - 0.34].map((x) => new BoxGeometry(0.34, 0.026, 0.012).applyMatrix4(lage(x, 0.69, heck + 4.0815, -0.33, 0, 0)))) as BufferGeometry,
      scheinwerfer.stoff,
    );
    // Ladeanschluss vorn links: offene Klappe, Stecker mit Griff
    const lx = ax0 + 0.45;
    const ly = 0.62;
    fest.ton(0x16181b).nimm(TS, new CylinderGeometry(0.058, 0.058, 0.006, 24), lage(lx, ly, bug, Math.PI / 2, 0, 0));
    fest.ton(0x30353c).nimm(TS, new CylinderGeometry(0.036, 0.036, 0.09, 18), lage(lx, ly, bug + 0.048, Math.PI / 2, 0, 0));
    fest.ton(0x23272e).nimm(TS, rund(0.062, 0.12, 0.1, 0.022), lage(lx, ly - 0.04, bug + 0.135));
    fest.ton(TON.auto).nimm(TS, new BoxGeometry(0.14, 0.01, 0.11), lage(lx, ly + 0.092, bug + 0.05, -0.3, 0, 0));

    // Wallbox an der linken Wand: Gehäuse mit runden Kanten, dunkle Glasfront, Halter für den Stecker
    const wand = M.W;
    fest.quader(R(T, 0x30353c), wand + 0.003, wand + 0.018, 1.06, 1.48, 6.37, 6.63, "-x");
    fest.ton(0xf2f3f4).nimm(TS, rund(0.115, 0.44, 0.3, 0.035), lage(wand + 0.0755, 1.27, 6.5));
    fest.ton(0x1c1f24).nimm(TS, rund(0.012, 0.36, 0.22, 0.006), lage(wand + 0.137, 1.275, 6.5));
    fest.ton(0x30353c).nimm(TS, rund(0.07, 0.1, 0.09, 0.02), lage(wand + 0.04, 1.15, 6.22));
    stab(fest, R(T, 0x1c1f24), [wand + 0.075, 1.07, 6.5], [wand + 0.075, 1.0, 6.5], 0.024, 12);
    const front = wand + 0.143;

    // Ladekabel: hängt von der Wallbox herab, liegt auf dem Boden und steckt in der Front
    const kabel = kurveDurch([
      [wand + 0.075, 1.02, 6.5],
      [wand + 0.08, 0.78, 6.51],
      [0.42, 0.3, 6.56],
      [0.62, 0.05, 6.72],
      [1.05, 0.03, 6.98],
      [1.5, 0.035, 7.13],
      [lx - 0.04, 0.2, bug + 0.26],
      [lx, ly - 0.1, bug + 0.14],
    ]);
    fest.ton(0x1c1f24).nimm(TS, new TubeGeometry(kabel, 80, 0.016, 8));
    const strom = laeufer([kabel], 7, GRUEN, 0.024);

    // Leuchtring an der Wallbox und am Ladeanschluss: weiß heißt verbunden, grün heißt, das Auto lädt
    const ringstoff = eigen(new MeshBasicMaterial({ color: 0xffffff, toneMapped: false, side: DoubleSide }));
    netz(mergeGeometries([new RingGeometry(0.05, 0.066, 44).rotateY(Math.PI / 2).translate(front + 0.0035, 1.335, 6.5), new RingGeometry(0.061, 0.074, 36).translate(lx, ly, bug + 0.0065)]) as BufferGeometry, ringstoff);
    const felder = lichter(5, new BoxGeometry(1, 1, 1));
    // Wer vor der Wand steht, liest von links nach rechts: Das erste Feld sitzt bei größerem z
    for (let i = 0; i < 5; i++) felder.lege(i, m4.makeScale(0.002, 0.014, 0.024).setPosition(front + 0.0035, 1.17, 6.56 - i * 0.03));
    const kalt = new Color(0xdfeaf2);
    const gruen = new Color(GRUEN);
    const dunkel = new Color(0x15181b);

    const wUhr = uhr();
    liste.push({
      id: "wallbox",
      griffe: [kasten(wand, 0.6, 0.95, 1.6, 6.15, 6.85), kasten(ax0, ax1, 0.2, 1.55, heck, bug + 0.3)],
      schritt: (kraft, seit, zeit) => {
        const t = wUhr(kraft, seit);
        const wach = weich(kraft);
        // Erst verbunden (ruhiges weißes Licht), dann lädt das Auto (grün, langsames Atmen)
        const laedt = rampe(t, 0.4, 1.3) * wach;
        const hell = mische(0.3 + 0.06 * puls(zeit, 0.2), mische(0.5, 0.62 + 0.38 * puls(t, 0.5), laedt), wach);
        ringstoff.color.copy(kalt).lerp(gruen, laedt).multiplyScalar(hell);
        // Ladestand: fünf Felder füllen sich, das jeweils letzte atmet. Am Ende blendet die Reihe weich aus und beginnt von vorn.
        const runde = (Math.max(0, t - 1.3) / 7.5) % 1;
        const stand = runde * 6.2 + 0.35;
        const sichtbar = laedt * rampe(runde, 0, 0.03) * (1 - rampe(runde, 0.94, 1));
        for (let i = 0; i < 5; i++) {
          const voll = klemme(stand - i);
          felder.mische(i, dunkel, gruen, sichtbar * (voll >= 1 ? 1 : voll * (0.55 + 0.45 * puls(t, 1.1))));
        }
        felder.fertig();
        strom.setze((j) => (t * 0.28 + j / 7) % 1, laedt);
        scheinwerfer.helle(0.8 * wach, 0.22);
      },
    });
  }

  await pause();

  /* ============================================================ 3 Photovoltaik */
  {
    const dach = M.DACH + 0.25;
    const neigung = 0.21;
    const b = 1.05;
    const t = 1.75;
    const reihenZ = [1.3, 3.55];
    const hoehe = dach + 0.1 + (t / 2) * Math.sin(neigung);
    const xMitte = 5.05 + 1.5 * 1.17;
    const lang = 3 * 1.17 + b + 0.12;

    // Modul: schwarzer Rahmen, dunkle Zellen mit feinen Sammelschienen
    const bild = leinwand(384, 640);
    if (bild.g) {
      const g = bild.g;
      g.fillStyle = "#23272e";
      g.fillRect(0, 0, 384, 640);
      g.fillStyle = "#77869e";
      g.fillRect(10, 10, 364, 620);
      const spalten = 6;
      const zeilen = 10;
      const zb = (364 - 3 * (spalten + 1)) / spalten;
      const zh = (620 - 3 * (zeilen + 1)) / zeilen;
      for (let z = 0; z < zeilen; z++) {
        for (let s = 0; s < spalten; s++) {
          const x = 13 + s * (zb + 3);
          const y = 13 + z * (zh + 3);
          g.fillStyle = (s + z) % 2 ? "#0e1a30" : "#101d36";
          g.fillRect(x, y, zb, zh);
          g.fillStyle = "rgba(125,145,185,0.32)";
          for (let k = 1; k < 5; k++) g.fillRect(x + (zb * k) / 5 - 0.5, y, 1, zh);
        }
      }
      bild.t.needsUpdate = true;
    }
    const modulstoff = eigen(new MeshStandardMaterial({ map: bild.t, roughness: 0.28, metalness: 0.05 }));
    const rahmen = new Sammler().quader("r", -b / 2, b / 2, -0.0175, 0.0175, -t / 2, t / 2, "+y").geometrie("r");
    const glaeser: BufferGeometry[] = [];
    const scheine: BufferGeometry[] = [];
    for (const zc of reihenZ) {
      for (let i = 0; i < 4; i++) {
        const lageModul = lage(5.05 + i * 1.17, hoehe, zc, neigung, 0, 0);
        fest.ton(0x23272e).nimm("metall", rahmen, lageModul);
        glaeser.push(new PlaneGeometry(b, t).rotateX(-Math.PI / 2).translate(0, 0.0177, 0).applyMatrix4(lageModul));
        // Darüber eine zweite Fläche für den Lichtreflex. Ihre Bildstelle hängt vom Ort ab: So zieht ein Reflex über das ganze Feld.
        const schein = new PlaneGeometry(b - 0.03, t - 0.03).rotateX(-Math.PI / 2).translate(0, 0.0215, 0).applyMatrix4(lageModul);
        const ort = schein.getAttribute("position");
        const uv = schein.getAttribute("uv");
        for (let k = 0; k < ort.count; k++) uv.setXY(k, (ort.getX(k) - 4.4 + (ort.getZ(k) - 0.3) * 0.55) / 7.2, 0.5);
        scheine.push(schein);
      }
      // Gestell: zwei Schienen quer unter den Modulen, Stützen auf Fußschienen, Betonplatten als Ballast
      for (const l of [-0.5, 0.5]) {
        fest.ton(TON.metall).nimm("metall", new BoxGeometry(lang, 0.04, 0.04), lage(xMitte, hoehe - l * Math.sin(neigung) - 0.0375, zc + l * Math.cos(neigung), neigung, 0, 0));
      }
      for (let k = 0; k < 5; k++) {
        const x = 5.05 - 0.585 + k * 1.17;
        fest.ton(TON.metall).nimm("metall", new BoxGeometry(0.04, 0.04, 1.6), lage(x, dach + 0.026, zc));
        for (const l of [-0.5, 0.5]) {
          const oben = hoehe - l * Math.sin(neigung) - 0.0575;
          fest.nimm("metall", new BoxGeometry(0.04, oben - dach - 0.046, 0.04), lage(x, (oben + dach + 0.046) / 2, zc + l * Math.cos(neigung)));
        }
        for (const dz of [-0.6, 0.62]) fest.quader(st("bunt", 0xb9bcbf), x - 0.17, x + 0.17, dach + 0.046, dach + 0.11, zc + dz - 0.11, zc + dz + 0.11);
      }
      // Windblech an der hohen Kante
      const xl = xMitte - lang / 2;
      const xr = xMitte + lang / 2;
      fest.viereck(st("metall", 0xbfc5cc), [xr, dach + 0.05, zc - 0.97], [xl, dach + 0.05, zc - 0.97], [xl, dach + 0.43, zc - 0.872], [xr, dach + 0.43, zc - 0.872]);
    }
    const glas = netz(mergeGeometries(glaeser) as BufferGeometry, modulstoff);
    glas.castShadow = true;
    glas.receiveShadow = true;
    // Lichtreflex: ein weicher heller Streifen, der über das Feld zieht
    const streifen = leinwand(256, 4);
    if (streifen.g) {
      const g = streifen.g;
      const verlauf = g.createLinearGradient(0, 0, 256, 0);
      verlauf.addColorStop(0, "#000000");
      verlauf.addColorStop(0.36, "#000000");
      verlauf.addColorStop(0.5, "#ffffff");
      verlauf.addColorStop(0.64, "#000000");
      verlauf.addColorStop(1, "#000000");
      g.fillStyle = verlauf;
      g.fillRect(0, 0, 256, 4);
      streifen.t.needsUpdate = true;
    }
    const reflex = leuchte(0xcfe2ff, { additiv: true, bild: streifen.t });
    netz(mergeGeometries(scheine) as BufferGeometry, reflex.stoff, gruppe, 3);

    // Kabelrinne in der Gasse zwischen den Reihen, darin der Anschlusskasten mit Trennschalter.
    // Von dort geht die Leitung im Rohr unter der hinteren Reihe zur Dachdurchführung.
    const kx = 7.12;
    const gasse = 2.37;
    fest.quader(st("metall", 0x8a9199), 4.5, 9.2, dach + 0.006, dach + 0.06, gasse - 0.05, gasse + 0.05, "-y");
    fest.ton(TON.metall).nimm("metall", new BoxGeometry(0.04, 0.2, 0.04), lage(kx, dach + 0.16, gasse));
    fest.ton(0xd5d9dd).nimm("bunt", rund(0.26, 0.3, 0.13, 0.015), lage(kx, dach + 0.36, gasse));
    fest.ton(ROT).nimm("bunt", new CylinderGeometry(0.035, 0.035, 0.03, 16), lage(kx, dach + 0.39, gasse + 0.08, Math.PI / 2, 0, 0));
    zug(fest, st("metall", 0x8a9199), [[kx, dach + 0.21, gasse - 0.05], [kx, dach + 0.035, gasse - 0.13], [kx, dach + 0.035, 0.24], [kx, dach + 0.13, 0.16]], 0.0175);
    fest.ton(0x8a9199).nimm("metall", new CylinderGeometry(0.05, 0.05, 0.15, 14), lage(kx, dach + 0.08, 0.12));

    // Der Strom fließt in der Rinne von beiden Seiten zum Anschlusskasten
    const fluss = laeufer(
      [kurveDurch([[9.15, dach + 0.1, gasse], [kx + 0.2, dach + 0.1, gasse]], true), kurveDurch([[4.55, dach + 0.1, gasse], [kx - 0.2, dach + 0.1, gasse]], true)],
      4,
      GELB,
      0.045,
    );

    const pUhr = uhr();
    liste.push({
      id: "photovoltaik",
      griffe: [kasten(4.45, 9.3, dach, dach + 0.75, 0.3, 4.6)],
      schritt: (kraft, seit) => {
        const zeit = pUhr(kraft, seit);
        const wach = weich(kraft);
        // Alle drei Sekunden zieht ein Reflex über die Module
        const lauf = (Math.max(0, zeit - 0.3) % 3) / 1.6;
        const zieht = zeit > 0.3 && lauf < 1;
        streifen.t.offset.x = 0.62 - 1.24 * lauf;
        reflex.deck(zieht ? Math.sin(lauf * Math.PI) * 0.5 * wach : 0);
        fluss.setze((j) => (zeit * 0.3 + j / 4) % 1, wach * rampe(zeit, 0.2, 1));
      },
    });
  }

  await pause();

  /* ============================================================ 9 SAT- und Antennentechnik */
  {
    const dach = M.DACH + 0.25;
    const mx = 3.0;
    const mz = 0.72;
    const metall = st("metall", TON.metall);
    const p = (v: Vector3): P3 => [v.x, v.y, v.z];
    // Mastfuß für das Flachdach: Stahlplatte mit Betonplatten als Ballast, Mast mit Kappe
    fest.quader(st("metall", 0x8a9199), mx - 0.3, mx + 0.3, dach + 0.006, dach + 0.03, mz - 0.3, mz + 0.3, "-y");
    for (const dz of [-0.19, 0.19]) fest.quader(st("bunt", 0xb9bcbf), mx - 0.28, mx + 0.28, dach + 0.03, dach + 0.1, mz + dz - 0.1, mz + dz + 0.1, "-y");
    stab(fest, metall, [mx, dach + 0.03, mz], [mx, dach + 2.3, mz], 0.03, 14);
    fest.ton(0x30353c).nimm("metall", new CylinderGeometry(0.037, 0.037, 0.04, 14), lage(mx, dach + 2.31, mz));

    /** Richtung zum Satelliten, und wohin die Schüssel zeigt: Ein Versatzspiegel steht steiler, als er empfängt. */
    const strahl = new Vector3(0.28, 0.5, 0.82).normalize();
    const stirn = new Vector3(0.3213, 0.1045, 0.9412).normalize();
    const hoch = new Vector3(0, 1, 0).addScaledVector(stirn, -stirn.y).normalize();
    const mitte = new Vector3(mx, dach + 1.25, mz).addScaledVector(stirn, 0.17);
    const RADIUS = 0.43;
    const tiefe = (r: number) => (r * r) / 2.48;
    // Spiegel als Schale mit Vorder- und Rückseite: Das Profil läuft vom Rand zur Mitte und hinten wieder hinaus
    const profil: Vector2[] = [];
    const ringe = 10;
    for (let i = ringe; i >= 0; i--) profil.push(new Vector2((i / ringe) * RADIUS, tiefe((i / ringe) * RADIUS) + 0.006));
    for (let i = 0; i <= ringe; i++) profil.push(new Vector2((i / ringe) * RADIUS, tiefe((i / ringe) * RADIUS) - 0.006));
    profil.push(profil[0].clone());
    const dreh = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), stirn);
    fest.ton(0xe9ebed).nimm("bunt", new LatheGeometry(profil, 40), new Matrix4().compose(mitte, dreh, new Vector3(1, 1, 1)));
    fest.ton(0xd5d9dd).nimm(
      "bunt",
      new TorusGeometry(RADIUS, 0.0125, 8, 44),
      new Matrix4().compose(mitte.clone().addScaledVector(stirn, tiefe(RADIUS)), new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), stirn), new Vector3(1, 1, 1)),
    );
    // Halterung am Mast
    stab(fest, st("metall", 0x6f767e), p(mitte.clone().addScaledVector(stirn, -0.004)), [mx, mitte.y, mz], 0.04, 10);
    fest.quader(st("metall", 0x6f767e), mx - 0.055, mx + 0.055, mitte.y - 0.09, mitte.y + 0.09, mz - 0.055, mz + 0.055);
    // Tragarm mit Empfangskopf vor dem unteren Rand
    const fuss = mitte.clone().addScaledVector(hoch, -0.44).addScaledVector(stirn, tiefe(0.44));
    const kopf = mitte.clone().addScaledVector(hoch, -0.3).addScaledVector(stirn, 0.56);
    stab(fest, metall, p(fuss), p(kopf.clone().addScaledVector(hoch, -0.06)), 0.0125, 8);
    const zumSpiegel = mitte.clone().sub(kopf).normalize();
    stab(fest, st("bunt", 0xf2f3f4), p(kopf.clone().addScaledVector(zumSpiegel, -0.02)), p(kopf.clone().addScaledVector(zumSpiegel, 0.085)), 0.036, 14);
    fest.ton(0x30353c).nimm("bunt", rund(0.06, 0.11, 0.075, 0.016), new Matrix4().compose(kopf.clone().addScaledVector(hoch, -0.075), dreh, new Vector3(1, 1, 1)));
    // Koaxialkabel: am Arm entlang, den Mast hinunter, durch die Dachdurchführung
    const kabelweg: P3[] = [p(kopf.clone().addScaledVector(hoch, -0.13)), p(fuss.clone().addScaledVector(hoch, -0.05)), [mx + 0.05, mitte.y - 0.5, mz + 0.035], [mx + 0.05, dach + 0.14, mz + 0.035], [mx + 0.3, dach + 0.045, mz + 0.42]];
    zug(fest, st("bunt", 0x23272e), kabelweg, 0.0125);
    fest.ton(0x8a9199).nimm("metall", new CylinderGeometry(0.045, 0.045, 0.07, 12), lage(mx + 0.3, dach + 0.041, mz + 0.42));
    // Antenne für das Fernsehen über Funk: Träger mit Direktoren, Dipol und Reflektor
    const ya = dach + 2.1;
    fest.ton(TON.metall).nimm("metall", new BoxGeometry(1.14, 0.032, 0.032), lage(mx + 0.2, ya, mz));
    for (let i = 0; i < 7; i++) fest.nimm("metall", new BoxGeometry(0.025, 0.025, 0.36 - i * 0.02), lage(mx + 0.04 + i * 0.115, ya + 0.028, mz));
    fest.ton(0x30353c).nimm("metall", new BoxGeometry(0.04, 0.06, 0.42), lage(mx - 0.1, ya + 0.03, mz));
    for (const dy of [-0.13, 0, 0.13]) fest.ton(TON.metall).nimm("metall", new BoxGeometry(0.025, 0.025, 0.46), lage(mx - 0.3, ya + 0.028 + dy, mz));
    fest.nimm("metall", new BoxGeometry(0.03, 0.32, 0.03), lage(mx - 0.3, ya + 0.028, mz));

    // Leuchte am Empfangskopf
    const lnb = leuchte(GRUEN);
    netz(new SphereGeometry(0.02, 12, 8), lnb.stoff).position.copy(kopf.clone().addScaledVector(hoch, -0.075).addScaledVector(stirn, 0.045));
    // Das Signal: Wellen kommen aus Richtung des Satelliten, der Spiegel bündelt sie auf den Empfangskopf
    const start = mitte.clone().addScaledVector(stirn, 0.09);
    const zumKopf = kopf.clone().sub(start).normalize();
    const wellen = [0, 1, 2].map((i) => {
      const l = leuchte(ROT, { durchsichtig: true, beidseitig: true });
      const n = netz(new RingGeometry(0.93, 1, 48), l.stoff, gruppe, 4 + i);
      return { l, n };
    });
    const vorn = new Vector3(0, 0, 1);
    const norm = new Vector3();
    const signal = laeufer([kurveDurch(kabelweg, true)], 3, GRUEN, 0.03);

    const sUhr = uhr();
    liste.push({
      id: "antennentechnik",
      griffe: [kasten(2.4, 3.9, dach, dach + 2.4, 0.2, 1.7)],
      schritt: (kraft, seit) => {
        const t = sUhr(kraft, seit);
        const wach = weich(kraft) * rampe(t, 0.15, 0.7);
        wellen.forEach(({ l, n }, i) => {
          const u = (t * 0.34 + i / 3) % 1;
          let deck: number;
          if (u < 0.64) {
            // anfliegen: gleich groß wie der Spiegel, parallel zum Strahl
            const w = u / 0.64;
            n.position.copy(start).addScaledVector(strahl, (1 - w) * 2.4);
            n.scale.setScalar(RADIUS);
            norm.copy(strahl);
            deck = rampe(w, 0, 0.3) * 0.75;
          } else {
            // gebündelt: vom Spiegel zum Empfangskopf, dabei immer kleiner
            const v = (u - 0.64) / 0.36;
            n.position.copy(start).lerp(kopf, v);
            n.scale.setScalar(mische(RADIUS, 0.05, weich(v)));
            norm.copy(strahl).lerp(zumKopf, rampe(v, 0, 0.35)).normalize();
            deck = 0.75 * (1 - rampe(v, 0.72, 1));
          }
          n.quaternion.setFromUnitVectors(vorn, norm);
          l.deck(wach * deck);
        });
        lnb.helle(wach > 0.4 ? 0.45 + 0.55 * puls(t, 1.2) : 0.2 * weich(kraft));
        signal.setze((j) => (t * 0.42 + j / 3) % 1, wach);
      },
    });
  }

  await pause();

  /* ============================================================ 8 Blitzschutz & Erdung */
  {
    const dach = M.DACH + 0.25;
    const x = 9.56;
    const z = 4.3;
    /** Dachkante rechts und Wandfläche darunter */
    const kante = M.X1 + 0.3;
    const wand = M.X1;
    /** Alle Leitungen sind 2,5 cm dick: Dünneres flimmert in der Übersicht */
    const D = 0.0125;
    const leiter = st("metall", 0xb4bbc2);
    const hoeheRing = dach + 0.048;
    const unterDach = M.DACH - 0.035;

    // Fangstangen auf Betonsockeln: die hohe über der Ableitung, drei kurze an den Ecken
    const stange = (sx: number, sz: number, hoehe: number) => {
      fest.ton(0xb9bcbf).nimm("bunt", new CylinderGeometry(0.13, 0.15, 0.09, 18), lage(sx, dach + 0.051, sz));
      stab(fest, leiter, [sx, dach + 0.09, sz], [sx, dach + hoehe, sz], 0.018, 10, D);
    };
    stange(x, z, 1.9);
    const r0 = M.D0 - 0.16;
    const rz0 = -0.16;
    const rz1 = M.DZ + 0.21;
    stange(r0, rz0, 1.3);
    stange(x, rz0, 1.3);
    stange(r0, rz1, 1.3);
    // Ringleitung auf Haltern rund um das Dach
    zug(fest, leiter, [[r0, hoeheRing, rz0], [x, hoeheRing, rz0], [x, hoeheRing, rz1], [r0, hoeheRing, rz1], [r0, hoeheRing, rz0]], D);
    const halter = (hx: number, hz: number) => fest.quader(st("bunt", 0x4b5159), hx - 0.045, hx + 0.045, dach + 0.006, dach + 0.036, hz - 0.045, hz + 0.045, "-y");
    for (let hx = r0 + 0.9; hx < x - 0.5; hx += 1.02) {
      halter(hx, rz0);
      halter(hx, rz1);
    }
    for (let hz = rz0 + 0.95; hz < rz1 - 0.5; hz += 0.93) {
      halter(r0, hz);
      if (Math.abs(hz - z) > 0.4) halter(x, hz);
    }
    // Ableitung: über die Dachkante, unter dem Überstand zurück zur Wand, an Haltern hinunter bis zur Trennstelle
    const ableitung: P3[] = [[x, hoeheRing, z], [kante + 0.03, hoeheRing, z], [kante + 0.03, unterDach, z], [wand + 0.03, unterDach, z], [wand + 0.03, 1.5, z]];
    zug(fest, leiter, ableitung, D);
    for (const y of [2.5, 3.6, 4.7, 5.8, 6.9, 8.0]) fest.quader(st("metall", 0x6f767e), wand + 0.003, wand + 0.05, y - 0.03, y + 0.03, z - 0.03, z + 0.03);
    fest.quader(st("metall", 0x8a9199), wand + 0.004, wand + 0.07, 1.4, 1.6, z - 0.045, z + 0.045);
    stab(fest, st("metall", 0x8a9199), [wand + 0.03, 1.4, z], [wand + 0.03, 0.01, z], 0.019, 10);
    fest.quader(st("bunt", TON.schwarz), wand + 0.004, wand + 0.22, 0.004, 0.035, z - 0.13, z + 0.13, "-y");

    // Der Blitz: gezackte Linie vom Himmel in die Spitze, mit zwei Seitenästen und einem breiten Schein.
    // Er kommt schräg von außen: So steht er vom Standort der Kamera aus vor dem dunklen Himmel und nicht vor dem Dach.
    const spitze = new Vector3(x, dach + 1.9, z);
    const himmel = new Vector3(x + 3.4, dach + 9.1, z - 1.4);
    const zacken = 9;
    const bahn = () => {
      const punkte: Vector3[] = [];
      for (let i = 0; i <= zacken; i++) {
        const q = himmel.clone().lerp(spitze, i / zacken);
        if (i > 0 && i < zacken) q.add(new Vector3((Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 1.2));
        punkte.push(q);
      }
      return punkte;
    };
    const ast = (von: Vector3, seite: number) => {
      const punkte = [von.clone()];
      for (let i = 1; i <= 3; i++) punkte.push(punkte[i - 1].clone().add(new Vector3(seite * (0.35 + Math.random() * 0.4), -0.45 - Math.random() * 0.3, (Math.random() - 0.5) * 0.7)));
      return punkte;
    };
    const erste = bahn();
    const kern = linie(erste, 0xffffff, 3.2);
    const schein = linie(erste, 0xa9c6ff, 13, 0.34);
    const aeste = [linie(ast(erste[3], -1), 0xe6eeff, 1.8, 0.9), linie(ast(erste[5], 1), 0xe6eeff, 1.8, 0.9)];
    const flach = (punkte: Vector3[]) => punkte.flatMap((q) => [q.x, q.y, q.z]);
    const neueBahn = () => {
      const punkte = bahn();
      kern.g.setPositions(flach(punkte));
      schein.g.setPositions(flach(punkte));
      aeste[0].g.setPositions(flach(ast(punkte[3], -1)));
      aeste[1].g.setPositions(flach(ast(punkte[5], 1)));
    };
    // Aufglühen an der Spitze
    const glut = leuchte(0xcfe0ff, { additiv: true });
    netz(new SphereGeometry(0.22, 16, 12), glut.stoff, gruppe, 5).position.copy(spitze);
    // Der Strom läuft die Ableitung hinunter in die Erde
    const strom = laeufer([kurveDurch([[x, dach + 1.9, z], [x, dach + 0.1, z], ...ableitung, [wand + 0.03, 0.03, z]], true)], 6, 0xeef4ff, 0.05);
    // Im Erdreich breitet er sich aus: Halbringe auf dem Rasen vor der Wand
    const ringe = [0, 1, 2].map((i) => {
      const l = leuchte(ROT, { durchsichtig: true, beidseitig: true });
      const n = netz(new RingGeometry(0.9, 1, 40, 1, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), l.stoff, gruppe, 4 + i);
      n.position.set(wand + 0.03, 0.045, z);
      return { l, n };
    });

    const bUhr = uhr();
    /** Dauer einer Runde. Der Schlag fällt 0,9 s nach ihrem Beginn. */
    const TAKT = 4.5;
    let schlag = -1;
    liste.push({
      id: "blitzschutz",
      griffe: [kasten(9.3, 9.85, dach - 0.1, dach + 2, z - 0.3, z + 0.3), kasten(9.38, 9.66, 0, dach, z - 0.22, z + 0.22)],
      schritt: (kraft, seit) => {
        const t = bUhr(kraft, seit);
        // Wird das Gerät abgewählt, klingt alles weich aus, statt mitten in der Bewegung zu verschwinden
        const sicht = rampe(kraft, 0.25, 0.8);
        const seitSchlag = (t % TAKT) - 0.9;
        const nummer = Math.floor(t / TAKT);
        const laeuft = sicht > 0 && seitSchlag >= 0;
        if (laeuft && nummer !== schlag) {
          schlag = nummer;
          neueBahn();
        }
        // Zwei kurze Zuckungen, danach klingt der Schein weich aus
        const zuckt = laeuft && kraft > 0.6 && (seitSchlag < 0.08 || (seitSchlag > 0.12 && seitSchlag < 0.22));
        kern.l.visible = zuckt;
        schein.m.opacity = !laeuft ? 0 : sicht * (zuckt ? 0.34 : seitSchlag < 0.22 ? 0.08 : 0.2 * (1 - rampe(seitSchlag, 0.22, 0.6)));
        schein.l.visible = schein.m.opacity > 0.004;
        for (const a of aeste) a.l.visible = zuckt && seitSchlag < 0.08;
        glut.deck(laeuft ? (1 - rampe(seitSchlag, 0.05, 0.7)) * 0.9 * sicht : 0);
        const lauf = (seitSchlag - 0.03) / 0.75;
        strom.setze((j) => lauf - j * 0.045, laeuft && lauf < 1.4 ? sicht : 0);
        ringe.forEach(({ l, n }, i) => {
          const u = (seitSchlag - 0.72 - i * 0.3) / 1.5;
          const sichtbar = laeuft && u > 0 && u < 1;
          n.scale.setScalar(0.2 + Math.max(0, u) * 1.6);
          l.deck(sichtbar ? Math.sin(u * Math.PI) * (1 - u * 0.5) * 0.8 * sicht : 0);
        });
        // Das Aufleuchten der ganzen Szene steigt steil an und klingt weich aus, mit einem schwächeren Nachleuchten
        // zum zweiten Zucken. Hart an und aus wie der Blitz selbst darf es nicht gehen: Dann blitzt das ganze Bild
        // zweimal auf, und das wirkt wie Flackern.
        const leuchten = (seit: number, dauer: number) => rampe(seit, 0, 0.04) * (1 - rampe(seit, 0.04, dauer));
        const licht = laeuft && kraft > 0.6 ? Math.max(leuchten(seitSchlag, 0.34), 0.7 * leuchten(seitSchlag - 0.12, 0.5)) : 0;
        return { blitz: licht };
      },
    });
  }

  await pause();

  /* ============================================================ 1 Elektroinstallation: Schalter, Steckdosen, Leuchten */
  {
    const T: RaumId = "wohnen";
    const TS = RAEUME.wohnen.stoff;
    /** Wand zwischen Flur und Wohnraum, Blick in den Raum */
    const wand = M.WOHN0;
    const rahmenTon = 0x2b2f35;
    const weiss = 0xf4f4f2;
    /** Raster der Einsätze. Etwas größer als in echt, damit man Schalter und Steckdosen aus der Raummitte erkennt. */
    const G = 0.118;

    /** Eine Wand, an der Schalter und Steckdosen sitzen: a läuft die Wand entlang, c ist der Abstand von ihr. */
    interface Wand {
      kiste: (stoff: string, a0: number, a1: number, y0: number, y1: number, c0: number, c1: number) => void;
      ort: (a: number, y: number, c: number) => P3;
      /** Drehung für Zylinder und für Ringe, damit ihre Achse aus der Wand zeigt */
      zylinder: [number, number, number];
      ring: [number, number, number];
    }
    const flurwand: Wand = {
      kiste: (stoff, a0, a1, y0, y1, c0, c1) => fest.quader(stoff, wand + c0, wand + c1, y0, y1, a0, a1, "-x"),
      ort: (a, y, c) => [wand + c, y, a],
      zylinder: [0, 0, -Math.PI / 2],
      ring: [0, Math.PI / 2, 0],
    };
    const rueckwand: Wand = {
      kiste: (stoff, a0, a1, y0, y1, c0, c1) => fest.quader(stoff, a0, a1, y0, y1, M.W + c0, M.W + c1, "-z"),
      ort: (a, y, c) => [a, y, M.W + c],
      zylinder: [Math.PI / 2, 0, 0],
      ring: [0, 0, 0],
    };
    const an = (w: Wand, a: number, y: number, c: number, dreh: [number, number, number]) => {
      const o = w.ort(a, y, c);
      return lage(o[0], o[1], o[2], dreh[0], dreh[1], dreh[2]);
    };
    /** Rahmen für mehrere Einsätze nebeneinander, dazu je Einsatz die helle Zentralplatte */
    const rahmen = (w: Wand, mitte: number, y: number, anzahl: number) => {
      const halb = (anzahl * G) / 2 + 0.012;
      w.kiste(R(T, rahmenTon), mitte - halb, mitte + halb, y - G / 2 - 0.012, y + G / 2 + 0.012, 0, 0.01);
      const plaetze: number[] = [];
      for (let i = 0; i < anzahl; i++) {
        const a = mitte + (i - (anzahl - 1) / 2) * G;
        w.kiste(R(T, weiss), a - 0.046, a + 0.046, y - 0.046, y + 0.046, 0.01, 0.014);
        plaetze.push(a);
      }
      return plaetze;
    };
    /** Schutzkontaktsteckdose: Topf mit Rand, zwei Löcher, Schutzkontakte oben und unten */
    const steckdose = (w: Wand, a: number, y: number) => {
      fest.ton(0xd4d6d5).nimm(TS, new CylinderGeometry(0.031, 0.031, 0.003, 24), an(w, a, y, 0.0155, w.zylinder));
      fest.ton(weiss).nimm(TS, new TorusGeometry(0.032, 0.004, 8, 24), an(w, a, y, 0.017, w.ring));
      for (const da of [-0.0135, 0.0135]) fest.ton(0x23272e).nimm(TS, new CylinderGeometry(0.0045, 0.0045, 0.002, 10), an(w, a + da, y, 0.018, w.zylinder));
      for (const dy of [-0.0275, 0.0275]) w.kiste(R(T, 0xb8bcc1), a - 0.004, a + 0.004, y + dy - 0.0035, y + dy + 0.0035, 0.017, 0.021);
    };

    // Flurwand: unten drei Steckdosen, in Griffhöhe Schalter und Dimmer, darüber eine Wandleuchte
    const yDose = 0.3;
    const ySchalter = 1.05;
    for (const a of rahmen(flurwand, 2.62, yDose, 3)) steckdose(flurwand, a, yDose);
    const [aSchalter, aDimmer] = rahmen(flurwand, 2.62, ySchalter, 2);
    fest.quader(R(T, rahmenTon), wand + 0.002, wand + 0.02, 1.82, 1.9, 2.6, 2.64, "-x");
    fest.quader(R(T, rahmenTon), wand + 0.02, wand + 0.09, 1.77, 1.95, 2.585, 2.655);
    // Rückwand über der Küchenzeile: zwei Steckdosen
    for (const a of rahmen(rueckwand, 6.69, 1.085, 2)) steckdose(rueckwand, a, 1.085);

    // Wippe des Schalters und Drehknopf des Dimmers
    const wippe = new Mesh(merke(faerbe(new BoxGeometry(0.008, 0.084, 0.084), weiss)), raumstoff(T));
    wippe.position.set(wand + 0.019, ySchalter, aSchalter);
    const drehknopf = new Group();
    drehknopf.position.set(wand + 0.014, ySchalter, aDimmer);
    {
      const s = new Sammler();
      s.ton(weiss).nimm(TS, new CylinderGeometry(0.026, 0.028, 0.02, 24), lage(0.01, 0, 0, 0, 0, -Math.PI / 2));
      s.quader(R(T, 0x23272e), 0.02, 0.0235, 0.008, 0.024, -0.003, 0.003, "-x");
      teil(s, drehknopf);
    }
    gruppe.add(wippe, drehknopf);

    // Pendelleuchte über dem Esstisch: Baldachin, Kabel, Schirm in Glockenform
    const px = 7.85;
    const pz = 3.4;
    const schirmUnten = 1.62;
    fest.ton(TON.schwarz).nimm(TS, new CylinderGeometry(0.05, 0.05, 0.022, 16), lage(px, M.H - 0.014, pz));
    stab(fest, R(T, TON.schwarz), [px, schirmUnten + 0.2, pz], [px, M.H - 0.025, pz], 0.006, 6);
    const glocke = (y: number) => 0.03 + 0.24 * Math.pow(1 - y / 0.2, 0.55);
    const aussen: Vector2[] = [];
    const innen: Vector2[] = [];
    for (let i = 0; i <= 9; i++) {
      aussen.push(new Vector2(glocke((i / 9) * 0.2), (i / 9) * 0.2));
      innen.push(new Vector2(glocke(((9 - i) / 9) * 0.2) - 0.008, ((9 - i) / 9) * 0.2 - 0.002));
    }
    fest.ton(TON.schwarz).nimm(TS, new LatheGeometry(aussen, 32), lage(px, schirmUnten, pz));
    fest.ton(0xf4f1ea).nimm(TS, new LatheGeometry(innen, 32), lage(px, schirmUnten, pz));
    const birne = leuchte(WARM);
    netz(new SphereGeometry(0.05, 14, 10), birne.stoff).position.set(px, schirmUnten + 0.08, pz);

    // Einbaustrahler in der Decke über der Küche: weißer Ring, darin die Leuchtfläche
    const strahlerOrte: [number, number][] = [[6.9, 1.3], [7.75, 1.3], [8.6, 1.3], [7.75, 2.2]];
    for (const [x, z] of strahlerOrte) {
      fest.ton(weiss).nimm(TS, new CylinderGeometry(0.058, 0.058, 0.01, 24, 1, true), lage(x, M.H - 0.008, z));
      fest.nimm(TS, new RingGeometry(0.044, 0.058, 24).rotateX(Math.PI / 2), lage(x, M.H - 0.013, z));
    }
    const strahler = lichter(4, new CircleGeometry(0.044, 20).rotateX(Math.PI / 2));
    strahlerOrte.forEach(([x, z], i) => strahler.lege(i, m4.makeTranslation(x, M.H - 0.0095, z)));
    // Lichtflecken unter den Leuchten: auf dem Boden vor der Küche und auf dem Esstisch. Keiner ragt über seine Fläche hinaus.
    const flecken = lichter(5, new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), { additiv: true, bild: fleck, ebene: 3 });
    strahlerOrte.forEach(([x, z], i) => flecken.lege(i, m4.makeScale(1.25, 1, 1.25).setPosition(x, 0.008, i === 3 ? 2.55 : z)));
    flecken.lege(4, m4.makeScale(0.86, 1, 0.86).setPosition(px, 0.778, pz));

    // Wandleuchte: strahlt nach oben und unten, zwei Lichtkegel auf der Wand
    const wandlicht = leuchte(WARM);
    netz(
      mergeGeometries([new PlaneGeometry(0.05, 0.05).rotateX(-Math.PI / 2).translate(wand + 0.055, 1.9535, 2.62), new PlaneGeometry(0.05, 0.05).rotateX(Math.PI / 2).translate(wand + 0.055, 1.7665, 2.62)]) as BufferGeometry,
      wandlicht.stoff,
    );
    const kegelstoff = leuchte(WARM, { additiv: true, bild: kegel });
    {
      // Der Kegel im Bild ist oben hell. Für den Schein nach oben steht er auf dem Kopf.
      const auf = new PlaneGeometry(0.95, 0.72).rotateY(Math.PI / 2).translate(wand + 0.004, 1.955 + 0.36, 2.62);
      const uv = auf.getAttribute("uv");
      for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
      const ab = new PlaneGeometry(0.95, 0.8).rotateY(Math.PI / 2).translate(wand + 0.004, 1.765 - 0.4, 2.62);
      netz(mergeGeometries([auf, ab]) as BufferGeometry, kegelstoff.stoff, gruppe, 3);
    }

    // Der Schaltimpuls: läuft vom Schalter die Wand hinauf und unter der Decke zu den Leuchten
    const decke = M.H - 0.045;
    const impuls = laeufer(
      [
        kurveDurch([[wand + 0.03, ySchalter, aSchalter], [wand + 0.03, 1.77, 2.62], [wand + 0.03, decke, 2.62], [px, decke, 2.62], [px, decke, pz]], true),
        kurveDurch([[wand + 0.03, decke, 2.62], [6.9, decke, 1.3], [8.6, decke, 1.3]], true),
      ],
      3,
      WARM,
      0.022,
    );
    const warm = new Color(WARM);
    const aus = new Color(0x0a0a09);

    const eUhr = uhr();
    const RUNDE = 8;
    liste.push({
      id: "elektroinstallation",
      griffe: [kasten(wand, wand + 0.3, 0.15, 2.05, 2.3, 2.95), kasten(7.55, 8.15, 1.55, 2.0, 3.1, 3.7), kasten(6.5, 6.9, 0.95, 1.2, M.W, M.W + 0.2)],
      schritt: (kraft, seit) => {
        const phase = eUhr(kraft, seit) % RUNDE;
        const wach = rampe(kraft, 0.3, 0.8);
        // Schalter an, die Leuchten folgen nacheinander. Dann dimmt der Drehknopf herunter und wieder hinauf. Am Ende aus.
        const ab = rampe(phase, 6.62, 6.9);
        const ein = (rampe(phase, 0.9, 0.98) - rampe(phase, 6.6, 6.68)) * wach;
        const dimmer = 1 - 0.55 * (rampe(phase, 3.0, 3.7) - rampe(phase, 3.9, 4.6));
        wippe.rotation.z = mische(0.13, -0.13, ein);
        drehknopf.rotation.x = -2.2 * dimmer;
        const leuchtet = (von: number) => (rampe(phase, von, von + 0.16) - ab) * dimmer * wach;
        const anDerWand = leuchtet(1.04);
        wandlicht.helle(anDerWand, 0.04);
        kegelstoff.deck(anDerWand * 0.55);
        strahlerOrte.forEach((_, i) => {
          const k = leuchtet(1.35 + i * 0.14);
          strahler.mische(i, aus, warm, 0.04 + 0.96 * k);
          flecken.faerbe(i, warm, k * 0.3);
        });
        const pendel = leuchtet(1.75);
        birne.helle(pendel, 0.04);
        flecken.faerbe(4, warm, pendel * 0.42);
        strahler.fertig();
        flecken.fertig();
        impuls.setze((j, k) => (phase - (k === 0 ? 0.94 : 1.22)) / (k === 0 ? 0.85 : 0.5) - j * 0.07, wach);
        if (kraft <= 0.5) return;
        return { raumlicht: 0.16 + 0.84 * (rampe(phase, 1.0, 2.2) - rampe(phase, 6.62, 7.0)) * dimmer };
      },
    });
  }

  await pause();

  /* ============================================================ 4 Smart Home: Bedienfeld, Jalousien, Lichtszene */
  {
    const T: RaumId = "wohnen";
    const TS = RAEUME.wohnen.stoff;
    /** Rechte Wand von innen: Das Bedienfeld sitzt zwischen den Fenstern */
    const wand = M.X1 - M.W;
    const fy = 1.4;
    const fz = 4.2;
    const FB = 0.36;
    const FH = (0.36 * 312) / 512;
    fest.ton(0x16181b).nimm(TS, rund(0.014, FH + 0.03, FB + 0.03, 0.006), lage(wand - 0.0075, fy, fz));
    const bild = leinwand(512, 312);
    const bildstoff = leuchte(0xffffff, { bild: bild.t });
    netz(new PlaneGeometry(FB, FH).rotateY(-Math.PI / 2).translate(wand - 0.018, fy, fz), bildstoff.stoff);
    /** Stelle auf der Wand zu einem Bildpunkt der Anzeige */
    const aufWand = (bx: number, by: number, vor: number) => new Vector3(wand - vor, fy + (0.5 - by / 312) * FH, fz + (bx / 512 - 0.5) * FB);

    // Tastsensor unter dem Bedienfeld: vier Tasten aus Glas mit Leuchtpunkt
    fest.quader(R(T, 0x2b2f35), wand - 0.011, wand - 0.0005, 1.07, 1.19, 4.14, 4.26, "+x");
    fest.quader(R(T, 0xf4f4f2), wand - 0.015, wand - 0.011, 1.078, 1.182, 4.148, 4.252, "+x");
    fest.quader(R(T, 0x2b2f35), wand - 0.018, wand - 0.015, 1.1285, 1.1315, 4.148, 4.252, "+x").quader(R(T, 0x2b2f35), wand - 0.018, wand - 0.015, 1.078, 1.182, 4.1985, 4.2015, "+x");
    const punkte = lichter(5, new BoxGeometry(1, 1, 1));
    for (let i = 0; i < 4; i++) punkte.lege(i, m4.makeScale(0.002, 0.007, 0.007).setPosition(wand - 0.019, i < 2 ? 1.172 : 1.088, i % 2 ? 4.242 : 4.158));
    // Präsenzmelder an der Decke
    fest.ton(0xf6f6f4).nimm(TS, new CylinderGeometry(0.05, 0.05, 0.014, 20), lage(7.6, M.H - 0.01, 4.5));
    fest.nimm(TS, new SphereGeometry(0.03, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lage(7.6, M.H - 0.017, 4.5));
    punkte.lege(4, m4.makeScale(0.006, 0.002, 0.006).setPosition(7.635, M.H - 0.018, 4.5));

    // Stehleuchte vor dem Seitenfenster, neben dem Sofa
    const lx = 8.72;
    const lz = 4.86;
    fest.ton(TON.schwarz).nimm(TS, new CylinderGeometry(0.15, 0.16, 0.02, 24), lage(lx, 0.014, lz));
    stab(fest, R(T, TON.schwarz), [lx, 0.024, lz], [lx, 1.42, lz], 0.0125, 10);
    const schirm = leuchte(WARM, { beidseitig: true });
    netz(new CylinderGeometry(0.16, 0.2, 0.3, 28, 1, true), schirm.stoff).position.set(lx, 1.55, lz);
    const schein = lichter(2, new PlaneGeometry(1, 1), { additiv: true, bild: fleck, ebene: 3 });
    // Lichtfleck auf dem Boden und an der Decke. Beide bleiben vor der Wand, damit draußen nichts durchscheint.
    schein.lege(0, m4.makeRotationX(-Math.PI / 2).scale(v3.set(1.15, 1.15, 1)).setPosition(lx - 0.22, 0.016, lz));
    schein.lege(1, m4.makeRotationX(Math.PI / 2).scale(v3.set(1.0, 1.0, 1)).setPosition(lx - 0.17, M.H - 0.006, lz));

    // Antippen einer Kachel: ein kleiner Ring, der sich ausbreitet
    const tipp = leuchte(0xffffff, { durchsichtig: true, beidseitig: true });
    const tippnetz = netz(new RingGeometry(0.7, 1, 28).rotateY(-Math.PI / 2), tipp.stoff, gruppe, 4);

    const warm = new Color(WARM);
    const gruen = new Color(GRUEN);
    const dunkel = new Color(0x15181b);
    const KACHEL = "#1b2027";
    const zeichne = (helle: number, behang: number, abend: boolean, an: boolean) => {
      const g = bild.g;
      if (!g) return;
      g.fillStyle = "#0f1216";
      g.fillRect(0, 0, 512, 312);
      if (!an) {
        bild.t.needsUpdate = true;
        return;
      }
      g.textBaseline = "alphabetic";
      g.textAlign = "left";
      g.fillStyle = "#ffffff";
      g.font = `600 26px ${SCHRIFT}`;
      g.fillText("Wohnen", 22, 40);
      const jetzt = new Date();
      g.textAlign = "right";
      g.fillStyle = "#9aa3ad";
      g.font = `500 22px ${SCHRIFT}`;
      g.fillText(`${String(jetzt.getHours()).padStart(2, "0")}:${String(jetzt.getMinutes()).padStart(2, "0")}`, 490, 40);
      g.textAlign = "left";
      // Obere Reihe: Licht, Jalousien, Heizung
      const kachel = (x: number, name: string) => {
        g.fillStyle = KACHEL;
        rundesRechteck(g, x, 62, 150, 122, 14);
        g.fill();
        g.fillStyle = "#9aa3ad";
        g.font = `500 18px ${SCHRIFT}`;
        g.fillText(name, x + 14, 90);
      };
      kachel(22, "Licht");
      g.fillStyle = "#ffffff";
      g.font = `700 34px ${SCHRIFT}`;
      g.fillText(`${helle} %`, 36, 136);
      g.fillStyle = "#30363f";
      rundesRechteck(g, 36, 154, 122, 10, 5);
      g.fill();
      g.fillStyle = "#ffd27a";
      rundesRechteck(g, 36, 154, (122 * helle) / 100, 10, 5);
      g.fill();
      kachel(181, "Jalousien");
      // Fenster mit Behang
      g.strokeStyle = "#9aa3ad";
      g.lineWidth = 3;
      g.strokeRect(197, 104, 56, 64);
      g.fillStyle = "#dfe6ee";
      const unten = 104 + 64 * (behang / 10);
      for (let y = 108; y < unten - 2; y += 7) g.fillRect(200, y, 50, 4);
      g.fillStyle = "#ffffff";
      g.font = `700 24px ${SCHRIFT}`;
      g.fillText(behang >= 10 ? "zu" : behang <= 0 ? "offen" : `${behang * 10} %`, 266, 146);
      kachel(340, "Heizung");
      g.fillStyle = "#ffffff";
      g.font = `700 34px ${SCHRIFT}`;
      g.fillText("21,5 °C", 354, 136);
      g.fillStyle = "#9aa3ad";
      g.font = `500 17px ${SCHRIFT}`;
      g.fillText("Soll 21,5", 354, 166);
      // Untere Reihe: zwei Szenen, die gewählte ist rot
      [
        { x: 22, name: "Tag", aktiv: !abend },
        { x: 262, name: "Abend", aktiv: abend },
      ].forEach((s) => {
        g.fillStyle = s.aktiv ? "#d70036" : KACHEL;
        rundesRechteck(g, s.x, 196, 228, 94, 14);
        g.fill();
        g.fillStyle = s.aktiv ? "#ffffff" : "#9aa3ad";
        g.font = `500 17px ${SCHRIFT}`;
        g.fillText("Szene", s.x + 16, 228);
        g.font = `700 32px ${SCHRIFT}`;
        g.fillText(s.name, s.x + 16, 268);
      });
      bild.t.needsUpdate = true;
    };

    const sUhr = uhr();
    const RUNDE = 11;
    let gezeichnet = "";
    liste.push({
      id: "smart-home",
      griffe: [kasten(wand - 0.2, wand, 1.0, 1.7, 3.9, 4.5), kasten(lx - 0.25, lx + 0.25, 0, 1.75, lz - 0.25, lz + 0.25)],
      schritt: (kraft, seit, zeit) => {
        const phase = sUhr(kraft, seit) % RUNDE;
        const wach = weich(kraft);
        const an = kraft > 0.02;
        // Szene "Abend": Jalousien fahren herunter, das Licht wird warm und leise, die Stehleuchte geht an. Danach wieder "Tag".
        const abend = phase >= 1 && phase < 7;
        const szene = (rampe(phase, 1, 1.6) - rampe(phase, 7, 7.6)) * rampe(kraft, 0.4, 0.9);
        const behang = Math.round((rampe(phase, 1, 2.6) - rampe(phase, 7, 8.6)) * 10);
        const helle = Math.round(mische(100, 40, szene) / 5) * 5;
        const minute = an ? Math.floor(Date.now() / 60000) : 0;
        const schluessel = `${an}|${helle}|${behang}|${abend}|${minute}`;
        if (schluessel !== gezeichnet) {
          gezeichnet = schluessel;
          zeichne(helle, behang, abend, an);
        }
        bildstoff.helle(wach, 0.1);
        schirm.helle(szene, 0.05);
        schein.faerbe(0, warm, szene * 0.4);
        schein.faerbe(1, warm, szene * 0.28);
        schein.fertig();
        for (let i = 0; i < 4; i++) punkte.mische(i, dunkel, gruen, wach * (i === (abend ? 1 : 0) ? 1 : 0.12));
        punkte.mische(4, dunkel, gruen, wach * (0.25 + 0.75 * puls(zeit, 0.4)));
        punkte.fertig();
        // Antippen der Szene auf dem Bedienfeld
        const start = phase >= 7 ? 7 : 1;
        const u = (phase - start + 0.12) / 0.5;
        const tippt = an && u > 0 && u < 1;
        if (tippt) {
          tippnetz.position.copy(aufWand(phase >= 7 ? 136 : 376, 243, 0.0225));
          tippnetz.scale.setScalar(0.012 + u * 0.05);
        }
        tipp.deck(tippt ? (1 - u) * 0.9 * wach : 0);
        if (kraft <= 0.5) return;
        return { jalousien: abend ? 1 : 0, raumlicht: mische(1, 0.42, szene) };
      },
    });
  }

  await pause();

  /* ============================================================ 7 Netzwerk & IT-Verkabelung */
  {
    const T: RaumId = "dg";
    const TS = RAEUME.dg.stoff;
    const y0 = M.DG;
    const wand = M.W;
    const sx0 = 6.48;
    const sx1 = 7.12;
    const sy0 = y0 + 1.15;
    const sy1 = y0 + 1.75;
    /** Vorderkante des Schranks und Ebene der Gerätefronten */
    const sz1 = wand + 0.4;
    const zg = wand + 0.345;
    const korpus = R(T, 0x30353c);
    const dunkel = R(T, 0x0e1014);

    // Wandschrank im 19-Zoll-Maß: Rückwand, Seiten mit Lüftungsschlitzen, Deckel, Boden, zwei Montageschienen
    fest.flaecheZ(korpus, wand + 0.004, sx0 + 0.02, sx1 - 0.02, sy0 + 0.02, sy1 - 0.02, true);
    fest.quader(korpus, sx0, sx0 + 0.02, sy0, sy1, wand, sz1, "-z").quader(korpus, sx1 - 0.02, sx1, sy0, sy1, wand, sz1, "-z");
    fest.quader(korpus, sx0 + 0.02, sx1 - 0.02, sy1 - 0.02, sy1, wand, sz1, "-z-x+x").quader(korpus, sx0 + 0.02, sx1 - 0.02, sy0, sy0 + 0.02, wand, sz1, "-z-x+x");
    for (let i = 0; i < 6; i++) {
      const y = sy0 + 0.09 + i * 0.03;
      fest.flaecheX(R(T, 0x4b5159), sx0 - 0.003, wand + 0.1, sz1 - 0.1, y, y + 0.012, false).flaecheX(R(T, 0x4b5159), sx1 + 0.003, wand + 0.1, sz1 - 0.1, y, y + 0.012, true);
    }
    for (const x of [sx0 + 0.02, sx1 - 0.04]) fest.quader(R(T, TON.grau), x, x + 0.02, sy0 + 0.02, sy1 - 0.02, zg - 0.012, zg, "-z-y+y");

    interface Lampe {
      x: number;
      y: number;
      z: number;
      /** Blinkt im Takt des Datenverkehrs. Sonst leuchtet sie ruhig. */
      daten: boolean;
    }
    const lampenListe: Lampe[] = [];
    /** Einschub mit Frontplatte. Liefert seine Unterkante. */
    const einschub = (unten: number, hoehe: number, ton: number) => {
      fest.quader(R(T, ton), sx0 + 0.022, sx1 - 0.022, unten, unten + hoehe, zg - 0.22, zg + 0.004, "-z");
      return unten;
    };
    /** Reihe von Anschlüssen */
    const buchsen = (x: number, y: number, anzahl: number, abstand = 0.0215) => {
      for (let i = 0; i < anzahl; i++) fest.flaecheZ(dunkel, zg + 0.007, x + i * abstand, x + i * abstand + 0.017, y, y + 0.013, true);
    };
    const U = 0.0445;
    const oben = sy1 - 0.0105;
    // Patchfeld, Kabelführung, Switch mit 48 Anschlüssen
    const feld1 = einschub(oben - U, U, 0x3a3f46);
    buchsen(sx0 + 0.062, feld1 + 0.008, 24);
    fest.flaecheZ(R(T, 0xf4f4f2), zg + 0.007, sx0 + 0.062, sx0 + 0.062 + 23 * 0.0215 + 0.017, feld1 + 0.028, feld1 + 0.036, true);
    const fuehrung = (unten: number) => {
      einschub(unten, U, 0x23272e);
      for (let i = 0; i < 5; i++) fest.quader(R(T, 0x4b5159), sx0 + 0.1 + i * 0.108, sx0 + 0.118 + i * 0.108, unten + 0.006, unten + U - 0.006, zg + 0.004, zg + 0.03, "-z");
    };
    fuehrung(oben - 2 * U - 0.005);
    const switch1 = einschub(oben - 3 * U - 0.01, U, 0x23272e);
    for (const block of [0, 1]) {
      for (const reihe of [0, 1]) buchsen(sx0 + 0.062 + block * 0.27, switch1 + 0.005 + reihe * 0.016, 12, 0.0205);
      for (let i = 0; i < 24; i++) lampenListe.push({ x: sx0 + 0.066 + block * 0.27 + i * 0.01025, y: switch1 + 0.039, z: zg + 0.007, daten: true });
    }
    fuehrung(oben - 4 * U - 0.015);
    const feld2 = einschub(oben - 5 * U - 0.02, U, 0x3a3f46);
    buchsen(sx0 + 0.062, feld2 + 0.008, 24);
    fest.flaecheZ(R(T, 0xf4f4f2), zg + 0.007, sx0 + 0.062, sx0 + 0.062 + 23 * 0.0215 + 0.017, feld2 + 0.028, feld2 + 0.036, true);
    const switch2 = einschub(oben - 6 * U - 0.025, U, 0x23272e);
    for (const reihe of [0, 1]) buchsen(sx0 + 0.062, switch2 + 0.005 + reihe * 0.016, 12, 0.0205);
    for (let i = 0; i < 24; i++) lampenListe.push({ x: sx0 + 0.066 + i * 0.01025, y: switch2 + 0.039, z: zg + 0.007, daten: true });
    fest.flaecheZ(R(T, 0x4b5159), zg + 0.007, sx0 + 0.36, sx1 - 0.07, switch2 + 0.012, switch2 + 0.032, true);
    // Router, darunter ein Boden mit Glasfasermodem und Netzwerkspeicher, ganz unten die Steckdosenleiste
    const router = einschub(oben - 7 * U - 0.03, U, 0xb8bcc1);
    buchsen(sx0 + 0.3, router + 0.014, 5, 0.026);
    for (let i = 0; i < 4; i++) lampenListe.push({ x: sx0 + 0.08 + i * 0.024, y: router + 0.022, z: zg + 0.007, daten: i > 1 });
    const boden = sy0 + 0.09;
    fest.quader(R(T, 0x4b5159), sx0 + 0.022, sx1 - 0.022, boden, boden + 0.01, zg - 0.22, zg, "-z");
    fest.ton(0xf4f4f2).nimm(TS, rund(0.16, 0.05, 0.12, 0.01), lage(sx0 + 0.16, boden + 0.036, zg - 0.08));
    for (let i = 0; i < 3; i++) lampenListe.push({ x: sx0 + 0.1 + i * 0.02, y: boden + 0.036, z: zg - 0.017, daten: i === 2 });
    fest.ton(0x23272e).nimm(TS, rund(0.13, 0.09, 0.15, 0.01), lage(sx0 + 0.45, boden + 0.056, zg - 0.09));
    for (const dy of [0.03, 0.062]) fest.flaecheZ(R(T, 0x4b5159), zg - 0.012, sx0 + 0.395, sx0 + 0.49, boden + dy, boden + dy + 0.024, true);
    for (let i = 0; i < 2; i++) lampenListe.push({ x: sx0 + 0.502, y: boden + 0.042 + i * 0.032, z: zg - 0.012, daten: i === 0 });
    const leiste = einschub(sy0 + 0.027, U, 0x23272e);
    for (let i = 0; i < 5; i++) fest.ton(0x3a4047).nimm(TS, new CircleGeometry(0.015, 16), lage(sx0 + 0.2 + i * 0.075, leiste + U / 2, zg + 0.007));
    fest.flaecheZ(R(T, ROT), zg + 0.007, sx0 + 0.075, sx0 + 0.105, leiste + 0.014, leiste + 0.031, true);
    // Patchkabel: kurze Bögen vom Patchfeld zum Switch darunter
    const patch = (vonY: number, nachY: number, anzahl: number) => {
      for (let i = 0; i < anzahl; i++) {
        const x = sx0 + 0.0705 + i * 0.043;
        const ziel = sx0 + 0.0705 + i * 0.041 + (i % 2) * 0.012;
        const bogen = new CatmullRomCurve3([new Vector3(x, vonY, zg + 0.006), new Vector3((x + ziel) / 2 + 0.01, (vonY + nachY) / 2, zg + 0.04 + (i % 3) * 0.004), new Vector3(ziel, nachY, zg + 0.006)]);
        fest.ton(i % 5 === 2 ? ROT : i % 3 === 0 ? 0x4b5159 : 0xc9ced4).nimm(TS, new TubeGeometry(bogen, 10, 0.0035, 5));
      }
    };
    patch(feld1 + 0.0145, switch1 + 0.02, 12);
    patch(feld2 + 0.0145, switch2 + 0.02, 7);

    // Tür mit Rahmen und getönter Scheibe: schwingt nach links auf
    const tuer = new Group();
    tuer.position.set(sx0, 0, sz1);
    gruppe.add(tuer);
    {
      const s = new Sammler();
      const breite = sx1 - sx0;
      s.quader(korpus, 0, breite, sy1 - 0.03, sy1, 0.001, 0.014).quader(korpus, 0, breite, sy0, sy0 + 0.03, 0.001, 0.014);
      s.quader(korpus, 0, 0.03, sy0 + 0.03, sy1 - 0.03, 0.001, 0.014, "+y-y").quader(korpus, breite - 0.03, breite, sy0 + 0.03, sy1 - 0.03, 0.001, 0.014, "+y-y");
      s.ton(0x8a9199).nimm(TS, new CylinderGeometry(0.011, 0.011, 0.01, 12), lage(breite - 0.015, (sy0 + sy1) / 2, 0.019, Math.PI / 2, 0, 0));
      teil(s, tuer);
      const glas = eigen(new MeshStandardMaterial({ color: 0x20262d, transparent: true, opacity: 0.34, roughness: 0.15, metalness: 0, depthWrite: false, side: DoubleSide }));
      netz(new PlaneGeometry(breite - 0.06, sy1 - sy0 - 0.06).translate(breite / 2, (sy0 + sy1) / 2, 0.0075), glas, tuer, 2);
    }

    // Kabelkanal: von der Decke in den Schrank, unten weiter zur Datendose am Schreibtisch
    const kanal = R(T, 0xf1f1ee);
    fest.quader(kanal, 6.77, 6.83, sy1, M.DACH + 0.02, wand + 0.003, wand + 0.045, "-z-y+y");
    fest.quader(kanal, 6.77, 6.83, y0 + 0.09, sy0, wand + 0.003, wand + 0.045, "-z-y+y");
    fest.quader(kanal, 6.77, 9.06, y0 + 0.03, y0 + 0.09, wand + 0.003, wand + 0.045, "-z");
    fest.quader(kanal, 8.58, 8.64, y0 + 0.09, y0 + 0.26, wand + 0.003, wand + 0.045, "-z-y+y");
    fest.quader(R(T, 0x2b2f35), 8.54, 8.68, y0 + 0.26, y0 + 0.38, wand + 0.003, wand + 0.013, "-z");
    fest.quader(R(T, 0xf4f4f2), 8.555, 8.665, y0 + 0.275, y0 + 0.365, wand + 0.013, wand + 0.017, "-z");
    for (const x of [8.577, 8.622]) fest.flaecheZ(dunkel, wand + 0.02, x, x + 0.021, y0 + 0.3, y0 + 0.318, true);
    // Rechner auf dem Schreibtisch, mit Patchkabel zur Datendose
    fest.ton(0x30353c).nimm(TS, rund(0.18, 0.045, 0.18, 0.012), lage(8.86, y0 + 0.786, 1.5));
    lampenListe.push({ x: 8.767, y: y0 + 0.786, z: 1.56, daten: false });
    fest.ton(0xc9ced4).nimm(TS, new TubeGeometry(kurveDurch([[8.59, y0 + 0.3, wand + 0.022], [8.6, y0 + 0.05, wand + 0.12], [8.75, y0 + 0.022, 0.9], [8.97, y0 + 0.022, 1.36], [8.98, y0 + 0.5, 1.4], [8.92, y0 + 0.78, 1.43]]), 48, 0.006, 6));

    // Bildschirm, Fuß und Tastatur
    fest.quader(R(T, TON.schwarz), 8.88, 8.91, y0 + 0.92, y0 + 1.32, 2.0, 2.62);
    fest.quader(R(T, TON.schwarz), 8.86, 8.93, y0 + 0.763, y0 + 0.92, 2.27, 2.35, "-y").quader(R(T, TON.schwarz), 8.78, 8.98, y0 + 0.763, y0 + 0.778, 2.2, 2.42);
    fest.quader(R(T, TON.mittel), 8.5, 8.64, y0 + 0.763, y0 + 0.778, 2.1, 2.52);
    const schirmbild = leinwand(320, 200);
    const schirm = leuchte(0xffffff, { bild: schirmbild.t });
    netz(new PlaneGeometry(0.58, 0.3625).rotateY(-Math.PI / 2).translate(8.8765, y0 + 1.12, 2.31), schirm.stoff);
    const zeichneSchirm = (schritt: number, an: boolean) => {
      const g = schirmbild.g;
      if (!g) return;
      g.fillStyle = "#0f1216";
      g.fillRect(0, 0, 320, 200);
      if (an) {
        g.fillStyle = "#ffffff";
        g.font = `600 17px ${SCHRIFT}`;
        g.textBaseline = "alphabetic";
        g.fillText("Netzwerk", 14, 26);
        g.fillStyle = "#3fd47c";
        g.beginPath();
        g.arc(298, 20, 6, 0, Math.PI * 2);
        g.fill();
        // Durchsatz als Balken, die mit jedem Schritt weiterwandern
        for (let i = 0; i < 26; i++) {
          const h = 14 + zufall(i + schritt) * 66;
          g.fillStyle = i === 25 ? "#d70036" : "#55606c";
          g.fillRect(14 + i * 11.3, 118 - h, 8, h);
        }
        g.fillStyle = "#1b2027";
        for (let i = 0; i < 3; i++) {
          rundesRechteck(g, 14 + i * 100, 136, 92, 50, 8);
          g.fill();
        }
        for (let i = 0; i < 3; i++) {
          g.fillStyle = "#3fd47c";
          g.beginPath();
          g.arc(30 + i * 100, 152, 5, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "#9aa3ad";
          g.fillRect(44 + i * 100, 148, 50, 6);
          g.fillRect(24 + i * 100, 168, 70, 5);
        }
      }
      schirmbild.t.needsUpdate = true;
    };

    // Sender an der Decke. Er ragt bewusst durch die Decke: So liegt nie eine seiner Flächen genau in ihr.
    const ax = 7.75;
    const az = 1.25;
    fest.ton(0xf6f6f4).nimm(TS, new CylinderGeometry(0.04, 0.04, 0.05, 16, 1, true), lage(ax, M.DACH - 0.012, az));
    fest.nimm(TS, new CylinderGeometry(0.105, 0.098, 0.04, 28), lage(ax, M.DACH - 0.057, az));
    lampenListe.push({ x: ax + 0.06, y: M.DACH - 0.08, z: az, daten: false });
    // Funkwellen: kleine Ringe, die vom Sender aus nach unten laufen und dabei weiter werden
    const wellen = [0, 1, 2].map((i) => {
      const l = leuchte(ROT, { durchsichtig: true, beidseitig: true });
      const n = netz(new RingGeometry(0.9, 1, 40).rotateX(Math.PI / 2), l.stoff, gruppe, 4 + i);
      n.position.set(ax, M.DACH - 0.09, az);
      return { l, n };
    });

    const lampen = lichter(lampenListe.length, new BoxGeometry(1, 1, 1));
    lampenListe.forEach((l, i) => lampen.lege(i, m4.makeScale(0.006, 0.006, 0.003).setPosition(l.x, l.y, l.z)));
    const aus = new Color(0x15181b);
    const gruen = new Color(GRUEN);
    const gelb = new Color(GELB);

    const nUhr = uhr();
    let takt = -1;
    let schirmTakt = -2;
    liste.push({
      id: "netzwerktechnik",
      griffe: [kasten(sx0 - 0.05, sx1 + 0.05, sy0 - 0.1, sy1 + 0.1, wand, wand + 0.55), kasten(8.4, 9.05, y0 + 0.7, y0 + 1.4, 1.9, 2.75), kasten(ax - 0.15, ax + 0.15, M.DACH - 0.25, M.DACH, az - 0.15, az + 0.15)],
      schritt: (kraft, seit) => {
        const t = nUhr(kraft, seit);
        const wach = weich(kraft);
        // Die Funkwellen klingen beim Abwählen weich aus
        const laeuft = rampe(kraft, 0.3, 0.8) * rampe(t, 0.2, 0.9);
        tuer.rotation.y = -1.75 * wach;
        // Anschlüsse: Belegte leuchten ruhig, bei Datenverkehr flackern sie im Takt
        const jetzt = kraft <= 0.02 ? -1 : laeuft > 0 ? Math.floor(t * 9) : 0;
        if (jetzt !== takt) {
          takt = jetzt;
          lampenListe.forEach((l, i) => {
            const belegt = !l.daten || zufall(i * 3.7) > 0.24;
            const dunkelphase = l.daten && jetzt > 0 && zufall(i * 1.3 + jetzt * 0.71) < 0.4;
            lampen.faerbe(i, jetzt < 0 || !belegt || dunkelphase ? aus : zufall(i * 9.1) > 0.84 ? gelb : gruen);
          });
          lampen.fertig();
        }
        const schritt = kraft <= 0.02 ? -1 : Math.floor(t * 4);
        if (schritt !== schirmTakt) {
          schirmTakt = schritt;
          zeichneSchirm(schritt, schritt >= 0);
        }
        schirm.helle(wach, 0.1);
        wellen.forEach(({ l, n }, i) => {
          const lauf = (t * 0.4 + i / 3) % 1;
          n.scale.setScalar(0.08 + lauf * 0.24);
          n.position.y = M.DACH - 0.09 - lauf * 0.3;
          l.deck(laeuft * Math.sin(lauf * Math.PI) * 0.5);
        });
      },
    });
  }

  // Alles Feste einhängen: je Werkstoff ein Netz
  for (const name of fest.stoffe()) {
    const stoff = stoffe.nach[name];
    if (!stoff) {
      console.warn("Geräte: Werkstoff fehlt:", name);
      continue;
    }
    const n = new Mesh(merke(fest.geometrie(name)), stoff);
    n.castShadow = true;
    n.receiveShadow = true;
    gruppe.add(n);
  }
  // Einmal alles in den Ruhezustand stellen
  for (const d of liste) d.schritt(0, 0, 0);

  return {
    gruppe,
    liste,
    groesse: (breite, hoehe) => {
      for (const m of linien) m.resolution.set(breite, hoehe);
    },
    entferne: () => {
      for (const g of geometrien) g.dispose();
      for (const m of eigene) m.dispose();
      for (const m of linien) m.dispose();
      for (const t of texturen) t.dispose();
    },
  };
}
