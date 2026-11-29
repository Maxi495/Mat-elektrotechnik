import { Box3, MathUtils, PerspectiveCamera, Vector3 } from "three";

/**
 * Freie Kamera für das 3D-Haus.
 *
 * Die Kamera kreist um einen Zielpunkt: ziehen dreht, zoomen fährt auf den Punkt unter dem Zeiger zu.
 * Ist sie ganz nah, geht weiteres Zoomen in Schritten voran. So geht man durch Türen ins Haus.
 * Es gibt keine Wände für die Kamera: Sie darf überall hin, nur nicht unter den Boden.
 *
 * Draußen dreht sie sich um den Zielpunkt (das Haus dreht sich unter der Hand). Je näher sie ihm ist,
 * desto mehr dreht sie sich um den eigenen Standort: Im Raum sieht man sich um, ohne durch Wände zu schwenken.
 *
 * Alle Bewegungen laufen über Federn ohne Überschwingen: Sie fahren weich an und bremsen weich ab.
 * Geplante Flüge (wege.ts) geben je Bild Standort und Blickrichtung vor. Jede Eingabe bricht einen Flug ab,
 * sein Schwung läuft dann weich aus.
 */

export interface Halt {
  ort: Vector3;
  blick: Vector3;
}

/** Ränder der Bühne in Pixeln, die Text und Knöpfe belegen */
export interface Rand {
  links: number;
  rechts: number;
  oben: number;
  unten: number;
}

export interface Blick {
  ziel: Vector3;
  radius: number;
  /** Winkel von der Senkrechten, 0 = von oben */
  phi: number;
  /** Winkel um das Haus, 0 = von vorn, positiv nach rechts */
  theta: number;
}

/** Ein geplanter Flug. Die Kamera fragt je Bild ab, wo sie stehen und wohin sie sehen soll. */
export interface Flug {
  /** Sekunden */
  dauer: number;
  /** Standort nach t Sekunden */
  ort: (t: number, aus: Vector3) => Vector3;
  /** Blickrichtung nach t Sekunden, Länge 1 */
  richtung: (t: number, aus: Vector3) => Vector3;
  /** Abstand zum gedachten Drehpunkt vor der Kamera. Aus ihm folgt der Öffnungswinkel. */
  weite: (t: number) => number;
  /** Standort und Blickpunkt am Ende */
  ende: Halt;
}

/** Kurve "Strom" aus Design.md: cubic-bezier(0.65, 0, 0.35, 1), hier als gleichwertige Formel */
export const strom = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const GRENZE = { x0: -7, x1: 16.4, z0: -7, z1: 17, y0: 0.2, y1: 10.5 };
/** Kleinster Abstand zum Zielpunkt. Ist er erreicht, geht die Kamera in Schritten weiter. */
const NAH = 0.6;
/** Weg je vollem Zoomschritt beim Gehen, in Metern */
const GEHWEITE = 3.2;
/** Öffnungswinkel: draußen eng wie bei einem Modellfoto, drinnen weit wie im Raum */
const WINKEL_AUSSEN = 31;
const WINKEL_INNEN = 62;
/** So schnell folgen Drehung und Fahrt der Eingabe (1/s). Größer heißt direkter. */
const FEDER_DREH = 20;
const FEDER_FAHRT = 8;
const FEDER_VERSATZ = 8;
/** Höchste Drehrate in einem Flug, in Bogenmaß je Sekunde */
const DREHRATE = 3.4;

/** Wie weit die Kamera "drinnen" ist: 0 = Blick aufs ganze Haus, 1 = im Raum. Im Maß des Zoomens, also gleichmäßig je Zoomschritt. */
const innenVon = (radius: number) => 1 - MathUtils.smoothstep(Math.log(Math.max(0.01, radius)), Math.log(2.2), Math.log(12));
/** Anteil, mit dem sich die Kamera um den Zielpunkt dreht (1) statt um den eigenen Standort (0) */
const umsZiel = (radius: number) => MathUtils.smoothstep(radius, 1.2, 5);

/**
 * Kritisch gedämpfte Feder: nähert sich dem Soll ohne Überschwingen und fährt dabei weich an.
 * Rechnet genau, unabhängig von der Bildrate. Liefert Wert und Tempo.
 */
