import { inject } from "@vercel/analytics";
import { firma } from "@/daten/firma";

/**
 * Reichweitenmessung mit Google Analytics und Vercel Analytics, nur nach Zustimmung im Cookie-Banner
 * (bausteine/CookieBanner.tsx). Vorher lädt die Seite nichts von beiden Diensten.
 *
 * Diese Datei und der Banner liegen gleich auf der Hauptseite und in karriere-seite/. Änderungen in beiden nachziehen.
 */
export type Wahl = "ja" | "nein";

const kennung: string = firma.googleAnalytics;
/** Google Analytics steht nur im Banner und in der Datenschutzerklärung, wenn eine Mess-ID eingetragen ist. */
export const mitGoogle = kennung !== "";

const SCHLUESSEL = "mat-cookies";
/** Nach zwölf Monaten fragt der Banner neu. */
const GILT = 365 * 24 * 60 * 60 * 1000;
const EREIGNIS = "mat-cookies";

/** Gemerkte Wahl. "offen": noch keine, abgelaufen oder über "Cookie-Einstellungen" neu gefragt. */
let gemerkt: Wahl | "offen" | null = null;
let neuFragen = false;

export function liesWahl(): Wahl | "offen" {
  if (neuFragen) return "offen";
  if (gemerkt) return gemerkt;
  gemerkt = "offen";
  try {
    const roh = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? "null") as { wahl?: unknown; am?: unknown } | null;
    if ((roh?.wahl === "ja" || roh?.wahl === "nein") && typeof roh.am === "number" && Date.now() - roh.am < GILT) {
      gemerkt = roh.wahl;
    }
  } catch {
    // Kein Zugriff auf den Speicher: Der Banner fragt, die Wahl gilt dann nur für diesen Besuch.
  }
  return gemerkt;
}

export function beobachteWahl(melde: () => void): () => void {
  window.addEventListener(EREIGNIS, melde);
  return () => window.removeEventListener(EREIGNIS, melde);
}

export function setzeWahl(wahl: Wahl) {
  gemerkt = wahl;
  neuFragen = false;
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify({ wahl, am: Date.now() }));
  } catch {
    // siehe liesWahl
  }
  window.dispatchEvent(new Event(EREIGNIS));
  if (wahl === "nein" && laeuft) {
    // Widerruf: Cookies von Google löschen und neu laden, damit die schon geladenen Skripte weg sind.
    loescheGoogleCookies();
    window.location.reload();
  }
}

/** Zeigt den Banner wieder. Bis zu einer neuen Wahl gilt die alte weiter. */
export function oeffneCookieEinstellungen() {
  neuFragen = true;
  window.dispatchEvent(new Event(EREIGNIS));
}

let laeuft = false;

export function starteMessung() {
  if (laeuft) return;
  laeuft = true;
  inject();

  if (!mitGoogle) return;
  const w = window as unknown as { dataLayer: unknown[]; gtag: (...a: unknown[]) => void };
  w.dataLayer = w.dataLayer ?? [];
  // Google verlangt hier das arguments-Objekt, eine gewöhnliche Liste wird übergangen.
  w.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer.push(arguments);
  };
  // Nur Statistik, keine Werbung.
  w.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  w.gtag("js", new Date());
  w.gtag("config", kennung, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const skript = document.createElement("script");
  skript.async = true;
  skript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(kennung)}`;
  document.head.appendChild(skript);
}

function loescheGoogleCookies() {
  const teile = location.hostname.split(".");
  const domains = ["", ...teile.map((_, i) => `; domain=.${teile.slice(i).join(".")}`)];
  for (const c of document.cookie.split(";")) {
    const name = c.split("=")[0].trim();
    if (!/^_ga(_|$)/.test(name)) continue;
    for (const d of domains) document.cookie = `${name}=; path=/; max-age=0${d}`;
  }
}
