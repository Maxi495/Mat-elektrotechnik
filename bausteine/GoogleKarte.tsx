"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { kartenstil, ladeGoogleMaps } from "@/lib/googlekarte";
import { Gebietskarte, type KartenOrt } from "./Gebietskarte";
import { Zeichen } from "./Zeichen";

/**
 * Karte des Einzugsgebiets mit Google Maps (gewünscht am 03.12.2026): echte Karte, Adresssuche, Fahrzeit ab Betrieb
 * mit dem Verkehr von jetzt und eine Einschätzung, ob die Adresse im normalen Arbeitsbereich liegt.
 *
 * - Zuerst steht nur das Standbild der eigenen Karte da. Google Maps lädt erst, wenn der Besucher auf
 *   "Karte laden" klickt: Vorher geht nichts an Google. Die Zustimmung gilt, bis der Tab zu ist,
 *   und lässt sich mit "Google Maps wieder ausschalten" zurücknehmen.
 * - Die Adresssuche ist der Baustein "Basic Place Autocomplete" aus Googles Places UI Kit. Für Kunden im
 *   Europäischen Wirtschaftsraum ist das der Weg, den Google für Vorschläge neben einer Karte erlaubt.
 *   Der Baustein liefert nur die Kennung des gewählten Orts und leert sein Feld nach der Auswahl.
 *   Die Adresse selbst zeigen wir deshalb nicht noch einmal an.
 * - Strecke und Fahrzeit kommen von der Routes-Schnittstelle (Route.computeRoutes) mit Verkehr. Staus sieht man
 *   an der Farbe der Strecke und an der Verkehrsebene der Karte. Wegbeschreibungen fragen wir nicht ab:
 *   Die dürfte man in Europa nicht neben einer Karte zeigen.
 * - Die Karte führt nicht zu Google Maps weg: Schilder von Geschäften und Haltestellen sind ausgeblendet und nicht
 *   anklickbar. Stehen bleiben müssen nur das Google-Logo und die Nutzungsbedingungen am unteren Rand.
 * - Lädt Google Maps nicht (Schlüssel abgelehnt, Netz, Werbeblocker), übernimmt die eigene Karte.
 *
 * Ohne Schlüssel wird dieser Baustein nicht eingebaut (bausteine/Abschnitte.tsx, lib/googlekarte.ts).
 */

/* ---------------------------------------------------------------- Zustimmung */

const ZUSTIMMUNG = "mat-google-karte";
const lauscher = new Set<() => void>();
let zugestimmtImSpeicher = false;

const beobachteZustimmung = (melde: () => void) => {
  lauscher.add(melde);
  return () => {
    lauscher.delete(melde);
  };
};

function liesZustimmung(): boolean {
  if (zugestimmtImSpeicher) return true;
  try {
    return sessionStorage.getItem(ZUSTIMMUNG) === "ja";
  } catch {
    return false;
  }
}

function setzeZustimmung(ja: boolean) {
  zugestimmtImSpeicher = ja;
  try {
    if (ja) sessionStorage.setItem(ZUSTIMMUNG, "ja");
    else sessionStorage.removeItem(ZUSTIMMUNG);
  } catch {
    // Speicher gesperrt: Dann gilt die Zustimmung nur für diese Seite.
  }
  lauscher.forEach((melde) => melde());
}

/* ---------------------------------------------------------------- Hilfen für die Karte */

type Lage = google.maps.LatLngLiteral;

interface Punkt {
  setMap(karte: google.maps.Map | null): void;
}

/** Ein eigenes Zeichen auf der Karte: derselbe Knoten wie auf der eigenen Karte, fest an einer Stelle. */
function bauePunkt(karte: google.maps.Map, lage: Lage, element: HTMLElement): Punkt {
  class Zeichenpunkt extends google.maps.OverlayView {
    onAdd() {
      this.getPanes()?.floatPane.appendChild(element);
    }
    draw() {
      const stelle = this.getProjection()?.fromLatLngToDivPixel(new google.maps.LatLng(lage));
      if (!stelle) return;
      element.style.left = `${stelle.x}px`;
      element.style.top = `${stelle.y}px`;
    }
    onRemove() {
      element.remove();
    }
  }
  const punkt = new Zeichenpunkt();
  punkt.setMap(karte);
  return punkt;
}