function feder(wert: number, tempo: number, soll: number, staerke: number, dt: number): [number, number] {
  const abstand = wert - soll;
  const e = Math.exp(-staerke * dt);
  const zug = (tempo + staerke * abstand) * dt;
  return [soll + (abstand + zug) * e, (tempo - staerke * zug) * e];
}

export class Kamera {
  readonly kamera = new PerspectiveCamera(WINKEL_AUSSEN, 1, 0.06, 260);

  /** Zielpunkt, Abstand (als Logarithmus, damit Zoomen gleichmäßig wirkt) und Winkel: jeweils Stand, Soll und Tempo */
  private ziel = new Vector3(4.7, 3.3, 4.0);
  private zielSoll = this.ziel.clone();
  private zielTempo = new Vector3();
  private lr = Math.log(34);
  private lrSoll = this.lr;
  private lrTempo = 0;
  private phi = 1.08;
  private phiSoll = 1.08;
  private phiTempo = 0;
  private theta = 0.72;
  private thetaSoll = 0.72;
  private thetaTempo = 0;

  /** Größter Abstand: Das ganze Grundstück passt ins Bild */
  private weit = 34;
  private heim: Blick = { ziel: this.ziel.clone(), radius: 34, phi: 1.08, theta: 0.72 };

  /** Verschiebung des Bilds, damit das Haus in der Mitte des freien Platzes steht */
  private groesse = { b: 1, h: 1 };
  private versatz = { x: 0, y: 0, tx: 0, ty: 0 };
  private versatzSoll = { x: 0, y: 0 };
  private eingepasst = false;

  private flug: { plan: Flug; zeit: number; richt: Vector3; schwung: Vector3; fertig?: () => void } | null = null;
  /** Tempo des Standorts, für den Schwung beim Start eines Flugs */
  private ortTempo = new Vector3();
  private ortVorher = new Vector3();
  /** Alles, was die Szene enthält. Aus dem Abstand zu diesem Kasten folgt die nahe Grenze der Tiefe. */
  private kasten = new Box3(new Vector3(-4.2, -0.6, -3.8), new Vector3(13.8, 19.5, 13.7));

  private dreht = false;
  private zeiger = new Map<number, { x: number; y: number; taste: number }>();
  private abstandVorher = 0;
  private mitteVorher = { x: 0, y: 0 };
  private gezogen = 0;
  private aufraeumen: (() => void)[] = [];
  private hilf = new Vector3();
  private hilf2 = new Vector3();
  private hilf3 = new Vector3();
  private hilf4 = new Vector3();

  /** Wird bei jeder Eingabe des Besuchers gerufen: Die Szene hört dann auf, von selbst zu drehen. */
  beiEingabe: () => void = () => {};
  /** Liefert den Punkt im Raum unter einer Stelle der Fläche, für das Zoomen auf den Zeiger */
  punktUnter: (x: number, y: number) => Vector3 | null = () => null;
  /**
   * Augenhöhe an einem Standort: die Höhe, in der man dort stünde. null, wo niemand steht (hoch über dem Haus).
   * Beim Hineingehen pendelt sich die Kamera auf diese Höhe ein und blickt geradeaus.
   */
  augenhoehe: (ort: Vector3) => number | null = () => null;

  /** "flaeche" ist die ganze Bühne samt den Punkten im Haus: Ziehen wirkt überall auf ihr. */
  constructor(
    private flaeche: HTMLElement,
    private melde: () => void,
    private ruhig: boolean,
  ) {
    this.setze();
    this.ortVorher.copy(this.kamera.position);
    this.hoere();
  }

  /* ------------------------------------------------------------ Zustand */

  get zielpunkt(): Vector3 {
    return this.ziel;
  }

  get abstand(): number {
    return Math.exp(this.lr);
  }

  /** Wie weit die Kamera "drinnen" ist: 0 = Blick aufs ganze Haus, 1 = im Raum */
  get innen(): number {
    return innenVon(this.abstand);
  }

  get faehrt(): boolean {
    return this.flug !== null;
  }

  /** Wurde seit dem Drücken gezogen? Dann ist das Loslassen kein Klick. */
  get wurdeGezogen(): boolean {
    return this.gezogen > 6;
  }

  /** Der Kasten um alles, was zu sehen ist. Die Szene meldet ihn einmal nach dem Aufbau. */
  setzeKasten(kasten: Box3): void {
    this.kasten.copy(kasten);
    this.richte();
  }

