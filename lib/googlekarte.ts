/**
 * Karte von Google Maps: Schlüssel, Laden der Bibliothek, Umkreis, Kartenstil.
 *
 * Die Karte von Google ersetzt die eigene Karte nur, wenn ein Schlüssel hinterlegt ist
 * (Umgebungsvariable NEXT_PUBLIC_GOOGLE_MAPS_KEY, in Vercel und lokal in .env.local). Ohne Schlüssel
 * bleibt die eigene Karte aus OpenStreetMap-Daten (bausteine/Gebietskarte.tsx).
 *
 * Der Schlüssel einer Karte steht immer im ausgelieferten Skript, das lässt sich bei Google Maps nicht vermeiden.
 * Geschützt wird er in der Google Cloud Console: nur für die eigenen Adressen der Website und nur für die drei
 * benötigten Dienste (README, "Karte von Google Maps"). Im Code steht er trotzdem nie.
 */
export const googleKartenSchluessel: string = (process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? "").trim();

/** So lange darf das Skript von Google brauchen. Danach gilt das Laden als gescheitert. */
const HOECHSTENS_MS = 15_000;

let geladen: Promise<void> | null = null;

/**
 * Lädt die Maps-Bibliothek von Google, höchstens einmal je Seitenaufruf.
 * Erst aufrufen, wenn der Besucher zugestimmt hat: Mit dem Laden gehen Daten an Google.
 * Danach steht google.maps.importLibrary() bereit.
 */
export function ladeGoogleMaps(): Promise<void> {
  if (geladen) return geladen;
  geladen = new Promise<void>((fertig, fehler) => {
    const fenster = window as unknown as Record<string, unknown>;
    const schon = fenster.google as { maps?: { importLibrary?: unknown } } | undefined;
    if (schon?.maps?.importLibrary) {
      fertig();
      return;
    }
    const rueckruf = "__matGoogleKarte";
    const skript = document.createElement("script");
    const scheitert = (grund: string) => {
      window.clearTimeout(frist);
      geladen = null;
      delete fenster[rueckruf];
      skript.remove();
      fehler(new Error(grund));
    };
    const frist = window.setTimeout(() => scheitert("Google Maps antwortet nicht."), HOECHSTENS_MS);
    fenster[rueckruf] = () => {
      window.clearTimeout(frist);
      delete fenster[rueckruf];
      fertig();
    };
    const angaben = new URLSearchParams({
      key: googleKartenSchluessel,
      v: "weekly",
      loading: "async",
      language: "de",
      region: "DE",
      callback: rueckruf,
    });
    skript.src = `https://maps.googleapis.com/maps/api/js?${angaben}`;
    skript.async = true;
    skript.onerror = () => scheitert("Die Bibliothek von Google Maps lässt sich nicht laden.");
    document.head.append(skript);
  });
  return geladen;
}

/** Entfernung zweier Punkte in Metern (Großkreis). */
function meter(a: { lon: number; lat: number }, b: { lon: number; lat: number }): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

/**
 * Halbmesser des Kreises auf der Karte: so groß, dass alle genannten Orte des Einzugsgebiets hineinpassen,
 * aufgerundet auf volle Kilometer. Der Kreis ist damit aus der Ortsliste abgeleitet und keine eigene Angabe.
 */
export function umkreisMeter(mitte: { lon: number; lat: number }, orte: { lon: number; lat: number }[]): number {
  const weitester = Math.max(...orte.map((o) => meter(mitte, o)));
  return Math.ceil((weitester + 500) / 1000) * 1000;
}

/** Eine Regel des Kartenstils, in der Schreibweise von Google (google.maps.MapTypeStyle). */
type Stilregel = { featureType?: string; elementType?: string; stylers: Record<string, string>[] };

/** Ruhige Karte: keine Schilder von Geschäften, Lokalen und Haltestellen. Parks bleiben als grüne Flächen. */
const RUHIG: Stilregel[] = [
  { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "transit", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
];

/** Dunkle Karte für "Licht aus", in den dunklen Farben der Seite (stil/werte.css). */
const DUNKEL: Stilregel[] = [
  { elementType: "geometry", stylers: [{ color: "#1b1f25" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#9aa3ad" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#15181d" }] },
  { featureType: "administrative", elementType: "geometry.stroke", stylers: [{ color: "#3a414b" }] },
  { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#d5dae0" }] },
  { featureType: "landscape.natural", elementType: "geometry", stylers: [{ color: "#1a211f" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#1c2622" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#2e333b" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#1b1f25" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#454c57" }] },
  { featureType: "road.highway", elementType: "labels.text.fill", stylers: [{ color: "#c3c9d0" }] },
  { featureType: "transit.line", elementType: "geometry", stylers: [{ color: "#262b32" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#10141a" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#5f6b78" }] },
];

/**
 * Stil der Karte. Er lässt sich bei einer fertigen Karte wechseln (map.setOptions({ styles })):
 * So folgt die Karte dem Schalter "Licht aus", ohne neu geladen zu werden.
 */
export function kartenstil(dunkel: boolean): Stilregel[] {
  return dunkel ? [...DUNKEL, ...RUHIG] : RUHIG;
}