function baue(klasse: string, ...teile: [klasse: string, text: string][]): HTMLElement {
  const element = document.createElement("div");
  element.className = klasse;
  for (const [k, text] of teile) {
    const teil = document.createElement("span");
    teil.className = k;
    teil.textContent = text;
    element.append(teil);
  }
  return element;
}

const istDunkel = () => document.documentElement.dataset.licht === "aus";

type Ziel = { art: "ort"; name: string; lage: Lage } | { art: "adresse"; ort: google.maps.places.Place };

interface Ergebnis {
  /** Name des Orts aus der Liste. null bei einer eingegebenen Adresse. */
  name: string | null;
  minuten: number;
  /** Fahrzeit ohne Verkehr, wenn Google sie mitliefert. */
  ohneVerkehr: number | null;
  km: number;
}

interface Werk {
  karte: google.maps.Map;
  Route: typeof google.maps.routes.Route;
  LatLngBounds: typeof google.maps.LatLngBounds;
  verkehr: google.maps.TrafficLayer;
  kreis: google.maps.Circle;
  firmaElement: HTMLElement;
  linien: google.maps.Polyline[];
  ziel: Punkt | null;
  zielElement: HTMLElement;
  /** Strecken zu den Orten der Liste, ein paar Minuten gültig: Hin- und Herklicken fragt Google nicht jedes Mal neu. */
  merker: Map<string, { route: google.maps.routes.Route; bis: number }>;
}

/** So lange gilt eine gemerkte Strecke zu einem Ort der Liste. */
const MERKEN_MS = 5 * 60_000;

const kmText = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function raeumeStrecke(w: Werk) {
  w.linien.forEach((l) => l.setMap(null));
  w.linien = [];
  w.ziel?.setMap(null);
  w.ziel = null;
  w.zielElement.classList.remove("ist-da");
  w.firmaElement.classList.remove("landkarte__firma--links");
}