  /**
   * Passt den größten Abstand an Form und Größe der Bühne an.
   * "frei" nennt die Ränder in Pixeln, die Text und Knöpfe belegen: Das Haus steht in der Mitte des Rests.
   */
  passeEin(breite: number, hoehe: number, frei: Rand): void {
    const k = this.kamera;
    k.aspect = breite / Math.max(1, hoehe);
    this.groesse.b = breite;
    this.groesse.h = hoehe;
    this.versatzSoll.x = (frei.links - frei.rechts) / 2;
    this.versatzSoll.y = (frei.oben - frei.unten) / 2;
    const halb = Math.tan(MathUtils.degToRad(WINKEL_AUSSEN / 2));
    const hoch = Math.atan(halb * Math.max(0.3, (hoehe - frei.oben - frei.unten) / hoehe));
    const quer = Math.atan(halb * k.aspect * Math.max(0.3, (breite - frei.links - frei.rechts) / breite));
    // Für die Höhe zählt das Haus mit Dach, für die Breite das ganze Grundstück. Auf schmalen Bühnen nur das Haus.
    const vorher = this.weit;
    this.weit = MathUtils.clamp(Math.max(7.4 / Math.sin(hoch), (breite < 700 ? 7.6 : 11.4) / Math.sin(quer)), 24, 90);
    this.heim.radius = this.weit;
    // Stand die Kamera in der Übersicht, bleibt sie dort
    const soll = Math.exp(this.lrSoll);
    if (Math.abs(soll - vorher) < 0.5 || soll > this.weit) this.lrSoll = Math.log(this.weit);
    if (!this.eingepasst) {
      // Beim ersten Mal ohne Fahrt: Das Haus steht sofort richtig
      this.eingepasst = true;
      this.versatz.x = this.versatzSoll.x;
      this.versatz.y = this.versatzSoll.y;
      if (!this.flug) this.lr = this.lrSoll;
    }
    this.setze();
    this.melde();
  }

  /** Blick aufs ganze Haus */
  get uebersicht(): Blick {
    return { ziel: this.heim.ziel.clone(), radius: this.weit, phi: this.heim.phi, theta: this.heim.theta };
  }

  get istWeit(): boolean {
    return Math.exp(this.lrSoll) >= this.weit * 0.995;
  }

  /** Aktueller Standort und Blickpunkt */
  halt(): Halt {
    return { ort: this.kamera.position.clone(), blick: this.ziel.clone() };
  }

  /** Wo die Kamera in "sekunden" sein wird, wenn sie gerade fliegt. Sonst ihr Standort. So gehen Türen rechtzeitig auf. */
  voraus(sekunden: number, aus: Vector3): Vector3 {
    if (!this.flug) return aus.copy(this.kamera.position);
    return this.flug.plan.ort(Math.min(this.flug.plan.dauer, this.flug.zeit + sekunden), aus);
  }

  dreheVonSelbst(an: boolean): void {
    this.dreht = an && !this.ruhig;
    if (this.dreht) this.melde();
  }

  /* ------------------------------------------------------------ Bewegen */

  /** Einheitsvektor vom Zielpunkt zur Kamera */
  private strahl(phi: number, theta: number, aus: Vector3): Vector3 {
    const s = Math.sin(phi);
    return aus.set(s * Math.sin(theta), Math.cos(phi), s * Math.cos(theta));
  }

  /** Dreht. Winkel in Bogenmaß. Draußen um den Zielpunkt, im Raum um den eigenen Standort. */
  drehe(dTheta: number, dPhi: number): void {
    this.brichAb();
    const r = Math.exp(this.lrSoll);
    const w = umsZiel(r);
    // Drehpunkt auf dem Sehstrahl zwischen Kamera (w = 0) und Zielpunkt (w = 1)
    const mitte = this.hilf2.copy(this.zielSoll).addScaledVector(this.strahl(this.phiSoll, this.thetaSoll, this.hilf), (1 - w) * r);
    // Die Kamera bleibt über dem Boden
    const hebel = w * r;
    const tiefste = hebel > 0.001 ? Math.acos(MathUtils.clamp((0.25 - mitte.y) / hebel, -1, 1)) : Math.PI;
    this.thetaSoll += dTheta;
    this.phiSoll = MathUtils.clamp(this.phiSoll + dPhi, 0.06, Math.min(tiefste, 2.6));
    this.zielSoll.copy(mitte).addScaledVector(this.strahl(this.phiSoll, this.thetaSoll, this.hilf), -(1 - w) * r);
    this.klemmeZiel();
    this.melde();
  }

