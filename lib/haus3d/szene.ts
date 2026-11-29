import {
  Box3,
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  Mesh,
  NeutralToneMapping,
  PCFShadowMap,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from "three";
import { leistungsReihenfolge, type LeistungId } from "@/daten/adressen";
import { baueDinge, type Wunsch } from "./dinge";
import { AUSSENLICHT, baueHaus, leuchtkugel, M, RAEUME, type RaumId } from "./haus";
import { Kamera, type Blick, type Halt, type Rand } from "./kamera";
import { baueLeitung } from "./leitung";
import { ORTE } from "./orte";
import { baueStoffe, GLUEHLICHT } from "./stoffe";
import { baueTeile } from "./teile";
import { abstandZumHaus, planeFlug, type Frei, type Ziel } from "./wege";

/**
 * Die 3D-Szene des Hauses: Bild, Licht, Kamera, die neun Leistungen und der Takt, in dem gezeichnet wird.
 * Gezeichnet wird nur, wenn sich etwas ändert. Steht alles still, ruht auch die Grafikkarte.
 */

export interface Punktlage {
  id: LeistungId;
  x: number;
  y: number;
  /** Liegt der Punkt im Bild und vor der Kamera? */
  sichtbar: boolean;
}

export interface Szenenwunsch {
  /** In dieses Element kommt die Zeichenfläche */
  buehne: HTMLElement;
  /** "Weniger Bewegung": keine Fahrten, keine Dauerbewegung */
  ruhig: boolean;
  /** Ränder der Bühne in Pixeln, die Text und Knöpfe belegen. Das Haus steht in der Mitte des Rests. */
  frei: () => Rand;
  /** Der Besucher hat im Haus eine Leistung angeklickt */
  beiWahl: (id: LeistungId) => void;
  /** Lage der neun Punkte im Bild, nach jedem gezeichneten Bild */
  beiPunkten: (lagen: Punktlage[]) => void;
  /** Der Besucher hat zum ersten Mal selbst gedreht oder gezoomt */
  beiEingabe?: () => void;
  /** Die Kamera ist nah herangefahren oder wieder zurück in der Übersicht */
  beiNaehe?: (nah: boolean) => void;
  /** Der Browser hat der Szene die Grafik entzogen (true) oder zurückgegeben (false) */
  beiAusfall?: (aus: boolean) => void;
}

export interface Hausszene {
  waehle: (id: LeistungId | null) => void;
  zurUebersicht: () => void;
  zoome: (faktor: number) => void;
  /** Größe neu lesen, zum Beispiel nach dem Wechsel in den Vollbildmodus */
  passeAn: () => void;
  entferne: () => void;
  /** Nur zum Prüfen: Kamera frei stellen */
  stelle?: (blick: { ziel: [number, number, number]; radius: number; phi: number; theta: number }) => void;
  /** Nur zum Prüfen: Zeichenaufrufe und Dreiecke des letzten Bilds, Bildpunktdichte und der Stand der Regelung (siehe `regle`) */
  zahlen?: () => { aufrufe: number; dreiecke: number; dichte: number; bildzeit: number; kosten: number; fahrt: number; ruhe: number };
  /** Für das Standbild: das Haus in der Übersicht auf durchsichtigem Grund, als PNG-Daten */
  foto?: (breite: number, hoehe: number) => string;
  /** Nur zum Prüfen: Standort, Blickpunkt und Öffnungswinkel der Kamera */
  lage?: () => { ort: number[]; blick: number[]; winkel: number; faehrt: boolean };
  /** Nur zum Prüfen: Wo liegt ein Punkt des Hauses im Bild? In Pixeln der Bühne. */
  imBild?: (x: number, y: number, z: number) => [number, number];
}

const nah = (a: Vector3, x: number, y: number, z: number, weite: number) => {
  const dx = a.x - x;
  const dy = a.y - y;
  const dz = a.z - z;
  return dx * dx + dy * dy + dz * dz < weite * weite;
};

/** Gibt dem Browser Luft: Der Aufbau der Szene läuft in mehreren kurzen Schritten statt in einem langen. */
const atempause = () => new Promise<void>((weiter) => setTimeout(weiter, 0));

/** So viele Bildpunkte rechnet die Szene höchstens. Darüber wird auch eine gute Grafikkarte zäh. */
const HOECHSTENS = 6.5e6;

export async function starteSzene(wunsch: Szenenwunsch): Promise<Hausszene> {
  const { buehne, ruhig } = wunsch;

  const bild = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  bild.toneMapping = NeutralToneMapping;
  bild.toneMappingExposure = 1.0;
  bild.shadowMap.enabled = true;
  bild.shadowMap.type = PCFShadowMap;
  bild.shadowMap.autoUpdate = false;
  bild.localClippingEnabled = true;
  const flaeche = bild.domElement;
  flaeche.className = "haus3d__flaeche";
  // Three.js setzt "display: block" fest an die Fläche. Das Stylesheet soll sie aber ausblenden können.
  flaeche.style.display = "";
  flaeche.tabIndex = 0;
  // Die Fläche nimmt Tasten an: Pfeile drehen, Plus und Minus zoomen. Die neun Leistungen wählt man über die Knöpfe darunter.
  flaeche.setAttribute("role", "application");
  flaeche.setAttribute("aria-label", "3D-Ansicht des Hauses. Pfeiltasten drehen das Haus, Plus und Minus zoomen, W, A, S und D gehen.");
  buehne.appendChild(flaeche);
  // Blende: hält beim Überblenden das alte Bild, während die Kamera schon am neuen Ort steht
  const blende = document.createElement("canvas");
  blende.className = "haus3d__blende";
  blende.setAttribute("aria-hidden", "true");
  buehne.appendChild(blende);

  /*
   * Auflösung: etwas feiner als der Bildschirm, damit Kanten und feine Linien ruhig stehen (auf einfachen
   * Bildschirmen 1,75-fach, auf hochauflösenden bis 2,25-fach), begrenzt durch die Zahl der Bildpunkte.
   * Kommt die Grafikkarte in der Bewegung nicht nach, sinkt die Auflösung, bis das Bild wieder flüssig läuft.
   */
  const volleDichte = () => {
    const b = buehne.clientWidth || 1;
    const h = buehne.clientHeight || 1;
    const gewuenscht = MathUtils.clamp((window.devicePixelRatio || 1) * 1.125, 1.75, 2.25);
    return Math.max(1, Math.min(gewuenscht, Math.sqrt(HOECHSTENS / (b * h))));
  };
  /** Anteil der vollen Auflösung: in der Fahrt und bei stehender Kamera getrennt geregelt */
  const stufe = { fahrt: 1, ruhe: 1 };
  let dichte = 0;
  const setzeDichte = (anteil: number) => {
    const neu = Math.round(volleDichte() * anteil * 100) / 100;
    if (neu === dichte) return;
    dichte = neu;
    bild.setPixelRatio(neu);
  };
  setzeDichte(1);

  const szene = new Scene();
  const stoffe = baueStoffe();
  stoffe.schaerfe(Math.min(8, bild.capabilities.getMaxAnisotropy()));

  // Bewusst ohne gespiegelte Umgebung: Sie kostet beim Start am meisten Rechenzeit und bringt dem matten Modell wenig.
  const HIMMEL = 1.85;
  /** Aufleuchten beim Blitzschlag, 0 bis 1 */
  let blitzlicht = 0;
  const himmel = new HemisphereLight(0xf0f4f9, 0x6d727a, HIMMEL);
  szene.add(himmel);
  // Aufhellung von rechts hinten, ohne Schatten: Die Seiten im Schatten der Sonne saufen sonst ab
  const aufhellung = new DirectionalLight(0xe3ebf6, 0.85);
  aufhellung.position.set(4.7 + 12, 9, 3.8 - 9);
  aufhellung.target.position.set(4.7, 3, 3.8);
  szene.add(aufhellung, aufhellung.target);
  const sonne = new DirectionalLight(0xfff2de, 2.45);
  sonne.position.set(4.7 - 10, 18, 3.8 + 13);
  sonne.target.position.set(4.7, 2, 3.8);
  sonne.castShadow = true;
  // Schatten doppelt so fein, wo die Grafikkarte es hergibt. Die Karte wird nur neu gerechnet, wenn sich eine Tür bewegt.
  const fein = bild.capabilities.maxTextureSize >= 8192 && !window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  sonne.shadow.mapSize.set(fein ? 4096 : 2048, fein ? 4096 : 2048);
  sonne.shadow.camera.left = -14;
  sonne.shadow.camera.right = 14;
  sonne.shadow.camera.top = 14;
  sonne.shadow.camera.bottom = -14;
  sonne.shadow.camera.near = 1;
  sonne.shadow.camera.far = 60;
  sonne.shadow.bias = -0.0004;
  sonne.shadow.normalBias = fein ? 0.02 : 0.03;
  sonne.shadow.radius = 2.5;
  szene.add(sonne, sonne.target);

  await atempause();

  // Das Haus: je Werkstoff ein Netz
  const haus = baueHaus();
  const fest: Mesh[] = [];
  for (const name of haus.stoffe()) {
    const stoff = stoffe.nach[name];
    if (!stoff) {
      console.warn("Haus: Werkstoff fehlt:", name);
      continue;
    }
    const netz = new Mesh(haus.geometrie(name), stoff);
    netz.castShadow = name !== "glas";
    netz.receiveShadow = name !== "glas";
    netz.name = name;
    if (name === "glas") netz.renderOrder = 2;
    szene.add(netz);
    fest.push(netz);
  }
  // Wegeleuchten: leuchten immer ein wenig
  const kugel = leuchtkugel();
  const leuchtstoff = stoffe.leuchtend(GLUEHLICHT, 1.1);
  for (const [x, y, z] of AUSSENLICHT) {
    const n = new Mesh(kugel, leuchtstoff);
    n.position.set(x, y, z);
    szene.add(n);
  }

  await atempause();
  const teile = baueTeile(stoffe);
  const dinge = await baueDinge(stoffe, atempause);
  const leitung = baueLeitung(ruhig);
  szene.add(teile.gruppe, dinge.gruppe, leitung.gruppe);
  await atempause();

  let schmutzig = true;
  let dran = 0;
  // Gezeichnet wird nur, wenn die Szene fertig aufgebaut, die Bühne im Bild und der Tab sichtbar ist
  let zuSehen = false;
  let fertig = false;
  let imBild = true;
  let letzte = performance.now();
  let zeit = 0;
  let istNah = false;
  const melde = () => {
    schmutzig = true;
    fordere();
  };

  const kamera = new Kamera(buehne, melde, ruhig);
  let selbstGedreht = false;
  kamera.beiEingabe = () => {
    kamera.dreheVonSelbst(false);
    if (!selbstGedreht) {
      selbstGedreht = true;
      wunsch.beiEingabe?.();
    }
  };
  // Augenhöhe je Geschoss: im Haus und davor 1,6 m über dem Boden, auf der Dachterrasse und im Dachgeschoss ebenso.
  // Hoch über dem Dach und fern vom Haus steht niemand, dort bleibt die Kamera, wie sie ist.
  kamera.augenhoehe = (p) => {
    const imGrundriss = p.x > -0.6 && p.x < M.X1 + 0.6 && p.z > -0.6 && p.z < M.KRAG + 0.6;
    if (imGrundriss) {
      if (p.y > M.DACH + 0.2) return null;
      return p.y < M.OG - 0.15 ? 1.6 : p.y < M.DG - 0.15 ? M.OG + 1.6 : M.DG + 1.6;
    }
    const dx = Math.max(0, -p.x, p.x - M.X1);
    const dz = Math.max(0, -p.z, p.z - M.KRAG);
    return p.y < 3.4 && Math.hypot(dx, dz) < 7 ? 1.6 : null;
  };
  // Der Kasten um alles, was zu sehen ist: Aus dem Abstand zu ihm stellt die Kamera die Tiefe ein
  {
    const kasten = new Box3();
    szene.updateMatrixWorld(true);
    for (const n of fest) kasten.expandByObject(n);
    kasten.expandByObject(teile.gruppe).expandByObject(dinge.gruppe);
    kasten.expandByScalar(1);
    // Der Blitz kommt von weit oben
    kasten.max.y = Math.max(kasten.max.y, M.DACH + 12);
    kamera.setzeKasten(kasten);
  }

  /* ------------------------------------------------------------ Treffen: Was liegt unter dem Zeiger? */

  const strahl = new Raycaster();
  const stelle = new Vector2();
  const treffpunkt = new Vector3();
  const waende: Object3D[] = [...fest.filter((n) => n.name !== "glas"), teile.gruppe];
  const richte = (x: number, y: number) => {
    stelle.set((x / Math.max(1, flaeche.clientWidth)) * 2 - 1, -(y / Math.max(1, flaeche.clientHeight)) * 2 + 1);
    strahl.setFromCamera(stelle, kamera.kamera);
    // Die nahe Grenze der Kamera wandert mit dem Abstand. Der Suchstrahl beginnt trotzdem am Standort.
    strahl.near = 0;
    strahl.far = Infinity;
  };
  kamera.punktUnter = (x, y) => {
    richte(x, y);
    const treffer = strahl.intersectObjects(waende, true)[0];
    return treffer ? treffer.point : null;
  };
  /** Welche Leistung liegt unter dieser Stelle? Wände davor verdecken sie. */
  const leistungUnter = (x: number, y: number): LeistungId | null => {
    richte(x, y);
    let beste: LeistungId | null = null;
    let abstand = Infinity;
    for (const d of dinge.liste) {
      for (const g of d.griffe) {
        if (!strahl.ray.intersectBox(g, treffpunkt)) continue;
        const weite = treffpunkt.distanceTo(strahl.ray.origin);
        if (weite < abstand) {
          abstand = weite;
          beste = d.id;
        }
      }
    }
    if (!beste) return null;
    const wand = strahl.intersectObjects(waende, true)[0];
    return wand && wand.distance < abstand - 0.45 ? null : beste;
  };

  /**
   * Ist die Strecke frei? Geprüft wird gegen alle festen Teile des Hauses, auch Glas. Türen und Tor zählen nicht:
   * Sie gehen auf, wenn die Kamera kommt. Zwei Strahlen links und rechts halten Abstand zu Wänden und Türrahmen.
   */
  const sucher = new Raycaster();
  const weg = new Vector3();
  const quer = new Vector3();
  const anfang = new Vector3();
  const frei: Frei = (a, b, luft = 0.28) => {
    weg.subVectors(b, a);
    const strecke = weg.length();
    if (strecke < 0.02) return true;
    weg.multiplyScalar(1 / strecke);
    sucher.set(a, weg);
    sucher.near = 0;
    sucher.far = strecke;
    if (sucher.intersectObjects(fest, false).length) return false;
    // Seitlich versetzt, ohne die Enden: Dort steht die Kamera oft dicht an einer Wand
    const rand = Math.min(0.35, strecke * 0.25);
    quer.set(-weg.z, 0, weg.x);
    if (quer.lengthSq() < 1e-6) quer.set(1, 0, 0);
    quer.normalize().multiplyScalar(luft);
    for (const seite of [1, -1]) {
      anfang.copy(a).addScaledVector(weg, rand).addScaledVector(quer, seite);
      sucher.set(anfang, weg);
      sucher.far = strecke - 2 * rand;
      if (sucher.intersectObjects(fest, false).length) return false;
    }
    return true;
  };

  let gedrueckt = false;
  const druck = () => {
    gedrueckt = true;
  };
  const los = (e: PointerEvent) => {
    if (!gedrueckt) return;
    gedrueckt = false;
    if (kamera.wurdeGezogen || e.button > 0) return;
    const kasten = flaeche.getBoundingClientRect();
    const id = leistungUnter(e.clientX - kasten.left, e.clientY - kasten.top);
    if (id) wunsch.beiWahl(id);
  };
  let zeigerPruefen = 0;
  const schwebt = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || e.buttons || zeigerPruefen) return;
    const x = e.clientX;
    const y = e.clientY;
    zeigerPruefen = requestAnimationFrame(() => {
      zeigerPruefen = 0;
      const kasten = flaeche.getBoundingClientRect();
      flaeche.style.cursor = leistungUnter(x - kasten.left, y - kasten.top) ? "pointer" : "";
    });
  };
  flaeche.addEventListener("pointerdown", druck);
  flaeche.addEventListener("pointerup", los);
  flaeche.addEventListener("pointermove", schwebt);

  /* ------------------------------------------------------------ Größe */

  let breite = 0;
  let hoehe = 0;
  const passeAn = () => {
    const b = buehne.clientWidth;
    const h = buehne.clientHeight;
    if (!b || !h) return;
    const neu = b !== breite || h !== hoehe;
    if (neu) {
      breite = b;
      hoehe = h;
      dichte = 0;
      setzeDichte(kamera.faehrt ? stufe.fahrt : stufe.ruhe);
      bild.setSize(b, h, false);
      dinge.groesse(b, h);
      leitung.groesse(b, h);
    }
    kamera.passeEin(b, h, wunsch.frei());
    melde();
    // Eine neue Größe leert die Fläche. Sofort neu zeichnen, sonst steht ein Bild lang nichts da.
    if (neu && zuSehen) zeichneSofort();
  };
  const groesse = new ResizeObserver(passeAn);
  groesse.observe(buehne);

  /* ------------------------------------------------------------ Zoomen mit dem Rad */

  let zuletztGezoomt = -1e9;
  const rad = (e: WheelEvent) => {
    const gezielt = e.ctrlKey || e.metaKey;
    const heran = e.deltaY < 0;
    if (!gezielt) {
      if (window.scrollY > 24) return;
      if (!heran && kamera.istWeit) {
        // Das Haus ist ganz zu sehen: Die Seite scrollt weiter. Nur nicht im selben Schwung, mit dem gerade
        // herausgezoomt wurde, sonst rutscht die Seite ungewollt davon.
        if (e.timeStamp - zuletztGezoomt > 420) return;
        zuletztGezoomt = e.timeStamp;
        e.preventDefault();
        return;
      }
    }
    zuletztGezoomt = e.timeStamp;
    e.preventDefault();
    const kasten = flaeche.getBoundingClientRect();
    const weite = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
    const faktor = Math.exp(MathUtils.clamp(weite, -160, 160) * (gezielt ? 0.011 : 0.0021));
    kamera.zoome(faktor, heran ? kamera.punktUnter(e.clientX - kasten.left, e.clientY - kasten.top) : null);
    kamera.beiEingabe();
  };
  buehne.addEventListener("wheel", rad, { passive: false });

  /* ------------------------------------------------------------ Leben: Auswahl, Licht, Türen */

  let aktiv: LeistungId | null = null;
  /** Wann die Kamera bei der gewählten Leistung angekommen ist. Vorher läuft deren Vorführung nicht los. */
  let angekommen = -1;
  let flugNr = 0;
  const kraft = new Map<LeistungId, number>(leistungsReihenfolge.map((id) => [id, 0]));
  /** Sekunden, seit die Vorführung jeder Leistung läuft. Beim Ausblenden läuft die Uhr weiter, statt zu springen. */
  const uhr = new Map<LeistungId, number>(leistungsReihenfolge.map((id) => [id, 0]));
  const raumIds = Object.keys(RAEUME) as RaumId[];
  const blickpunkt = new Vector3();
  const bald = new Vector3();

  /** In welchem Raum steht die Kamera? */
  const raumDer = (p: Vector3): RaumId | null => {
    for (const id of raumIds) {
      const r = RAEUME[id];
      if (p.x > r.x0 - 0.15 && p.x < r.x1 + 0.15 && p.z > r.z0 - 0.15 && p.z < r.z1 + 0.15 && p.y > r.y0 && p.y < r.y1 + 0.2) return id;
    }
    return null;
  };

  function lebe(dt: number): boolean {
    let lebt = false;
    const ort = kamera.kamera.position;

    // Die Leistungen: Die gewählte fährt hoch, die anderen herunter
    let will: Wunsch = {};
    for (const d of dinge.liste) {
      const gewaehlt = d.id === aktiv;
      const ziel = gewaehlt ? 1 : 0;
      let k = kraft.get(d.id) ?? 0;
      if (k !== ziel) {
        k = ruhig ? ziel : ziel > k ? Math.min(1, k + dt * 1.8) : Math.max(0, k - dt * 2.6);
        kraft.set(d.id, k);
        lebt = true;
        if (k === 0) {
          uhr.set(d.id, 0);
          d.schritt(0, 0, zeit);
        }
      }
      if (k > 0) {
        // Die Vorführung beginnt, wenn die Kamera da ist. Bei "weniger Bewegung" steht jedes Ding
        // in seinem fertigen Zustand: Automaten an, Messung bestanden.
        let seit = uhr.get(d.id) ?? 0;
        if (ruhig) seit = 5;
        else if (!gewaehlt) seit += dt;
        else seit = angekommen >= 0 ? Math.max(0, zeit - angekommen) : 0;
        uhr.set(d.id, seit);
        const antwort = d.schritt(k, seit, zeit);
        if (gewaehlt && antwort) will = antwort;
        if (gewaehlt && !ruhig) lebt = true;
      }
    }

    // Türen gehen auf, bevor die Kamera da ist: Im Flug zählt auch, wo sie in einer Sekunde sein wird
    kamera.voraus(1.1, bald);
    const kommt = (x: number, y: number, z: number, weite: number) => nah(ort, x, y, z, weite) || nah(bald, x, y, z, weite);
    teile.haustuer.ziel = kommt(5.22, 1.4, 6.6, 3.7) ? 1 : 0;
    teile.tor.ziel = aktiv === "wallbox" || kommt(2.2, 1.3, 7.2, 3.4) ? 1 : 0;
    teile.terrassentuer.ziel = kommt(6.05, 7.4, 5.1, 3.1) ? 1 : 0;
    teile.jalousien.ziel = will.jalousien ?? 0;
    if (teile.schritt(ruhig ? 9 : dt)) {
      bild.shadowMap.needsUpdate = true;
      lebt = true;
    }

    // Licht: an, wo die Kamera steht und wo die gewählte Leistung sitzt
    const hier = raumDer(ort);
    const dort = aktiv ? (ORTE[aktiv].raum ?? null) : null;
    for (const id of raumIds) {
      let ziel = id === hier || id === dort ? 1 : 0;
      if (id === dort && will.raumlicht !== undefined) ziel = will.raumlicht;
      // Steht das Tor offen, ist auch die Garage hell
      if (id === "garage" && teile.tor.stand > 0.25) ziel = Math.max(ziel, 0.85);
      const l = stoffe.raeume[id].licht;
      if (Math.abs(l.value - ziel) > 0.002) {
        l.value = ruhig ? ziel : l.value + (ziel - l.value) * Math.min(1, dt * 4.5);
        lebt = true;
      } else l.value = ziel;
    }

    // Blitzschlag: Die ganze Szene leuchtet kurz auf. Heller wird es sofort, dunkler nie schlagartig:
    // Auch wer mitten im Blitz eine andere Leistung wählt, sieht das Licht ausklingen und nicht abreißen.
    const blitz = ruhig ? 0 : (will.blitz ?? 0);
    blitzlicht = blitz >= blitzlicht ? blitz : Math.max(blitz, blitzlicht - dt * 6);
    const hell = HIMMEL + blitzlicht * 2.1;
    if (himmel.intensity !== hell) {
      himmel.intensity = hell;
      lebt = true;
    }

    // Das feine Netz aller Leitungen verschwindet, sobald die Kamera nah am Haus oder im Haus ist:
    // Es liegt über allem und zöge sonst als Striche und Punkte quer durch jeden Raum.
    const amHaus = 1 - MathUtils.smoothstep(abstandZumHaus(ort), 0.5, 4);
    if (leitung.schritt(dt, zeit, Math.max(kamera.innen, amHaus))) lebt = true;
    return lebt;
  }

  const lagen: Punktlage[] = leistungsReihenfolge.map((id) => ({ id, x: 0, y: 0, sichtbar: false }));
  const meldePunkte = () => {
    const b = flaeche.clientWidth;
    const h = flaeche.clientHeight;
    // Steht die Kamera in einem Raum, zeigen sich nur die Punkte dieses Raums: Die übrigen lägen hinter Wänden
    const hier = raumDer(kamera.kamera.position);
    for (const l of lagen) {
      const a = ORTE[l.id].anker;
      blickpunkt.set(a[0], a[1], a[2]).project(kamera.kamera);
      l.x = (blickpunkt.x * 0.5 + 0.5) * b;
      l.y = (-blickpunkt.y * 0.5 + 0.5) * h;
      // Vor der Kamera liegt ein Punkt, solange seine Tiefe unter 1 bleibt. Die nahe Grenze zählt hier nicht.
      const imBild = blickpunkt.z < 1 && l.x > -30 && l.x < b + 30 && l.y > -30 && l.y < h + 30;
      l.sichtbar = imBild && (!hier || ORTE[l.id].raum === hier);
    }
    wunsch.beiPunkten(lagen);
  };

  /* ------------------------------------------------------------ Takt */

  /** Geglättete Zeit zwischen zwei Bildern und wie lange sie schon zu lang oder kurz ist */
  let bildzeit = 16;
  let zuLang = 0;
  let kurzGenug = 0;
  let liefVorher = false;
  let ruhebild = 0;
  /**
   * Wie lange Rechnen und Zeichnen eines Bilds wirklich dauern (geglättet, in ms). Gemessen wird nur, während die
   * Regelung erwägt, die Auflösung zu senken: Ein zurückgelesener Bildpunkt wartet, bis die Grafikkarte fertig ist.
   */
  let kosten = 0;
  let gemessen = 0;
  let misst = false;
  /** So viele Bilder lang ruht die Regelung, nachdem sie festgestellt hat, dass weniger Auflösung nichts brächte */
  let schonfrist = 0;
  const gl = bild.getContext();
  const einPunkt = new Uint8Array(4);
  /**
   * Regelt die Auflösung nach, wenn das Bild in der Bewegung ruckelt. Gesenkt wird nur, wenn wirklich die Grafikkarte
   * bremst. Safari zeigt im Stromsparmodus von sich aus nur 30 Bilder je Sekunde (am iPhone wie am Mac): Dann ist
   * jedes Bild längst fertig, bevor der Browser das nächste will, und weniger Auflösung machte es nur unscharf.
   * Bremst dagegen die Grafikkarte, braucht ein Bild immer mehr als die halbe Zeit bis zum nächsten: Wäre es
   * schneller fertig, hätte der Bildschirm es schon einen Takt früher gezeigt.
   */
  const regle = (abstand: number, faehrt: boolean) => {
    bildzeit += (abstand - bildzeit) * 0.2;
    if (schonfrist > 0) {
      schonfrist--;
      return;
    }
    const art = faehrt ? "fahrt" : "ruhe";
    // In der Fahrt zählt flüssige Bewegung (unter 48 Bildern je Sekunde wird es zäh), bei stehender Kamera die Schärfe
    const zuZaeh = faehrt ? 21 : 36;
    const unten = faehrt ? 0.55 : 0.8;
    if (bildzeit > zuZaeh) {
      kurzGenug = 0;
      if (stufe[art] <= unten) return;
      misst = true;
      if (++zuLang >= 8 && gemessen >= 6) {
        // Mit etwas Abstand zur Hälfte: Zur gemessenen Zeit kommt noch, was der Browser selbst für das Bild braucht
        if (kosten > bildzeit * 0.4) {
          stufe[art] = Math.max(unten, stufe[art] * 0.86);
          bildzeit = 16;
        } else schonfrist = 300;
        zuLang = 0;
        gemessen = 0;
      }
    } else {
      zuLang = 0;
      gemessen = 0;
      if (bildzeit < 13.5 && ++kurzGenug >= 120 && stufe[art] < 1) {
        stufe[art] = Math.min(1, stufe[art] * 1.1);
        kurzGenug = 0;
      }
    }
  };

  function zeichne(jetzt: number) {
    dran = 0;
    window.clearTimeout(ruhebild);
    const beginn = performance.now();
    const abstand = jetzt - letzte;
    const dt = Math.min(0.05, Math.max(0.001, abstand / 1000));
    letzte = jetzt;
    zeit += dt;
    const bewegt = kamera.schritt(dt);
    const lebt = lebe(dt);
    if (bewegt || lebt || schmutzig) {
      schmutzig = false;
      // Die Auflösung nur regeln, wenn Bild auf Bild folgt: Nach einer Pause sagt der Abstand nichts
      misst = false;
      if (liefVorher && !ruhig) regle(abstand, bewegt);
      setzeDichte(bewegt ? stufe.fahrt : stufe.ruhe);
      bild.render(szene, kamera.kamera);
      if (misst) {
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, einPunkt);
        const dauer = performance.now() - beginn;
        kosten = gemessen ? kosten + (dauer - kosten) * 0.3 : dauer;
        gemessen++;
      }
      meldePunkte();
      const jetztNah = kamera.abstand < kamera.uebersicht.radius * 0.62;
      if (jetztNah !== istNah) {
        istNah = jetztNah;
        wunsch.beiNaehe?.(istNah);
      }
    }
    liefVorher = bewegt || lebt;
    if (liefVorher) fordere();
    else if (dichte < volleDichte() - 0.01) {
      // Alles steht: ein letztes Bild in voller Auflösung
      ruhebild = window.setTimeout(() => {
        if (!zuSehen || dran) return;
        setzeDichte(1);
        bild.render(szene, kamera.kamera);
      }, 140);
    }
  }
  function fordere() {
    if (!dran && zuSehen) dran = requestAnimationFrame(zeichne);
  }
  function zeichneSofort() {
    cancelAnimationFrame(dran);
    dran = 0;
    zeichne(performance.now());
  }

  const pruefeSicht = () => {
    const vorher = zuSehen;
    zuSehen = fertig && imBild && !document.hidden;
    if (zuSehen && !vorher) {
      letzte = performance.now();
      liefVorher = false;
      melde();
    }
  };
  const sicht = new IntersectionObserver(([e]) => {
    imBild = e.isIntersecting;
    pruefeSicht();
  });
  sicht.observe(buehne);
  const tab = pruefeSicht;
  document.addEventListener("visibilitychange", tab);

  // Nimmt der Browser der Seite die Grafik weg (Handy im Hintergrund, knapper Speicher), steht solange das Standbild da
  const verloren = (e: Event) => {
    e.preventDefault();
    fertig = false;
    pruefeSicht();
    wunsch.beiAusfall?.(true);
  };
  const zurueck = () => {
    fertig = true;
    bild.shadowMap.needsUpdate = true;
    pruefeSicht();
    melde();
    wunsch.beiAusfall?.(false);
  };
  flaeche.addEventListener("webglcontextlost", verloren);
  flaeche.addEventListener("webglcontextrestored", zurueck);

  /* ------------------------------------------------------------ Flüge */

  const haltAus = (b: Blick): Halt => {
    const s = Math.sin(b.phi);
    return { ort: new Vector3(b.ziel.x + b.radius * s * Math.sin(b.theta), b.ziel.y + b.radius * Math.cos(b.phi), b.ziel.z + b.radius * s * Math.cos(b.theta)), blick: b.ziel.clone() };
  };
  /** Hält das Bild von eben fest und blendet es weich aus: für den Wechsel zwischen den Geschossen */
  let blendeWeg = 0;
  const blendeUeber = (sprung: () => void) => {
    const b = flaeche.clientWidth;
    const h = flaeche.clientHeight;
    const g = b && h ? blende.getContext("2d") : null;
    if (!g) {
      sprung();
      return;
    }
    const k = Math.min(2, dichte || 1);
    blende.width = Math.round(b * k);
    blende.height = Math.round(h * k);
    // Erst zeichnen, dann abnehmen: Der Browser leert die Fläche nach jedem gezeigten Bild
    bild.render(szene, kamera.kamera);
    g.drawImage(flaeche, 0, 0, blende.width, blende.height);
    blende.style.transition = "none";
    blende.style.opacity = "1";
    buehne.dataset.schnitt = "";
    sprung();
    zeichneSofort();
    cancelAnimationFrame(blendeWeg);
    blendeWeg = requestAnimationFrame(() => {
      blendeWeg = requestAnimationFrame(() => {
        blende.style.transition = "opacity 480ms cubic-bezier(0.4, 0, 0.2, 1)";
        blende.style.opacity = "0";
        delete buehne.dataset.schnitt;
      });
    });
  };
  /**
   * Standort für eine Leistung. Die Standorte in orte.ts sind für die breite Bühne am Rechner gewählt.
   * Auf der schmalen Bühne am Handy nehmen Tafel und Auswahl die untere Hälfte ein: Ansichten von außen rücken
   * dort weiter weg, damit Dach, Fangstange oder Solarfeld ganz ins Bild passen. Im Haus bleibt der Standort.
   */
  const zielFuer = (id: LeistungId): Ziel => {
    const o = ORTE[id];
    if (breite >= 700) return o;
    const auge = o.schmal?.auge ?? o.auge;
    const blick = o.schmal?.blick ?? o.blick;
    const weite = Math.hypot(auge[0] - blick[0], auge[1] - blick[1], auge[2] - blick[2]);
    const k = weite < 8 ? 1 : weite > 20 ? 1.5 : 1.3;
    return { auge: [blick[0] + (auge[0] - blick[0]) * k, blick[1] + (auge[1] - blick[1]) * k, blick[2] + (auge[2] - blick[2]) * k], blick };
  };
  const fliegeZu = (ziel: Ziel, da?: () => void) => {
    const plan = planeFlug(kamera.halt(), ziel, frei);
    const schnitt = plan.schnitt;
    if (schnitt && !ruhig && zuSehen) {
      blendeUeber(() => {
        kamera.springeZu(schnitt);
        kamera.fahre(plan, da);
      });
    } else kamera.fahre(plan, da);
  };

  passeAn();
  // Die Programme für die Grafikkarte übersetzen, ohne den Browser dabei anzuhalten. Erst dann das erste Bild.
  await bild.compileAsync(szene, kamera.kamera);
  fertig = true;
  bild.shadowMap.needsUpdate = true;
  kamera.dreheVonSelbst(true);
  pruefeSicht();

  return {
    waehle: (id) => {
      if (id === aktiv) return;
      aktiv = id;
      angekommen = -1;
      const nr = ++flugNr;
      leitung.zeige(id);
      if (id) {
        kamera.dreheVonSelbst(false);
        fliegeZu(zielFuer(id), () => {
          // Nur die Ankunft dieses Flugs zählt, nicht das Ende eines überholten
          if (nr !== flugNr) return;
          angekommen = zeit;
          melde();
        });
      }
      melde();
    },
    zurUebersicht: () => {
      const h = haltAus(kamera.uebersicht);
      fliegeZu({ auge: [h.ort.x, h.ort.y, h.ort.z], blick: [h.blick.x, h.blick.y, h.blick.z] });
    },
    zoome: (faktor) => {
      kamera.zoome(faktor);
      kamera.beiEingabe();
    },
    passeAn,
    stelle: (b) => {
      kamera.dreheVonSelbst(false);
      kamera.springe({ ziel: new Vector3(b.ziel[0], b.ziel[1], b.ziel[2]), radius: b.radius, phi: b.phi, theta: b.theta });
    },
    zahlen: () => ({ aufrufe: bild.info.render.calls, dreiecke: bild.info.render.triangles, dichte, bildzeit, kosten, fahrt: stufe.fahrt, ruhe: stufe.ruhe }),
    lage: () => ({ ort: kamera.kamera.position.toArray(), blick: kamera.zielpunkt.toArray(), winkel: kamera.kamera.fov, faehrt: kamera.faehrt }),
    imBild: (x, y, z) => {
      blickpunkt.set(x, y, z).project(kamera.kamera);
      return [(blickpunkt.x * 0.5 + 0.5) * flaeche.clientWidth, (-blickpunkt.y * 0.5 + 0.5) * flaeche.clientHeight];
    },
    foto: (fotoBreite, fotoHoehe) => {
      kamera.dreheVonSelbst(false);
      bild.setPixelRatio(1);
      bild.setSize(fotoBreite, fotoHoehe, false);
      kamera.passeEin(fotoBreite, fotoHoehe, { links: 0, rechts: 0, oben: 0, unten: 0 });
      // etwas weiter weg als in der Bühne, damit das ganze Grundstück aufs Bild passt
      const ganz = kamera.uebersicht;
      kamera.springe({ ...ganz, radius: ganz.radius * 1.3 });
      dinge.groesse(fotoBreite, fotoHoehe);
      leitung.groesse(fotoBreite, fotoHoehe);
      bild.render(szene, kamera.kamera);
      const daten = flaeche.toDataURL("image/png");
      // Zurück zur Größe der Bühne
      breite = 0;
      dichte = 0;
      passeAn();
      return daten;
    },
    entferne: () => {
      cancelAnimationFrame(dran);
      cancelAnimationFrame(zeigerPruefen);
      cancelAnimationFrame(blendeWeg);
      window.clearTimeout(ruhebild);
      groesse.disconnect();
      sicht.disconnect();
      document.removeEventListener("visibilitychange", tab);
      buehne.removeEventListener("wheel", rad);
      flaeche.removeEventListener("pointerdown", druck);
      flaeche.removeEventListener("pointerup", los);
      flaeche.removeEventListener("pointermove", schwebt);
      flaeche.removeEventListener("webglcontextlost", verloren);
      flaeche.removeEventListener("webglcontextrestored", zurueck);
      kamera.entferne();
      for (const n of fest) n.geometry.dispose();
      kugel.dispose();
      teile.entferne();
      dinge.entferne();
      leitung.entferne();
      stoffe.entferne();
      bild.dispose();
      delete buehne.dataset.schnitt;
      blende.remove();
      flaeche.remove();
    },
  };
}