export function GoogleKarte({
  orte,
  firma,
  telefon,
  standbild,
  radiusMeter,
  hoechstensMinuten,
  children,
}: {
  orte: KartenOrt[];
  firma: { name: string; strasse: string; lon: number; lat: number };
  telefon: { anzeige: string; href: string };
  /** Standbild der eigenen Karte: steht da, bis Google Maps geladen ist, und ohne Skript. */
  standbild: { bild: StaticImageData; alt: string };
  /** Halbmesser des Kreises um den Betrieb, der die genannten Orte umfasst. */
  radiusMeter: number;
  /** Bis zu dieser Fahrzeit gilt eine Adresse als normaler Arbeitsbereich. Die Zahl selbst wird nicht angezeigt. */
  hoechstensMinuten: number;
  /** Hinweise unter den Ortslisten */
  children?: React.ReactNode;
}) {
  const titelId = useId();
  const zugestimmt = useSyncExternalStore(beobachteZustimmung, liesZustimmung, () => false);
  // Auf dem Server und beim ersten Aufbau im Browser false: Die Frage nach Google Maps erscheint erst mit Skript.
  const montiert = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  /** "ruht": Google Maps ist noch nicht da. "bereit": Karte, Suche und Fahrzeit gehen. "fehler": Laden ging schief. */
  const [zustand, setZustand] = useState<"ruht" | "bereit" | "fehler">("ruht");
  /** Der Abschnitt ist in der Nähe des Bildschirms. Vorher lädt auch mit Zustimmung nichts. */
  const [nah, setNah] = useState(false);
  const [versuch, setVersuch] = useState(0);
  const [ergebnis, setErgebnis] = useState<Ergebnis | "rechnet" | "kein-weg" | "stoerung" | null>(null);
  const [verkehr, setVerkehr] = useState(true);
  const [sucheGestoert, setSucheGestoert] = useState(false);

  const rahmen = useRef<HTMLElement>(null);
  const flaeche = useRef<HTMLDivElement>(null);
  const feldhalter = useRef<HTMLDivElement>(null);
  const werk = useRef<Werk | null>(null);
  /** Zählt die Anfragen: Kommt eine ältere Antwort nach einer neueren an, zählt sie nicht mehr. */
  const lauf = useRef(0);
  const verkehrAn = useRef(true);
  const beiAdresse = useRef<(ort: google.maps.places.Place) => void>(() => {});

  const laedt = zugestimmt && nah && zustand === "ruht";

  /** Ziel setzen: Strecke mit Verkehr von Google holen, zeichnen, Ergebnis zeigen. */
  const berechne = useCallback(
    async (ziel: Ziel) => {
      const w = werk.current;
      if (!w) return;
      const nr = ++lauf.current;

      const gemerkt = ziel.art === "ort" ? w.merker.get(ziel.name) : undefined;
      let route = gemerkt && gemerkt.bis > Date.now() ? gemerkt.route : undefined;
      if (!route) {
        setErgebnis("rechnet");
        try {
          const antwort = await w.Route.computeRoutes({
            origin: { lat: firma.lat, lng: firma.lon },
            destination: ziel.art === "ort" ? ziel.lage : ziel.ort,
            travelMode: "DRIVING",
            // Mit dem Verkehr von jetzt. Abfahrt ist der Zeitpunkt der Anfrage.
            routingPreference: "TRAFFIC_AWARE",
            // Die Strecke kommt in Stücken je nach Tempo zurück: So lassen sich Staus auf ihr einfärben.
            extraComputations: ["TRAFFIC_ON_POLYLINE"],
            fields: ["path", "speedPaths", "durationMillis", "staticDurationMillis", "distanceMeters"],
            language: "de",
            region: "de",
          });
          route = antwort.routes?.[0];
        } catch (fehler) {
          console.warn("Google Maps: Die Strecke lässt sich nicht berechnen.", fehler);
          if (nr === lauf.current && werk.current === w) {
            raeumeStrecke(w);
            setErgebnis("stoerung");
          }
          return;
        }
        if (nr !== lauf.current || werk.current !== w) return;
      }

      const weg = route?.path ?? [];
      if (!route || weg.length < 2 || route.durationMillis == null) {
        raeumeStrecke(w);
        setErgebnis("kein-weg");
        return;
      }
      if (ziel.art === "ort" && !gemerkt) w.merker.set(ziel.name, { route, bis: Date.now() + MERKEN_MS });

      raeumeStrecke(w);
      // Google färbt die Strecke nach dem Verkehr: frei, stockend, Stau.
      w.linien = route.createPolylines({
        colorScheme: istDunkel() ? "DARK" : "LIGHT",
        polylineOptions: (vorgabe) => ({ ...vorgabe, clickable: false }),
      });
      w.linien.forEach((l) => l.setMap(w.karte));

      const minuten = Math.max(1, Math.round(route.durationMillis / 60000));
      const ende = weg[weg.length - 1];
      const zeit = w.zielElement.querySelector(".landkarte__ziel-zeit");
      if (zeit) zeit.textContent = `${minuten} Min.`;
      w.ziel = bauePunkt(w.karte, { lat: ende.lat, lng: ende.lng }, w.zielElement);
      requestAnimationFrame(() => w.zielElement.classList.add("ist-da"));

      // Ausschnitt: die ganze Strecke mit Rand. Das Namensschild des Betriebs steht auf der Seite,
      // auf der die Strecke nicht verläuft, und bekommt dort Platz (wie auf der eigenen Karte).
      const umriss = new w.LatLngBounds();
      for (const p of weg) umriss.extend({ lat: p.lat, lng: p.lng });
      const nachOsten = umriss.getCenter().lng() > firma.lon;
      w.firmaElement.classList.toggle("landkarte__firma--links", nachOsten);
      const breite = w.karte.getDiv().clientWidth;
      const rand = Math.min(72, breite * 0.16);
      const schild = Math.min(104, breite * 0.24);
      w.karte.fitBounds(umriss, {
        top: rand + 24,
        bottom: rand,
        left: rand + (nachOsten ? schild : 0),
        right: rand + (nachOsten ? 0 : schild),
      });

      setErgebnis({
        name: ziel.art === "ort" ? ziel.name : null,
        minuten,
        ohneVerkehr: route.staticDurationMillis == null ? null : Math.max(1, Math.round(route.staticDurationMillis / 60000)),
        km: (route.distanceMeters ?? 0) / 1000,
      });

      // Am Handy: Tastatur schließen und die Karte ins Bild holen, wenn sie kaum zu sehen ist.
      if (window.matchMedia("(pointer: coarse)").matches) (document.activeElement as HTMLElement | null)?.blur?.();
      const lage = rahmen.current?.getBoundingClientRect();
      if (lage && (lage.top < 0 || lage.bottom > window.innerHeight)) {
        rahmen.current?.scrollIntoView({
          block: "center",
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        });
      }
    },
    [firma.lat, firma.lon],
  );

  useEffect(() => {
    beiAdresse.current = (ort) => void berechne({ art: "adresse", ort });
  }, [berechne]);

  const leere = () => {
    lauf.current++;
    const w = werk.current;
    if (w) {
      raeumeStrecke(w);
      const umriss = w.kreis.getBounds();
      if (umriss) w.karte.fitBounds(umriss, 16);
    }
    setErgebnis(null);
  };

  // Laden erst, wenn der Abschnitt in die Nähe des Bildschirms kommt: Wer zugestimmt hat und die Karte
  // auf einer Seite gar nicht ansieht, schickt dort auch nichts an Google.
  useEffect(() => {
    const el = rahmen.current;
    if (!el || nah) return;
    const waechter = new IntersectionObserver(
      (eintraege) => {
        if (!eintraege.some((e) => e.isIntersecting)) return;
        waechter.disconnect();
        setNah(true);
      },
      { rootMargin: "600px 0px" },
    );
    waechter.observe(el);
    return () => waechter.disconnect();
  }, [nah]);

  // Nach der Zustimmung: Google Maps laden und die Karte aufbauen.
  useEffect(() => {
    if (!zugestimmt || !nah) return;
    const karteFlaeche = flaeche.current;
    const halter = feldhalter.current;
    if (!karteFlaeche || !halter) return;
    let aktiv = true;
    let abbau = () => {};
    const scheitere = (grund: string, fehler?: unknown) => {
      console.warn(`Google Maps: ${grund}`, fehler ?? "");
      if (!aktiv) return;
      abbau();
      setErgebnis(null);
      setZustand("fehler");
    };
    const fenster = window as unknown as { gm_authFailure?: () => void };
    // Google ruft diese Funktion auf, wenn der Schlüssel nicht gilt oder die Adresse der Seite nicht freigegeben ist.
    fenster.gm_authFailure = () => scheitere("Der Schlüssel wird nicht angenommen.");

    void (async () => {
      try {
        await ladeGoogleMaps();
        const [maps, places, routes, core] = await Promise.all([
          google.maps.importLibrary("maps"),
          google.maps.importLibrary("places"),
          google.maps.importLibrary("routes"),
          google.maps.importLibrary("core"),
        ]);
        if (!aktiv) return;

        // Google setzt eigene Angaben auf das Element der Karte. Deshalb bekommt sie ein eigenes inneres Element.
        const innen = document.createElement("div");
        innen.className = "landkarte__google";
        karteFlaeche.replaceChildren(innen);

        const mitte = { lat: firma.lat, lng: firma.lon };
        const karte = new maps.Map(innen, {
          center: mitte,
          zoom: 11,
          minZoom: 7,
          // Schlicht: keine Bedienelemente von Google. Vergrößern und Verkleinern haben eigene Knöpfe.
          disableDefaultUI: true,
          // Geschäfte und Haltestellen lassen sich nicht anklicken: Nichts führt zu Google Maps weg.
          clickableIcons: false,
          // Die Seite rollt weiter, wenn man über die Karte scrollt. Verschoben wird mit zwei Fingern oder Strg.
          gestureHandling: "cooperative",
          backgroundColor: istDunkel() ? "#1b1f25" : "#f3f3f1",
          styles: kartenstil(istDunkel()),
        });

        // Staus und stockender Verkehr auf den Straßen, laufend aktuell
        const verkehrsebene = new maps.TrafficLayer();
        if (verkehrAn.current) verkehrsebene.setMap(karte);

        // Kreis um die genannten Orte des Einzugsgebiets
        const kreis = new maps.Circle({
          map: karte,
          center: mitte,
          radius: radiusMeter,
          strokeColor: "#D70036",
          strokeOpacity: 0.9,
          strokeWeight: 2,
          fillColor: "#D70036",
          fillOpacity: 0.05,
          clickable: false,
        });
        const umriss = kreis.getBounds();
        if (umriss) karte.fitBounds(umriss, 16);

        const firmaElement = baue("landkarte__firma", ["landkarte__firma-knoten", ""], ["landkarte__firma-name", firma.name]);
        const firmenpunkt = bauePunkt(karte, mitte, firmaElement);

        // Adresssuche von Google: Vorschläge aus Deutschland, bevorzugt rund um den Betrieb
        const suchfeld = new places.BasicPlaceAutocompleteElement({
          includedRegionCodes: ["de"],
          locationBias: { center: mitte, radius: 40000 },
          requestedLanguage: "de",
          requestedRegion: "de",
          placeholder: "Straße und Ort eingeben",
          description: "Ihre Adresse. Tippen Sie los und wählen Sie einen Vorschlag.",
        });
        suchfeld.addEventListener("gmp-select", (ereignis) => {
          setSucheGestoert(false);
          beiAdresse.current(ereignis.place);
        });
        suchfeld.addEventListener("gmp-error", (ereignis) => {
          console.warn("Google Maps: Die Adresssuche meldet einen Fehler.", ereignis);
          setSucheGestoert(true);
        });
        halter.replaceChildren(suchfeld);

        // "Licht aus" schaltet auch die Karte um
        const licht = new MutationObserver(() => karte.setOptions({ styles: kartenstil(istDunkel()) }));
        licht.observe(document.documentElement, { attributes: true, attributeFilter: ["data-licht"] });

        const w: Werk = {
          karte,
          Route: routes.Route,
          LatLngBounds: core.LatLngBounds,
          verkehr: verkehrsebene,
          kreis,
          firmaElement,
          linien: [],
          ziel: null,
          zielElement: baue("landkarte__ziel", ["landkarte__ziel-zeit", ""], ["landkarte__ziel-knoten", ""]),
          merker: new Map(),
        };
        werk.current = w;
        abbau = () => {
          abbau = () => {};
          licht.disconnect();
          raeumeStrecke(w);
          firmenpunkt.setMap(null);
          kreis.setMap(null);
          verkehrsebene.setMap(null);
          google.maps.event.clearInstanceListeners(karte);
          if (werk.current === w) werk.current = null;
          karteFlaeche.replaceChildren();
          halter.replaceChildren();
        };
        setZustand("bereit");
      } catch (fehler) {
        scheitere("Die Karte lädt nicht.", fehler);
      }
    })();

    return () => {
      aktiv = false;
      delete fenster.gm_authFailure;
      abbau();
    };
  }, [zugestimmt, nah, versuch, firma.lat, firma.lon, firma.name, radiusMeter]);

  const lade = () => {
    setNah(true);
    setzeZustimmung(true);
  };

  const ausschalten = () => {
    lauf.current++;
    setZustand("ruht");
    setErgebnis(null);
    setSucheGestoert(false);
    setzeZustimmung(false);
  };

  const nochmal = () => {
    setZustand("ruht");
    setVersuch((v) => v + 1);
  };

  const schalteVerkehr = () => {
    const an = !verkehrAn.current;
    verkehrAn.current = an;
    setVerkehr(an);
    const w = werk.current;
    if (w) w.verkehr.setMap(an ? w.karte : null);
  };

  const zoome = (schritt: number) => {
    const karte = werk.current?.karte;
    if (karte) karte.setZoom((karte.getZoom() ?? 11) + schritt);
  };

  // Google Maps lädt nicht: Die eigene Karte übernimmt. Sie rechnet ohne Verkehr.
  if (zustand === "fehler") {
    return (
      <Gebietskarte
        orte={orte}
        firma={firma}
        standbild={standbild}
        hinweis={
          <>
            Google Maps lässt sich gerade nicht laden. Sie sehen unsere eigene Karte, sie rechnet ohne Verkehr.{" "}
            <button type="button" className="textknopf" onClick={nochmal}>
              Noch einmal versuchen
            </button>
          </>
        }
      >
        {children}
      </Gebietskarte>
    );
  }

  const bereit = zustand === "bereit";
  const gewaehlt = ergebnis && typeof ergebnis === "object" ? ergebnis.name : null;
  const gruppen: { titel: string; orte: KartenOrt[] }[] = [
    { titel: "Rund um Germering", orte: orte.filter((o) => o.bereich === "umkreis") },
    { titel: "Münchner Westen", orte: orte.filter((o) => o.bereich === "muenchen") },
  ];

  return (
    <div
      className="gebiet gebiet--google"
      data-zustand={laedt ? "laedt" : zustand}
      data-mit-karte={bereit ? "ja" : undefined}
      data-zugestimmt={zugestimmt ? "ja" : undefined}
    >
      <div className="gebiet__suche">
        <h3>Wie weit ist es zu Ihnen?</h3>
        {zugestimmt ? (
          <div className="kartensuche">
            <p className="kartensuche__beschriftung">Ihre Straße und Ihr Ort</p>
            {/* Hier hängt das Suchfeld von Google, sobald die Karte geladen ist. */}
            <div className="googlesuche" ref={feldhalter} />
            {sucheGestoert ? (
              <p className="klein" role="status">
                Die Adresssuche von Google antwortet gerade nicht. Wählen Sie unten einen Ort oder rufen Sie uns an:{" "}
                <a href={telefon.href}>{telefon.anzeige}</a>
              </p>
            ) : (
              <p className="klein">Tippen Sie los und wählen Sie Ihre Adresse aus den Vorschlägen.</p>
            )}
          </div>
        ) : (
          <p className="kartenergebnis__hinweis">
            Mit Google Maps sehen Sie den Weg von unserem Betrieb zu Ihrer Adresse und die Fahrzeit mit dem Verkehr von
            jetzt.
          </p>
        )}
      </div>

      <figure className="landkarte" ref={rahmen} aria-label="Karte des Einzugsgebiets">
        <Image
          className="landkarte__standbild"
          src={standbild.bild}
          alt={bereit ? "" : standbild.alt}
          aria-hidden={bereit || undefined}
          sizes="(min-width: 900px) 720px, 100vw"
        />
        <div className="landkarte__flaeche" ref={flaeche} />

        {montiert && !zugestimmt ? (
          <div className="kartenfrage" role="group" aria-labelledby={titelId}>
            <div className="kartenfrage__karte">
              <p className="kartenfrage__titel" id={titelId}>
                Karte von Google Maps
              </p>
              <p className="klein">
                Mit dem Laden gehen Daten an Google, zum Beispiel Ihre IP-Adresse und die Adresse, die Sie eingeben. Mehr
                dazu im <Link href="/datenschutz">Datenschutz</Link>.
              </p>
              <button type="button" className="knopf knopf--haupt knopf--klein" data-magnet="" onClick={lade}>
                <Zeichen name="stecker" className="knopf__stecker" />
                <span className="knopf__text">Karte laden</span>
              </button>
            </div>
          </div>
        ) : null}

        {bereit ? (
          <>
            <button type="button" className="kartenschalter" aria-pressed={verkehr} onClick={schalteVerkehr}>
              Verkehr
            </button>
            <div className="landkarte__knoepfe">
              <button type="button" className="kartenknopf" aria-label="Karte vergrößern" onClick={() => zoome(1)}>
                <Zeichen name="plus" />
              </button>
              <button type="button" className="kartenknopf" aria-label="Karte verkleinern" onClick={() => zoome(-1)}>
                <Zeichen name="minus" />
              </button>
            </div>
          </>
        ) : (
          // Das Standbild stammt aus Daten von OpenStreetMap: Solange es zu sehen ist, steht die Quelle dabei.
          <figcaption className="landkarte__quelle">
            <a href="https://www.openstreetmap.org/copyright" rel="noopener" target="_blank">
              © OpenStreetMap
            </a>
          </figcaption>
        )}
      </figure>

      {zugestimmt ? (
        <div className="kartenergebnis" aria-live="polite">
          {laedt ? (
            <div className="assistent__wartet">
              <span className="assistent__strom" aria-hidden="true">
                <i />
              </span>
              <span>Die Karte lädt</span>
            </div>
          ) : !bereit || ergebnis === null ? (
            <p className="kartenergebnis__hinweis">
              Geben Sie Ihre Adresse ein oder wählen Sie unten einen Ort. Der rote Kreis umfasst die Orte, in denen wir
              regelmäßig arbeiten. Adressen außerhalb können Sie genauso eingeben.
            </p>
          ) : ergebnis === "rechnet" ? (
            <div className="assistent__wartet">
              <span className="assistent__strom" aria-hidden="true">
                <i />
              </span>
              <span>Google berechnet die Strecke</span>
            </div>
          ) : ergebnis === "kein-weg" ? (
            <p className="kartenergebnis__hinweis">
              Zu diesem Ziel hat Google keine Strecke gefunden. Rufen Sie uns gern an:{" "}
              <a href={telefon.href}>{telefon.anzeige}</a>
            </p>
          ) : ergebnis === "stoerung" ? (
            <p className="kartenergebnis__hinweis">
              Die Fahrzeit lässt sich gerade nicht berechnen. Rufen Sie uns gern an, wir sagen Ihnen, ob wir zu Ihnen
              kommen: <a href={telefon.href}>{telefon.anzeige}</a>
            </p>
          ) : (
            <>
              <p className="kartenergebnis__weg">
                Von uns in der {firma.strasse}{" "}
                {ergebnis.name ? (
                  <>
                    nach <strong>{ergebnis.name}</strong>
                  </>
                ) : (
                  <strong>zu Ihnen</strong>
                )}
              </p>
              <p className="kartenergebnis__zeit">
                <span>etwa</span>
                <span className="kartenergebnis__zahl">{ergebnis.minuten}</span>
                <span>
                  {ergebnis.minuten === 1 ? "Minute" : "Minuten"} Fahrzeit
                  <span className="kartenergebnis__km">{kmText.format(ergebnis.km)} km</span>
                </span>
              </p>
              <p className="klein">
                Mit dem Verkehr von jetzt, laut Google Maps.
                {ergebnis.ohneVerkehr !== null && ergebnis.minuten - ergebnis.ohneVerkehr >= 2
                  ? ` Bei freier Fahrt wären es etwa ${ergebnis.ohneVerkehr} Minuten.`
                  : ""}{" "}
                Stockender Verkehr und Staus sind auf der Strecke farbig markiert.
              </p>
              {ergebnis.minuten <= hoechstensMinuten ? (
                <p className="karteneinschaetzung">
                  <Zeichen name="haken" />
                  <span>
                    Das liegt in unserem normalen Arbeitsbereich. <Link href="/anfrage">Anfrage stellen</Link>
                  </span>
                </p>
              ) : (
                <p className="karteneinschaetzung">
                  <Zeichen name="telefon" />
                  <span>
                    Das ist weiter, als wir normalerweise fahren. Rufen Sie uns bitte an, dann klären wir, ob wir zu Ihnen
                    kommen: <a href={telefon.href}>{telefon.anzeige}</a>
                  </span>
                </p>
              )}
              <p>
                <button type="button" className="textknopf" onClick={leere}>
                  Auswahl aufheben
                </button>
              </p>
            </>
          )}
          <p className="klein kartenergebnis__aus">
            <button type="button" className="textknopf" onClick={ausschalten}>
              Google Maps wieder ausschalten
            </button>
          </p>
        </div>
      ) : null}

      <div className="gebiet__listen">
        {gruppen.map((g) => (
          <div key={g.titel}>
            <h3>{g.titel}</h3>
            <ul className="ortsliste">
              {g.orte.map((o) =>
                bereit ? (
                  <li key={o.name}>
                    <button
                      type="button"
                      className="marke marke--filter"
                      aria-pressed={gewaehlt === o.name}
                      onClick={() => {
                        if (gewaehlt === o.name) leere();
                        else void berechne({ art: "ort", name: o.name, lage: { lat: o.lat, lng: o.lon } });
                      }}
                    >
                      {o.name}
                    </button>
                  </li>
                ) : (
                  // Ohne Google Maps sind die Orte schlichter Text
                  <li className="marke" key={o.name}>
                    {o.name}
                  </li>
                ),
              )}
            </ul>
          </div>
        ))}
        {children}
      </div>
    </div>
  );
}