  /** Zoomt. faktor < 1 fährt heran. "punkt" bleibt dabei unter dem Zeiger. */
  zoome(faktor: number, punkt?: Vector3 | null): void {
    this.brichAb();
    const r0 = Math.exp(this.lrSoll);
    const u = this.strahl(this.phiSoll, this.thetaSoll, this.hilf);
    const ort = this.hilf2.copy(this.zielSoll).addScaledVector(u, r0);
    if (faktor < 1) {
      // Heran: auf den Punkt unter dem Zeiger zu, ohne Punkt geradeaus. Die Blickrichtung bleibt, wie sie ist.
      const weg = this.hilf3;
      let weite = r0;
      if (punkt) {
        weg.subVectors(punkt, ort);
        weite = weg.length();
        if (weite > 1e-4) weg.multiplyScalar(1 / weite);
        else weg.copy(u).negate();
      } else weg.copy(u).negate();
      const r1 = Math.max(NAH, r0 * faktor);
      // Nah am Haus wird aus dem Anflug ein Gang: Die Kamera geht waagrecht weiter, pendelt sich auf Augenhöhe ein
      // und richtet den Blick geradeaus. Sonst endete jeder Anflug von oben mit dem Blick auf den Fußboden.
      const hoehe = this.augenhoehe(ort);
      const gang = hoehe === null ? 0 : 1 - MathUtils.smoothstep(r1, NAH, 3.5);
      if (gang > 0) {
        weg.y *= 1 - gang;
        if (weg.lengthSq() > 1e-6) weg.normalize();
        else weg.copy(u).negate().setY(0).normalize();
      }
      // Ganz nah geht die Kamera in gleichen Schritten weiter, auch durch Türen. Sonst nähert sie sich dem Punkt,
      // ohne ihn zu erreichen. Ferne Treffer (durch eine Tür auf die Rückwand) zählen nur begrenzt, sonst springt sie.
      const schritt = r0 <= NAH * 1.02 ? (1 - faktor) * GEHWEITE : (1 - faktor) * Math.min(weite, Math.max(r0 * 1.6, 4));
      ort.addScaledVector(weg, schritt);
      if (hoehe !== null && gang > 0) {
        const anteil = gang * Math.min(1, (1 - faktor) * 1.6);
        ort.y += (hoehe - ort.y) * anteil;
        this.phiSoll += (1.5 - this.phiSoll) * anteil;
        this.strahl(this.phiSoll, this.thetaSoll, u);
      }
      this.lrSoll = Math.log(r1);
      this.zielSoll.copy(ort).addScaledVector(u, -r1);
    } else {
      // Heraus: vom Zielpunkt weg
      const r1 = Math.min(this.weit, r0 * faktor);
      this.lrSoll = Math.log(r1);
      if (r1 > this.weit * 0.55) {
        // Beim Herauszoomen wandert der Zielpunkt zurück zur Hausmitte
        const zurueck = MathUtils.smoothstep(r1, this.weit * 0.55, this.weit);
        this.zielSoll.lerp(this.heim.ziel, zurueck * 0.5);
        if (r1 >= this.weit) this.zielSoll.copy(this.heim.ziel);
      }
      // Wer aus dem Haus herauszoomt, blickt waagrecht. Auf dem Weg zur Übersicht steigt die Kamera wieder
      // auf ihre Höhe von oben: Sonst stünde sie am Ende flach vor dem Haus.
      if (this.phiSoll > this.heim.phi) {
        const hoch = MathUtils.smoothstep(r1, this.weit * 0.25, this.weit * 0.85) * Math.min(1, (faktor - 1) * 2.5);
        this.phiSoll += (this.heim.phi - this.phiSoll) * hoch;
      }
    }
    this.klemmeZiel();
    this.melde();
  }

  /** Verschiebt den Zielpunkt in der Bildebene. Angaben in Pixeln. */
  schiebe(dx: number, dy: number): void {
    this.brichAb();
    const hoehe = this.flaeche.clientHeight || 1;
    const jePixel = (2 * this.abstand * Math.tan(MathUtils.degToRad(this.kamera.fov / 2))) / hoehe;
    const rechts = this.hilf.setFromMatrixColumn(this.kamera.matrixWorld, 0);
    const oben = this.hilf2.setFromMatrixColumn(this.kamera.matrixWorld, 1);
    this.zielSoll.addScaledVector(rechts, -dx * jePixel).addScaledVector(oben, dy * jePixel);
    this.klemmeZiel();
    this.melde();
  }

  /** Geht auf dem Boden: vor und zurück in Blickrichtung, seitlich quer dazu. Angaben in Metern. */
  gehe(vor: number, seit: number): void {
    this.brichAb();
    const s = Math.sin(this.thetaSoll);
    const c = Math.cos(this.thetaSoll);
    // Blickrichtung auf dem Boden: von der Kamera zum Ziel
    this.zielSoll.x += -s * vor + c * seit;
    this.zielSoll.z += -c * vor - s * seit;
    this.klemmeZiel();
    this.melde();
  }

  /** Springt ohne Fahrt in einen Blick. */
  springe(b: Blick): void {
    this.flug = null;
    this.ziel.copy(b.ziel);
    this.zielSoll.copy(b.ziel);
    this.lr = this.lrSoll = Math.log(Math.max(NAH * 0.5, b.radius));
    this.phi = this.phiSoll = b.phi;
    this.theta = this.thetaSoll = b.theta;
    this.ruhe();
    this.setze();
    this.ortVorher.copy(this.kamera.position);
    this.ortTempo.set(0, 0, 0);
    this.melde();
  }

  /** Springt ohne Fahrt an einen Standort mit Blickpunkt. Der Schwung von vorher gilt dort nicht mehr. */
  springeZu(h: Halt): void {
    this.flug = null;
    this.uebernimm(h);
    this.ortVorher.copy(this.kamera.position);
    this.ortTempo.set(0, 0, 0);
  }

  /** Startet einen geplanten Flug. Am Ende steht die Kamera im letzten Halt. */
  fahre(plan: Flug, fertig?: () => void): void {
    const alt = this.flug;
    this.flug = null;
    alt?.fertig?.();
    if (this.ruhig || plan.dauer <= 0) {
      this.uebernimm(plan.ende);
      fertig?.();
      return;
    }
    // Aus der Bewegung heraus: Der Schwung läuft in den ersten Zehntelsekunden aus, statt hart zu enden
    const schwung = this.ortTempo.clone();
    if (schwung.length() > 60) schwung.setLength(60);
    this.flug = { plan, zeit: 0, richt: this.kamera.getWorldDirection(new Vector3()), schwung, fertig };
    this.melde();
  }

  /** Bricht einen laufenden Flug ab. Die Kamera gleitet in ihrem Schwung aus. */
  brichAb(): void {
    if (!this.flug) return;
    const fertig = this.flug.fertig;
    this.flug = null;
    // Eine Feder, deren Soll um "Tempo durch Stärke" voraus liegt, läuft ohne Zurückfedern aus
    this.zielSoll.copy(this.ziel).addScaledVector(this.zielTempo, 1 / FEDER_FAHRT);
    this.lrSoll = MathUtils.clamp(this.lr + this.lrTempo / FEDER_FAHRT, Math.log(NAH), Math.log(this.weit));
    this.phiSoll = MathUtils.clamp(this.phi + this.phiTempo / FEDER_DREH, 0.06, 2.6);
    this.thetaSoll = this.theta + this.thetaTempo / FEDER_DREH;
    this.klemmeZiel();
    fertig?.();
  }

  private ruhe(): void {
    this.zielTempo.set(0, 0, 0);
    this.lrTempo = 0;
    this.phiTempo = 0;
    this.thetaTempo = 0;
  }

  /** Macht aus Standort und Blickpunkt den Zustand der kreisenden Kamera. */
  private uebernimm(h: Halt): void {
    const v = this.hilf.subVectors(h.ort, h.blick);
    const r = Math.max(NAH * 0.5, v.length());
    this.ziel.copy(h.blick);
    this.zielSoll.copy(h.blick);
    this.lr = this.lrSoll = Math.log(r);
    this.phi = this.phiSoll = Math.acos(MathUtils.clamp(v.y / r, -1, 1));
    this.theta = this.thetaSoll = Math.atan2(v.x, v.z);
    this.ruhe();
    this.setze();
    this.melde();
  }

  /** Ein Schritt. Liefert true, solange sich die Kamera noch bewegt. */
  schritt(dt: number): boolean {
    const bewegt = this.flug ? this.fliege(dt) : this.folge(dt);
    // Tempo des Standorts, leicht geglättet
    const k = this.kamera.position;
    const jetzt = this.hilf4.subVectors(k, this.ortVorher).multiplyScalar(1 / dt);
    this.ortTempo.lerp(jetzt, Math.min(1, dt * 30));
    this.ortVorher.copy(k);
    return bewegt;
  }

  /** Ein Schritt im Flug */
  private fliege(dt: number): boolean {
    const f = this.flug;
    if (!f) return false;
    const plan = f.plan;
    f.zeit += dt;
    const t = Math.min(f.zeit, plan.dauer);
    const ort = plan.ort(t, this.kamera.position);
    // Schwung von vorher: steigt nicht an, klingt in gut einer halben Sekunde ab
    if (f.schwung.lengthSq() > 0.0025) ort.addScaledVector(f.schwung, f.zeit * Math.exp(-7 * f.zeit));

    // Blickrichtung: folgt dem Plan weich und nie schneller als die höchste Drehrate
    const soll = plan.richtung(t, this.hilf);
    let rest = f.richt.angleTo(soll);
    if (rest > 1e-6) {
      const stueck = Math.min(rest * (1 - Math.exp(-dt * 18)), DREHRATE * dt);
      const achse = this.hilf2.crossVectors(f.richt, soll);
      if (achse.lengthSq() > 1e-12) f.richt.applyAxisAngle(achse.normalize(), stueck).normalize();
      else f.richt.lerp(soll, 0.5).normalize();
      rest -= stueck;
    }

    // Den Zustand der kreisenden Kamera mitführen: So kann jede Eingabe den Flug nahtlos übernehmen
    const weite = Math.max(NAH * 0.5, plan.weite(t));
    const zielVorher = this.hilf3.copy(this.ziel);
    const lrVorher = this.lr;
    const phiVorher = this.phi;
    const thetaVorher = this.theta;
    this.ziel.copy(ort).addScaledVector(f.richt, weite);
    this.lr = Math.log(weite);
    this.phi = Math.acos(MathUtils.clamp(-f.richt.y, -1, 1));
    this.theta = Math.atan2(-f.richt.x, -f.richt.z);
    let dTheta = this.theta - thetaVorher;
    if (dTheta > Math.PI) dTheta -= 2 * Math.PI;
    else if (dTheta < -Math.PI) dTheta += 2 * Math.PI;
    this.zielTempo.subVectors(this.ziel, zielVorher).multiplyScalar(1 / dt);
    this.lrTempo = (this.lr - lrVorher) / dt;
    this.phiTempo = (this.phi - phiVorher) / dt;
    this.thetaTempo = dTheta / dt;
    this.zielSoll.copy(this.ziel);
    this.lrSoll = this.lr;
    this.phiSoll = this.phi;
    this.thetaSoll = this.theta;
    this.folgeVersatz(dt);
    this.richte();

    if (f.zeit >= plan.dauer && (rest < 0.0008 || f.zeit > plan.dauer + 1.5)) {
      const fertig = f.fertig;
      this.flug = null;
      this.uebernimm(plan.ende);
      fertig?.();
    }
    return true;
  }

  /** Ein Schritt ohne Flug: Stand folgt dem Soll */
  private folge(dt: number): boolean {
    if (this.dreht) this.thetaSoll += dt * 0.07;
    if (this.ruhig) {
      this.ziel.copy(this.zielSoll);
      this.lr = this.lrSoll;
      this.phi = this.phiSoll;
      this.theta = this.thetaSoll;
      this.ruhe();
      this.versatz.x = this.versatzSoll.x;
      this.versatz.y = this.versatzSoll.y;
      this.setze();
      return false;
    }
    const z = this.ziel;
    const s = this.zielSoll;
    const v = this.zielTempo;
    [z.x, v.x] = feder(z.x, v.x, s.x, FEDER_FAHRT, dt);
    [z.y, v.y] = feder(z.y, v.y, s.y, FEDER_FAHRT, dt);
    [z.z, v.z] = feder(z.z, v.z, s.z, FEDER_FAHRT, dt);
    [this.lr, this.lrTempo] = feder(this.lr, this.lrTempo, this.lrSoll, FEDER_FAHRT, dt);
    [this.phi, this.phiTempo] = feder(this.phi, this.phiTempo, this.phiSoll, FEDER_DREH, dt);
    [this.theta, this.thetaTempo] = feder(this.theta, this.thetaTempo, this.thetaSoll, FEDER_DREH, dt);
    const versatz = this.folgeVersatz(dt);
    this.setze();
    const weg = z.distanceTo(s) + Math.abs(this.lr - this.lrSoll) + Math.abs(this.phi - this.phiSoll) + Math.abs(this.theta - this.thetaSoll);
    const tempo = v.length() + Math.abs(this.lrTempo) + Math.abs(this.phiTempo) + Math.abs(this.thetaTempo);
    const steht = weg < 0.0004 && tempo < 0.003;
    if (steht && !this.dreht) {
      // Ganz ankommen, damit kein Rest stehen bleibt
      z.copy(s);
      this.lr = this.lrSoll;
      this.phi = this.phiSoll;
      this.theta = this.thetaSoll;
      this.ruhe();
      this.setze();
    }
    return this.dreht || !steht || versatz;
  }

  /** Die Verschiebung des Bilds gleitet zum Soll, statt zu springen (am Handy schiebt die Tafel das Haus nach oben) */
  private folgeVersatz(dt: number): boolean {
    const v = this.versatz;
    const s = this.versatzSoll;
    if (v.x === s.x && v.y === s.y) return false;
    [v.x, v.tx] = feder(v.x, v.tx, s.x, FEDER_VERSATZ, dt);
    [v.y, v.ty] = feder(v.y, v.ty, s.y, FEDER_VERSATZ, dt);
    if (Math.abs(v.x - s.x) + Math.abs(v.y - s.y) < 0.2 && Math.abs(v.tx) + Math.abs(v.ty) < 2) {
      v.x = s.x;
      v.y = s.y;
      v.tx = v.ty = 0;
    }
    return true;
  }

  private klemmeZiel(): void {
    const z = this.zielSoll;
    z.x = MathUtils.clamp(z.x, GRENZE.x0, GRENZE.x1);
    z.y = MathUtils.clamp(z.y, GRENZE.y0, GRENZE.y1);
    z.z = MathUtils.clamp(z.z, GRENZE.z0, GRENZE.z1);
    // Die Kamera bleibt über dem Boden: Fehlt Höhe, rückt der Zielpunkt nach oben
    const hoehe = z.y + Math.exp(this.lrSoll) * Math.cos(this.phiSoll);
    if (hoehe < 0.25) z.y += 0.25 - hoehe;
  }

  /** Stellt die Kamera aus Zielpunkt, Abstand und Winkeln. */
  private setze(): void {
    this.kamera.position.copy(this.ziel).addScaledVector(this.strahl(this.phi, this.theta, this.hilf), Math.exp(this.lr));
    this.richte();
  }

  private richte(): void {
    const k = this.kamera;
    k.lookAt(this.ziel);
    k.fov = MathUtils.lerp(WINKEL_AUSSEN, WINKEL_INNEN, innenVon(Math.exp(this.lr)));
    // Tiefe: Die nahe Grenze rückt so weit hinaus, wie nichts davor liegt. Je weiter sie draußen ist, desto feiner
    // trennt die Grafikkarte Flächen, die dicht hintereinander liegen. Sonst flimmern sie aus der Ferne.
    k.near = MathUtils.clamp(this.kasten.distanceToPoint(k.position) * 0.5, 0.06, 30);
    const v = this.versatz;
    if (v.x || v.y) k.setViewOffset(this.groesse.b, this.groesse.h, -v.x, -v.y, this.groesse.b, this.groesse.h);
    else if (k.view?.enabled) k.clearViewOffset();
    k.updateProjectionMatrix();
    k.updateMatrixWorld();
  }

  /* ------------------------------------------------------------ Eingaben */

  private hoere(): void {
    const f = this.flaeche;
    const an = <K extends keyof HTMLElementEventMap>(art: K, tu: (e: HTMLElementEventMap[K]) => void, opt?: AddEventListenerOptions) => {
      f.addEventListener(art, tu, opt);
      this.aufraeumen.push(() => f.removeEventListener(art, tu, opt));
    };

    // Der Zeiger wird erst festgehalten, wenn wirklich gezogen wird. So bleibt ein Klick auf einen Punkt im Haus
    // ein Klick, und ein Ziehen, das auf einem Punkt beginnt, dreht trotzdem das Haus.
    const halte = (id: number) => {
      try {
        f.setPointerCapture(id);
      } catch {
        // Der Zeiger ist schon weg: nichts zu halten
      }
    };

    an("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button > 2) return;
      this.zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY, taste: e.button });
      this.gezogen = 0;
      if (this.zeiger.size === 2) {
        this.merkeZwei();
        for (const id of this.zeiger.keys()) halte(id);
      }
      this.beiEingabe();
    });

    an("pointermove", (e) => {
      const z = this.zeiger.get(e.pointerId);
      if (!z) return;
      const dx = e.clientX - z.x;
      const dy = e.clientY - z.y;
      z.x = e.clientX;
      z.y = e.clientY;
      const vorher = this.gezogen;
      this.gezogen += Math.abs(dx) + Math.abs(dy);
      if (this.zeiger.size === 1) {
        if (this.gezogen <= 6) return;
        if (vorher <= 6) halte(e.pointerId);
        if (z.taste === 2 || z.taste === 1 || e.shiftKey) this.schiebe(dx, dy);
        else {
          // Draußen dreht ein Zug über die Bühnenhöhe gut eine halbe Runde. Im Raum folgt das Bild dem Zeiger
          // nur wenig schneller als die Hand, sonst schwenkt der Blick zu heftig.
          const hoehe = Math.max(320, f.clientHeight);
          const fern = (Math.PI * 1.15) / hoehe;
          const nah = (MathUtils.degToRad(this.kamera.fov) * 1.5) / hoehe;
          const tempo = MathUtils.lerp(nah, fern, umsZiel(Math.exp(this.lrSoll)));
          this.drehe(-dx * tempo, -dy * tempo);
        }
      } else if (this.zeiger.size === 2) {
        const [a, b] = Array.from(this.zeiger.values());
        const abstand = Math.hypot(a.x - b.x, a.y - b.y);
        const mitte = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        if (this.abstandVorher > 0 && abstand > 0) {
          const kasten = f.getBoundingClientRect();
          this.zoome(this.abstandVorher / abstand, this.punktUnter(mitte.x - kasten.left, mitte.y - kasten.top));
        }
        this.schiebe(mitte.x - this.mitteVorher.x, mitte.y - this.mitteVorher.y);
        this.abstandVorher = abstand;
        this.mitteVorher = mitte;
      }
    });

    const los = (e: PointerEvent) => {
      this.zeiger.delete(e.pointerId);
      if (this.zeiger.size === 1) {
        // Vom Zoomen mit zwei Fingern zurück zum Drehen: nicht springen
        this.gezogen = 7;
      }
    };
    an("pointerup", los);
    an("pointercancel", los);
    an("contextmenu", (e) => e.preventDefault());

    an("keydown", (e) => {
      const schritt = e.shiftKey ? 0.32 : 0.14;
      let erkannt = true;
      switch (e.key) {
        case "ArrowLeft":
          this.drehe(-schritt, 0);
          break;
        case "ArrowRight":
          this.drehe(schritt, 0);
          break;
        case "ArrowUp":
          this.drehe(0, -schritt * 0.7);
          break;
        case "ArrowDown":
          this.drehe(0, schritt * 0.7);
          break;
        case "+":
        case "=":
          this.zoome(0.8);
          break;
        case "-":
        case "_":
          this.zoome(1.25);
          break;
        case "w":
        case "W":
          this.gehe(0.8, 0);
          break;
        case "s":
        case "S":
          this.gehe(-0.8, 0);
          break;
        case "a":
        case "A":
          this.gehe(0, -0.8);
          break;
        case "d":
        case "D":
          this.gehe(0, 0.8);
          break;
        default:
          erkannt = false;
      }
      if (erkannt) {
        e.preventDefault();
        this.beiEingabe();
      }
    });
  }

  private merkeZwei(): void {
    const [a, b] = Array.from(this.zeiger.values());
    this.abstandVorher = Math.hypot(a.x - b.x, a.y - b.y);
    this.mitteVorher = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  entferne(): void {
    for (const weg of this.aufraeumen) weg();
    this.aufraeumen = [];
    this.flug = null;
  }
}
