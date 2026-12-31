"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Fragment,
  useActionState,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type DragEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import { sendeAnfrage, sendeBewerbung, type FormularStand } from "@/app/aktionen";
import { anfrageBereiche, anfrageGruppen, rueckrufzeiten } from "@/daten/anfrage";
import { firma } from "@/daten/firma";
import { Zeichen, type ZeichenArt } from "./Zeichen";

/**
 * Anfrageformular (Informationsarchitektur.md, Abschnitt 10; Design.md, 9.12 und 8.8) und Bewerbungsformular.
 *
 * Die Anfrage steht auf /anfrage und /kontakt (bis 05.12.2026 auch am Ende vieler Seiten). Seit 03.12.2026 steht alles von Anfang an da:
 * oben das Vorhaben als Marken zum Antippen (mehrere möglich), darunter Name, Ort, E-Mail und Telefon,
 * die Kundengruppe, die Nachricht und das Foto. Zwei Zusatzfragen kommen nur, wenn sie passen: die Uhrzeit
 * für den Rückruf, sobald eine Telefonnummer dasteht, und die Firma bei Gewerbe und Hausverwaltung.
 * Das regelt allein das Stylesheet (formular.css), es geht also auch ohne Skript.
 * Unter den Feldern der Anfrage stehen seit 04.12.2026 keine grauen Hinweise mehr, nur Fehlermeldungen.
 * Kommt man von einer Leistungsseite, ist die Leistung schon gewählt.
 *
 * Ohne Skript schickt der Browser das Formular ab, die Server-Funktion prüft und leitet zur Danke-Seite.
 * Mit Skript prüfen wir schon vor dem Absenden, der Knopf wird zum Ladekreis, dann folgt die Danke-Seite.
 * Bricht dabei die Verbindung ab, bleiben alle Eingaben stehen, und das Formular sagt, was zu tun ist (seit 31.12.2026).
 *
 * Mit `schritte` (seit 04.12.2026 auf Kontakt und /anfrage, Wunsch des Auftraggebers) läuft die Anfrage in drei
 * Schritten: 1 Über Sie (Name, Ort, E-Mail oder Telefon, Kundengruppe), 2 Ihr Vorhaben (erst ein Bereich, dann
 * klappen dessen Leistungen auf, daten/anfrage.ts), 3 Details (Nachricht, Foto, Rückrufzeit, Einwilligung).
 * „Weiter“ prüft nur die Angaben des eigenen Schritts. Es bleibt ein einziges Formular mit denselben Feldern,
 * der Versand ändert sich nicht. Ohne Skript stehen alle drei Schritte untereinander und alle Leistungen offen.
 */

/** `zeichen`: Schaltzeichen der Leistung auf ihrer Marke. Nur die Anfrage braucht es. */
type Auswahl = { id: string; name: string; zeichen?: ZeichenArt };

const kundengruppen = Object.entries(anfrageGruppen).map(([id, name]) => ({ id, name }));
const zeiten = Object.entries(rueckrufzeiten).map(([id, zeit]) => ({ id, name: zeit.name }));

const anfang: FormularStand = { status: "bereit" };

const verbindungsFehler = `Die Verbindung wurde unterbrochen, Ihre Angaben sind noch da. Bitte versuchen Sie es noch einmal oder rufen Sie uns an: ${firma.telefon.anzeige}.`;

/** Die drei Schritte der Anfrage mit `schritte`. */
const SCHRITTE = ["Über Sie", "Ihr Vorhaben", "Details"] as const;

/** In welchem Schritt ein Feld steht. Alles, was hier fehlt, steht im letzten Schritt. */
const schrittVon: Record<string, number> = {
  name: 1,
  ort: 1,
  email: 1,
  telefon: 1,
  kontakt: 1,
  gruppe: 1,
  firma: 1,
  leistung: 2,
};
const schrittVonFeld = (feld: string) => schrittVon[feld] ?? SCHRITTE.length;
const ersterSchritt = (fehler: Record<string, string>) =>
  Math.min(SCHRITTE.length, ...Object.keys(fehler).map(schrittVonFeld));

/** Die Bereiche, in denen mindestens eine der Leistungen steht: Sie sind von Anfang an offen. */
const bereicheMit = (leistungen: string[]) =>
  anfrageBereiche.filter((b) => b.leistungen.some((l) => leistungen.includes(l))).map((b) => b.id);

const istEmail = (wert: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(wert);
const istTelefon = (wert: string) => wert.replace(/[^\d]/g, "").length >= 6;

/** Fokus auf das erste markierte Feld, das gerade zu sehen ist (mit `schritte` also im sichtbaren Schritt). */
function fokusAufFehler(form: HTMLFormElement | null) {
  const felder = form?.querySelectorAll<HTMLElement>(
    "[data-fehler='true'] :is(input, select, textarea, button), [aria-invalid='true']",
  );
  Array.from(felder ?? [])
    .find((f) => f.getClientRects().length > 0)
    ?.focus();
}

/** Große Handyfotos vor dem Hochladen verkleinern, damit die Anfrage sicher ankommt. */
async function verkleinere(datei: File): Promise<File> {
  if (!datei.type.startsWith("image/") || datei.size < 1.2 * 1024 * 1024) return datei;
  try {
    const bild = await createImageBitmap(datei);
    const faktor = Math.min(1, 2000 / Math.max(bild.width, bild.height));
    const flaeche = document.createElement("canvas");
    flaeche.width = Math.round(bild.width * faktor);
    flaeche.height = Math.round(bild.height * faktor);
    flaeche.getContext("2d")?.drawImage(bild, 0, 0, flaeche.width, flaeche.height);
    const blob = await new Promise<Blob | null>((fertig) => flaeche.toBlob(fertig, "image/jpeg", 0.82));
    if (!blob || blob.size >= datei.size) return datei;
    return new File([blob], datei.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return datei;
  }
}

function Feld({
  id,
  name,
  beschriftung,
  art = "text",
  mehrzeilig,
  pflicht,
  zusatz,
  markiert,
  vorgabe,
  fehler,
  gueltig,
  hinweis,
  autoComplete,
  inputMode,
  beschriebenVon,
  onEingabe,
}: {
  id: string;
  name: string;
  beschriftung: string;
  art?: "text" | "tel" | "email";
  mehrzeilig?: boolean;
  pflicht?: boolean;
  /** Zusatz hinter der Beschriftung. Standard bei freiwilligen Feldern: "(freiwillig)". */
  zusatz?: string;
  /** Rot umrandet, ohne eigene Meldung: Die Meldung steht dann unter der Feldgruppe. */
  markiert?: boolean;
  vorgabe?: string;
  fehler?: string;
  gueltig?: boolean;
  hinweis?: ReactNode;
  autoComplete?: string;
  inputMode?: "text" | "tel" | "email";
  /** id einer Meldung oder Überschrift außerhalb des Felds, die für dieses Feld mitgilt. */
  beschriebenVon?: string;
  onEingabe: (name: string, wert: string) => void;
}) {
  const gemeinsam = {
    id,
    name,
    className: "feld__eingabe",
    placeholder: " ",
    defaultValue: vorgabe,
    required: pflicht,
    "aria-invalid": fehler || markiert ? true : undefined,
    "aria-describedby": [fehler ? `${id}-fehler` : "", beschriebenVon ?? "", hinweis ? `${id}-hinweis` : ""]
      .filter(Boolean)
      .join(" ") || undefined,
    autoComplete,
  };
  return (
    <div
      className={`feld${mehrzeilig ? " feld--text" : ""}`}
      data-fehler={fehler ? "true" : undefined}
      data-markiert={markiert ? "true" : undefined}
      data-gueltig={gueltig && !fehler && !markiert ? "true" : undefined}
    >
      {/* Eigener Rahmen für Eingabe, Beschriftung, Linie und Haken: Meldungen darunter verschieben nichts davon. */}
      <div className="feld__rahmen">
        {mehrzeilig ? (
          <textarea {...gemeinsam} rows={5} onChange={(e) => onEingabe(name, e.target.value)} />
        ) : (
          <input
            {...gemeinsam}
            type={art}
            inputMode={inputMode}
            onChange={(e) => onEingabe(name, e.target.value)}
          />
        )}
        <label className="feld__beschriftung" htmlFor={id}>
          {beschriftung}
          {zusatz ?? (pflicht ? "" : " (freiwillig)")}
        </label>
        <span className="feld__linie" aria-hidden="true" />
        <svg className="feld__haken zeichen" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} />
        </svg>
      </div>
      <p className="feld__fehler" id={`${id}-fehler`}>
        {fehler ? (
          <>
            <Zeichen name="warnung" />
            <span>{fehler}</span>
          </>
        ) : null}
      </p>
      {hinweis ? (
        <p className="feld__hinweis" id={`${id}-hinweis`}>
          {hinweis}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Freiwillige Auswahl "eine von mehreren" als Marken mit Punkt.
 * Mit Skript nimmt ein zweiter Klick auf die gewählte Marke die Wahl zurück.
 */
function Punkte({
  name,
  optionen,
  vorgabe = "",
  onWahl,
}: {
  name: string;
  optionen: { id: string; name: string }[];
  vorgabe?: string;
  onWahl?: (wert: string) => void;
}) {
  const [gewechselt, setGewechselt] = useState<string | null>(null);
  const wahl = gewechselt ?? vorgabe;
  return (
    <div className="marken-wahl marken-wahl--gross">
      {optionen.map((o) => (
        <label className="wahlmarke" key={o.id}>
          <input
            type="radio"
            name={name}
            value={o.id}
            defaultChecked={vorgabe === o.id}
            onClick={(e) => {
              const neu = wahl === o.id ? "" : o.id;
              if (!neu) e.currentTarget.checked = false;
              setGewechselt(neu);
              onWahl?.(neu);
            }}
          />
          <span className="marke">
            <span className="marke__punkt" aria-hidden="true" />
            {o.name}
          </span>
        </label>
      ))}
    </div>
  );
}

type Eigenschaften = {
  art?: "anfrage" | "bewerbung";
  /** Anfrage: die neun Leistungen. Bewerbung: die offenen Stellen. */
  auswahl: Auswahl[];
  vorauswahl?: string;
  /** Nur Anfrage: in drei Schritten statt alles auf einmal (Kontakt und /anfrage). */
  schritte?: boolean;
};

/**
 * Hülle um das Formular: Nach einer abgeschickten Anfrage beginnt es neu, sobald die Seite verlassen wird.
 *
 * Next.js behält verlassene Seiten samt ihrem Zustand und zeigt sie beim nächsten Besuch wieder, auch nach einem
 * Klick auf einen Link (node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md). Ohne den Neubeginn
 * stünde nach der Danke-Seite auf /kontakt und /anfrage noch die Bestätigung im Formular, mit gesperrtem Knopf.
 * Der neue Schlüssel setzt das ganze Formular zurück: Schritt, gewählte Leistungen, Antwort des Servers.
 * Eine angefangene Anfrage bleibt dagegen stehen, und die Bewerbung zeigt ihre Bestätigung weiter an.
 */
export function Anfrageformular(eigenschaften: Eigenschaften) {
  const [runde, setRunde] = useState(0);
  const neuBeginnen = useCallback(() => setRunde((n) => n + 1), []);
  return <Formular key={runde} {...eigenschaften} neuBeginnen={neuBeginnen} />;
}

function Formular({
  art = "anfrage",
  auswahl,
  vorauswahl,
  schritte,
  neuBeginnen,
}: Eigenschaften & {
  /** Setzt das ganze Formular zurück (siehe Hülle). */
  neuBeginnen: () => void;
}) {
  const bewerbung = art === "bewerbung";
  const stufen = Boolean(schritte) && !bewerbung;
  const sende = bewerbung ? sendeBewerbung : sendeAnfrage;
  // Ohne Skript schickt der Browser das Formular über diese Aktion ab.
  const [ohneSkript, aktion] = useActionState(sende, anfang);
  // Mit Skript senden wir selbst: Dann bleiben die Eingaben stehen, auch wenn die Verbindung abbricht.
  const [antwort, setAntwort] = useState<FormularStand | null>(null);
  const [laeuft, starte] = useTransition();
  const stand = antwort ?? ohneSkript;
  const [eigeneFehler, setEigeneFehler] = useState<Record<string, string>>({});
  const [gueltig, setGueltig] = useState<Record<string, boolean>>({});
  // Die Kundengruppe, sobald sie hier im Browser geändert wird: Der Name des Firmenfelds folgt ihr.
  const [gruppeGewechselt, setGruppeGewechselt] = useState<string | null>(null);
  // Im Browser true, beim Vorab-Rendern false: So bleibt die Prüfung des Browsers ohne Skript erhalten.
  const mitSkript = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const fertig = stand.status === "gesendet";
  const formular = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const pfad = usePathname();
  const id = useId();

  const fehler = { ...(stand.status === "fehler" ? stand.fehler : {}), ...eigeneFehler };
  const werte = stand.werte ?? {};
  // Anfrage: die gewählten Leistungen. Vom Server kommen sie als Liste mit Kommas zurück.
  const leistungenVorab = bewerbung
    ? []
    : werte.leistung !== undefined
      ? werte.leistung.split(",").filter(Boolean)
      : vorauswahl
        ? [vorauswahl]
        : [];

  // Nur mit `schritte`: der sichtbare Schritt, die offenen Bereiche und die gewählten Leistungen (für die Zahl am Bereich).
  const [schritt, setSchritt] = useState(1);
  const [offen, setOffen] = useState<string[]>(() => bereicheMit(leistungenVorab));
  const [leistungenJetzt, setLeistungenJetzt] = useState<string[]>(leistungenVorab);
  const [bewegt, setBewegt] = useState(false);
  const schrittGewechselt = useRef(false);

  // Antwort vom Server: zum Schritt mit dem ersten Fehler, gewählte Leistungen übernehmen.
  const [letzterStand, setLetzterStand] = useState(stand);
  if (stand !== letzterStand) {
    setLetzterStand(stand);
    // Abgeschickt: Die Felder sind wieder leer, also gelten auch die grünen Haken nicht mehr.
    if (stand.status === "gesendet") {
      setGueltig({});
      setEigeneFehler({});
    }
    if (stufen && stand.status === "fehler" && stand.fehler && Object.keys(stand.fehler).length > 0) {
      setSchritt(ersterSchritt(stand.fehler));
    }
    if (stand.werte?.leistung !== undefined) {
      const neu = stand.werte.leistung.split(",").filter(Boolean);
      setLeistungenJetzt(neu);
      setOffen((o) => [...new Set([...o, ...bereicheMit(neu)])]);
    }
  }

  // Erfolg: Nach der Anfrage folgt die Danke-Seite. Die Bewerbung bestätigt an Ort und Stelle.
  // Die Danke-Seite ersetzt die Formularseite im Verlauf. Mit einem neuen Eintrag käme man mit der Zurück-Taste
  // auf die abgeschickte Formularseite, und die schickte einen sofort wieder zur Danke-Seite.
  // Weitergeleitet wird je Antwort des Servers genau einmal: Die Seite bleibt samt ihrem Zustand erhalten, und beim
  // Wiederkommen laufen ihre Effekte erneut. Steht im Verlauf noch ein älterer Eintrag derselben Seite (nach einem
  // Sprung zu #anfrage), darf er nicht noch einmal zur Danke-Seite schicken.
  const weitergeleitet = useRef<typeof stand | null>(null);
  const abgeschickt = useRef(false);
  useEffect(() => {
    if (stand.status !== "gesendet" || bewerbung || weitergeleitet.current === stand) return;
    weitergeleitet.current = stand;
    abgeschickt.current = true;
    router.replace("/kontakt/danke");
  }, [stand, bewerbung, router]);

  // Die Seite wird verlassen (Next.js blendet sie nur aus): Nach einer abgeschickten Anfrage beginnt das Formular neu.
  useLayoutEffect(
    () => () => {
      if (!abgeschickt.current) return;
      abgeschickt.current = false;
      neuBeginnen();
    },
    [neuBeginnen],
  );

  // Nach einem Fehler vom Server zum ersten markierten Feld springen.
  useEffect(() => {
    if (stand.status !== "fehler" || !stand.fehler) return;
    fokusAufFehler(formular.current);
  }, [stand]);

  // Nach "Weiter" oder "Zurück": Formular oben ins Bild holen, Fokus an den Anfang des neuen Schritts.
  useEffect(() => {
    if (!schrittGewechselt.current) return;
    schrittGewechselt.current = false;
    const form = formular.current;
    if (!form) return;
    if (form.getBoundingClientRect().top < 0) {
      const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      form.scrollIntoView({ block: "start", behavior: ruhig ? "auto" : "smooth" });
    }
    form.querySelector<HTMLElement>(".schritt[data-aktiv] .schritt__titel")?.focus({ preventScroll: true });
  }, [schritt]);

  function geheZu(ziel: number) {
    schrittGewechselt.current = true;
    setBewegt(true);
    setSchritt(ziel);
  }

  function eingabe(name: string, wert: string) {
    const w = wert.trim();
    const ok =
      name === "email"
        ? istEmail(w)
        : name === "telefon"
          ? istTelefon(w)
          : name === "nachricht"
            ? w.length >= 10 || (bewerbung && w.length > 0)
            : w.length >= 2;
    setGueltig((g) => (g[name] === ok ? g : { ...g, [name]: ok }));
    if (eigeneFehler[name] || eigeneFehler.kontakt) {
      setEigeneFehler((f) => {
        const neu = { ...f };
        delete neu[name];
        if (name === "telefon" || name === "email") delete neu.kontakt;
        return neu;
      });
    }
  }

  /** Alle Angaben prüfen. Gibt die Meldungen je Feld zurück, leer heißt: alles in Ordnung. */
  function findeFehler(daten: FormData) {
    const wert = (feld: string) => String(daten.get(feld) ?? "").trim();
    const neu: Record<string, string> = {};

    if (!bewerbung) {
      if (daten.getAll("leistung").length === 0) neu.leistung = "Bitte wählen Sie aus, was Sie vorhaben.";
      if (wert("nachricht").length < 10) {
        neu.nachricht = "Bitte beschreiben Sie Ihr Anliegen in ein paar Worten.";
      }
    }
    if (wert("name").length < 2) neu.name = "Bitte nennen Sie uns Ihren Namen.";
    if (!wert("telefon") && !wert("email")) {
      neu.kontakt =
        "Bitte geben Sie eine Telefonnummer oder E-Mail-Adresse an, damit wir Sie erreichen.";
    } else {
      if (wert("telefon") && !istTelefon(wert("telefon"))) {
        neu.telefon = "Bitte prüfen Sie die Telefonnummer.";
      }
      if (wert("email") && !istEmail(wert("email"))) {
        neu.email = "Bitte prüfen Sie die E-Mail-Adresse, zum Beispiel name@beispiel.de.";
      }
    }
    if (daten.get("einwilligung") !== "ja") {
      neu.einwilligung = "Bitte stimmen Sie der Verarbeitung Ihrer Angaben zu.";
    }
    return neu;
  }

  function pruefe(e: FormEvent<HTMLFormElement>) {
    // Mit `schritte` schickt Enter in einem Feld nicht ab, sondern geht einen Schritt weiter.
    if (stufen && schritt < SCHRITTE.length) {
      e.preventDefault();
      weiter();
      return;
    }
    const neu = findeFehler(new FormData(e.currentTarget));
    setEigeneFehler(neu);
    if (Object.keys(neu).length > 0) {
      e.preventDefault();
      if (stufen) {
        setBewegt(true);
        setSchritt(ersterSchritt(neu));
      }
      requestAnimationFrame(() => fokusAufFehler(formular.current));
      return;
    }
    // Bis das Skript übernommen hat, geht das Formular den Weg ohne Skript.
    if (!mitSkript) return;
    e.preventDefault();
    if (laeuft) return;
    const daten = new FormData(e.currentTarget);
    starte(async () => {
      let neuerStand: FormularStand;
      try {
        neuerStand = await sende(anfang, daten);
      } catch {
        neuerStand = { status: "fehler", meldung: verbindungsFehler };
      }
      starte(() => setAntwort(neuerStand));
    });
  }

  /** "Weiter": nur die Angaben dieses Schritts prüfen, dann zum nächsten. */
  function weiter() {
    if (!formular.current) return;
    const hier = Object.fromEntries(
      Object.entries(findeFehler(new FormData(formular.current))).filter(([feld]) => schrittVonFeld(feld) === schritt),
    );
    setEigeneFehler(hier);
    if (Object.keys(hier).length > 0) {
      requestAnimationFrame(() => fokusAufFehler(formular.current));
      return;
    }
    geheZu(schritt + 1);
  }

  async function dateiGewaehlt(feld: HTMLInputElement) {
    const datei = feld.files?.[0];
    if (!datei) return;
    const klein = await verkleinere(datei);
    if (klein !== datei) {
      const ablage = new DataTransfer();
      ablage.items.add(klein);
      feld.files = ablage.files;
    }
    setEigeneFehler((f) => {
      const neu = { ...f };
      delete neu.foto;
      delete neu.lebenslauf;
      if (klein.size > 3.5 * 1024 * 1024) {
        neu[feld.name] = "Die Datei ist größer als 3,5 MB. Bitte wählen Sie eine kleinere Datei.";
      }
      return neu;
    });
  }

  const dateiFeld = bewerbung ? "lebenslauf" : "foto";

  /*
   * Datei hineinziehen (seit 04.12.2026): Das ganze Dateifeld nimmt eine Datei an, die man mit der Maus darauf
   * ablegt. Sie landet im normalen Dateifeld und läuft durch dieselbe Prüfung wie eine ausgewählte Datei.
   * Ein eigener Satz dazu steht auf Wunsch des Auftraggebers nicht da. Beim Darüberziehen färbt sich das Feld rot.
   */
  const [ziehen, setZiehen] = useState(false);
  const ziehtDatei = (e: DragEvent<HTMLDivElement>) => Array.from(e.dataTransfer.types).includes("Files");
  const passendeDatei = (datei: File) =>
    datei.type.startsWith("image/") || (bewerbung && /\.(pdf|docx?|odt)$/i.test(datei.name));

  function ueberDateifeld(e: DragEvent<HTMLDivElement>) {
    if (!ziehtDatei(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    if (!ziehen) setZiehen(true);
  }

  function vomDateifeldWeg(e: DragEvent<HTMLDivElement>) {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setZiehen(false);
  }

  function aufDateifeldAbgelegt(e: DragEvent<HTMLDivElement>) {
    if (!ziehtDatei(e)) return;
    e.preventDefault();
    setZiehen(false);
    const datei = e.dataTransfer.files[0];
    const feld = e.currentTarget.querySelector<HTMLInputElement>('input[type="file"]');
    if (!datei || !feld) return;
    if (!passendeDatei(datei)) {
      setEigeneFehler((f) => ({
        ...f,
        [dateiFeld]: bewerbung
          ? "Dieses Dateiformat können wir nicht annehmen. Bitte eine PDF-, Word-Datei oder ein Foto."
          : "Dieses Dateiformat können wir nicht annehmen. Bitte ein Foto, zum Beispiel JPG oder PNG.",
      }));
      return;
    }
    const ablage = new DataTransfer();
    ablage.items.add(datei);
    feld.files = ablage.files;
    void dateiGewaehlt(feld);
  }
  // Bewerbung: die gewählte Stelle.
  const gewaehlt = werte.stelle ?? vorauswahl ?? "";
  const gruppe = gruppeGewechselt ?? werte.gruppe ?? "";
  // Wie viele Angaben nach der Prüfung im Browser noch fehlen. Die Zahl sinkt, während man sie nachträgt.
  const fehlt = Object.keys(eigeneFehler).length;

  const kontaktBezug = fehler.kontakt ? `${id}-kontakt-fehler` : bewerbung ? `${id}-kontakt-hinweis` : undefined;

  // Sobald eine Leistung gewählt ist, verschwindet die Meldung über den Marken.
  const leistungenGewaehlt = (marken: HTMLFieldSetElement) => {
    if (stufen) {
      const jetzt = Array.from(marken.querySelectorAll<HTMLInputElement>('input[name="leistung"]:checked'));
      setLeistungenJetzt(jetzt.map((f) => f.value));
    }
    if (!marken.querySelector("input:checked")) return;
    setEigeneFehler((f) => {
      if (!f.leistung) return f;
      const neu = { ...f };
      delete neu.leistung;
      return neu;
    });
  };

  const datei = (
    <div
      className="feld-datei"
      data-fehler={fehler[dateiFeld] ? "true" : undefined}
      data-ziehen={ziehen ? "true" : undefined}
      onDragEnter={ueberDateifeld}
      onDragOver={ueberDateifeld}
      onDragLeave={vomDateifeldWeg}
      onDrop={aufDateifeldAbgelegt}
    >
      <label className="formular__beschriftung" htmlFor={`${id}-datei`}>
        {bewerbung ? "Lebenslauf hochladen (freiwillig)" : "Foto hinzufügen (freiwillig)"}
      </label>
      <input
        id={`${id}-datei`}
        type="file"
        name={dateiFeld}
        accept={bewerbung ? ".pdf,.doc,.docx,.odt,image/*" : "image/*"}
        aria-invalid={fehler[dateiFeld] ? true : undefined}
        aria-describedby={
          [fehler[dateiFeld] ? `${id}-datei-fehler` : "", bewerbung ? `${id}-datei-hinweis` : ""]
            .filter(Boolean)
            .join(" ") || undefined
        }
        onChange={(e) => dateiGewaehlt(e.currentTarget)}
      />
      {bewerbung ? (
        <p className="feld__hinweis" id={`${id}-datei-hinweis`}>
          PDF, Word oder Foto, höchstens 3,5 MB.
        </p>
      ) : null}
      <p className="feld__fehler" id={`${id}-datei-fehler`}>
        {fehler[dateiFeld] ? (
          <>
            <Zeichen name="warnung" />
            <span>{fehler[dateiFeld]}</span>
          </>
        ) : null}
      </p>
    </div>
  );

  const feldNachricht = (
    <Feld
      id={`${id}-nachricht`}
      name="nachricht"
      beschriftung="Ihre Nachricht"
      mehrzeilig
      pflicht={!bewerbung}
      vorgabe={werte.nachricht}
      fehler={fehler.nachricht}
      gueltig={gueltig.nachricht}
      onEingabe={eingabe}
    />
  );

  const feldName = (
    <Feld
      id={`${id}-name`}
      name="name"
      beschriftung="Name"
      pflicht
      vorgabe={werte.name}
      fehler={fehler.name}
      gueltig={gueltig.name}
      autoComplete="name"
      onEingabe={eingabe}
    />
  );

  const feldTelefon = (
    <Feld
      id={`${id}-telefon`}
      name="telefon"
      beschriftung="Telefon"
      art="tel"
      inputMode="tel"
      zusatz=""
      markiert={Boolean(fehler.kontakt)}
      vorgabe={werte.telefon}
      fehler={fehler.telefon}
      gueltig={gueltig.telefon}
      autoComplete="tel"
      beschriebenVon={kontaktBezug}
      onEingabe={eingabe}
    />
  );

  const feldEmail = (
    <Feld
      id={`${id}-email`}
      name="email"
      beschriftung="E-Mail"
      art="email"
      inputMode="email"
      zusatz=""
      markiert={Boolean(fehler.kontakt)}
      vorgabe={werte.email}
      fehler={fehler.email}
      gueltig={gueltig.email}
      autoComplete="email"
      beschriebenVon={kontaktBezug}
      onEingabe={eingabe}
    />
  );

  // Telefon und E-Mail als Gruppe. In der Anfrage steht die E-Mail vorn, in der Bewerbung das Telefon.
  const kontakt = (
    <fieldset className="formular__gruppe formular__kontakt">
      {bewerbung ? null : <legend id={`${id}-kontakt`}>Wie erreichen wir Sie? Eines genügt.</legend>}
      <div className="formular__zeile">
        {bewerbung ? feldTelefon : feldEmail}
        {bewerbung ? feldEmail : feldTelefon}
      </div>
      {fehler.kontakt ? (
        <p className="feld__fehler feld__fehler--gruppe" id={`${id}-kontakt-fehler`}>
          <Zeichen name="warnung" />
          <span>{fehler.kontakt}</span>
        </p>
      ) : bewerbung ? (
        <p className="feld__hinweis feld__hinweis--gruppe" id={`${id}-kontakt-hinweis`}>
          Eines von beiden genügt: Telefon oder E-Mail.
        </p>
      ) : null}
    </fieldset>
  );

  const feldOrt = (
    <Feld
      id={`${id}-ort`}
      name="ort"
      beschriftung="PLZ oder Ort"
      vorgabe={werte.ort}
      gueltig={gueltig.ort}
      autoComplete="address-level2"
      onEingabe={eingabe}
    />
  );

  // Steht nur da, wenn eine Telefonnummer eingetragen ist (formular.css).
  const zeit = (
    <fieldset className="formular__gruppe formular__zeit">
      <legend>
        Wann erreichen wir Sie am besten?<span className="formular__zusatz">freiwillig</span>
      </legend>
      <Punkte name="zeit" optionen={zeiten} vorgabe={werte.zeit} />
    </fieldset>
  );

  const werFragt = (
    <>
      <fieldset className="formular__gruppe">
        <legend>
          Wer fragt an?<span className="formular__zusatz">freiwillig</span>
        </legend>
        <Punkte name="gruppe" optionen={kundengruppen} vorgabe={werte.gruppe} onWahl={setGruppeGewechselt} />
      </fieldset>

      {/* Steht nur da, wenn Gewerbe oder Hausverwaltung gewählt ist (formular.css). */}
      <div className="formular__firma">
        <Feld
          id={`${id}-firma`}
          name="firma"
          beschriftung={gruppe === "hausverwaltung" ? "Name der Hausverwaltung" : "Firma"}
          vorgabe={werte.firma}
          gueltig={gueltig.firma}
          autoComplete="organization"
          onEingabe={eingabe}
        />
      </div>
    </>
  );

  const einwilligung = (
    <div data-fehler={fehler.einwilligung ? "true" : undefined}>
      <label className="einwilligung" data-fehler={fehler.einwilligung ? "true" : undefined}>
        <input
          type="checkbox"
          name="einwilligung"
          value="ja"
          defaultChecked={werte.einwilligung === "ja"}
          required
          aria-invalid={fehler.einwilligung ? true : undefined}
          aria-describedby={fehler.einwilligung ? `${id}-einwilligung-fehler` : undefined}
          onChange={() =>
            setEigeneFehler((f) => {
              if (!f.einwilligung) return f;
              const neu = { ...f };
              delete neu.einwilligung;
              return neu;
            })
          }
        />
        <span className="fliesstext">
          Ich bin einverstanden, dass meine Angaben {bewerbung ? "zur Bearbeitung meiner Bewerbung" : "zur Beantwortung meiner Anfrage"}{" "}
          verarbeitet werden. Näheres steht in der <Link href="/datenschutz">Datenschutzerklärung</Link>.
        </span>
      </label>
      <p className="feld__fehler" id={`${id}-einwilligung-fehler`}>
        {fehler.einwilligung ? (
          <>
            <Zeichen name="warnung" />
            <span>{fehler.einwilligung}</span>
          </>
        ) : null}
      </p>
    </div>
  );

  const falle = (
    <div className="formular__falle" aria-hidden="true">
      <label htmlFor={`${id}-falle`}>Dieses Feld bitte leer lassen</label>
      <input id={`${id}-falle`} type="text" name="firma_webseite" tabIndex={-1} autoComplete="off" />
    </div>
  );

  const status = (
    <p
      className="formular__status"
      role="status"
      aria-live="polite"
      data-art={fertig ? "erfolg" : fehlt > 0 || (stand.status === "fehler" && stand.meldung) ? "fehler" : undefined}
    >
      {fertig ? (
        <>
          <Zeichen name="haken" />
          <span>
            {bewerbung
              ? "Ihre Bewerbung ist angekommen. Wir melden uns bei Ihnen."
              : "Ihre Anfrage ist angekommen. Wir melden uns bei Ihnen."}
          </span>
        </>
      ) : fehlt > 0 ? (
        <>
          <Zeichen name="warnung" />
          <span>
            {fehlt === 1 ? "Es fehlt noch eine Angabe." : `Es fehlen noch ${fehlt} Angaben.`} Die Stellen sind markiert.
          </span>
        </>
      ) : stand.status === "fehler" && stand.meldung ? (
        <>
          <Zeichen name="warnung" />
          <span>{stand.meldung}</span>
        </>
      ) : null}
    </p>
  );

  const absenden = (
    <button
      type="submit"
      className="knopf knopf--haupt"
      data-magnet=""
      data-laedt={laeuft ? "true" : undefined}
      aria-busy={laeuft || undefined}
      disabled={fertig}
    >
      <Zeichen name="stecker" className="knopf__stecker" />
      <span className="knopf__text">{bewerbung ? "Jetzt bewerben" : "Anfrage stellen"}</span>
    </button>
  );

  const leistungFehler = (
    <p className="feld__fehler" id={`${id}-leistung-fehler`}>
      {fehler.leistung ? (
        <>
          <Zeichen name="warnung" />
          <span>{fehler.leistung}</span>
        </>
      ) : null}
    </p>
  );

  // Eine Leistung als Marke zum Antippen. Beim Wählen tauscht der Haken das Schaltzeichen.
  const leistungsMarke = (a: Auswahl) => (
    <label className="wahlmarke" key={a.id}>
      <input
        type="checkbox"
        name="leistung"
        value={a.id}
        defaultChecked={leistungenVorab.includes(a.id)}
        aria-invalid={fehler.leistung ? true : undefined}
      />
      <span className="marke">
        <span className="marke__bild">
          <Zeichen name={a.zeichen ?? "plus"} />
          <Zeichen name="haken" className="marke__haken" />
        </span>
        {a.name}
      </span>
    </label>
  );

  if (stufen) {
    const weiterKnopf = (
      <button type="button" className="knopf knopf--haupt schritt__weiter" data-magnet="" onClick={weiter}>
        <Zeichen name="stecker" className="knopf__stecker" />
        <span className="knopf__text">Weiter</span>
      </button>
    );
    const zurueckKnopf = (
      <button type="button" className="knopf knopf--zweit schritt__zurueck" onClick={() => geheZu(schritt - 1)}>
        <span className="knopf__text">Zurück</span>
      </button>
    );
    const titel = (nr: number) => (
      <h2 className="schritt__titel" id={`${id}-schritt-${nr}`} tabIndex={-1}>
        Schritt {nr} von {SCHRITTE.length}: {SCHRITTE[nr - 1]}
      </h2>
    );
    const abschnitt = (nr: number) => ({
      className: "schritt",
      "data-aktiv": schritt === nr ? "" : undefined,
      "aria-labelledby": `${id}-schritt-${nr}`,
    });

    return (
      <form
        className="formular formular--anfrage formular--schritte"
        ref={formular}
        action={aktion}
        onSubmit={pruefe}
        noValidate={mitSkript}
        aria-label="Anfrage"
        data-bewegt={bewegt ? "" : undefined}
      >
        <input type="hidden" name="mit_skript" value={mitSkript ? "1" : "0"} />
        <input type="hidden" name="seite" value={pfad} />

        {/* Fortschritt: drei Stücke einer Leitung, die sich rot füllen. Fertige Schritte lassen sich wieder öffnen. */}
        <ol className="schritte">
          {SCHRITTE.map((name, i) => {
            const nr = i + 1;
            const art = nr < schritt ? "fertig" : nr === schritt ? "jetzt" : undefined;
            const inhalt = (
              <>
                <span className="schritte__nr">{nr}</span>
                {name}
              </>
            );
            return (
              <li key={name} data-stand={art} aria-current={art === "jetzt" ? "step" : undefined}>
                {art === "fertig" ? (
                  <button type="button" onClick={() => geheZu(nr)}>
                    {inhalt}
                  </button>
                ) : (
                  <span>{inhalt}</span>
                )}
              </li>
            );
          })}
        </ol>

        <section {...abschnitt(1)}>
          {titel(1)}
          <div className="formular__zeile">
            {feldName}
            {feldOrt}
          </div>
          {kontakt}
          {werFragt}
          <div className="schritt__fuss schritt__fuss--weiter">{weiterKnopf}</div>
        </section>

        <section {...abschnitt(2)}>
          {titel(2)}
          {/* Erst der Bereich, dann klappen darunter seine Leistungen auf. Mehrere Bereiche können offen sein. */}
          <fieldset
            className="formular__gruppe"
            data-fehler={fehler.leistung ? "true" : undefined}
            aria-describedby={fehler.leistung ? `${id}-leistung-fehler` : undefined}
            onChange={(e) => leistungenGewaehlt(e.currentTarget)}
          >
            <legend>
              Was haben Sie vor?<span className="formular__zusatz">Mehrere möglich</span>
            </legend>
            <div className="bereiche">
              {anfrageBereiche.map((b) => {
                const auf = offen.includes(b.id);
                const anzahl = b.leistungen.filter((l) => leistungenJetzt.includes(l)).length;
                const darin = b.leistungen
                  .map((l) => auswahl.find((a) => a.id === l))
                  .filter((a): a is Auswahl => Boolean(a));
                return (
                  <Fragment key={b.id}>
                    <button
                      type="button"
                      className="bereich-knopf"
                      aria-expanded={auf}
                      aria-controls={`${id}-bereich-${b.id}`}
                      onClick={() => setOffen((o) => (o.includes(b.id) ? o.filter((x) => x !== b.id) : [...o, b.id]))}
                    >
                      <Zeichen name={b.zeichen} className="bereich-knopf__zeichen" />
                      <span className="bereich-knopf__text">
                        <span className="bereich-knopf__name">{b.name}</span>
                        <span className="bereich-knopf__liste">{b.vorschau}</span>
                      </span>
                      <span className="bereich-knopf__ende">
                        {anzahl > 0 ? (
                          <span className="bereich-knopf__zahl">
                            {anzahl}
                            <span className="nur-vorlesen"> gewählt</span>
                          </span>
                        ) : null}
                        <Zeichen name="winkel" className="bereich-knopf__winkel" />
                      </span>
                    </button>
                    <div
                      className="bereich"
                      id={`${id}-bereich-${b.id}`}
                      data-offen={auf ? "" : undefined}
                      role="group"
                      aria-label={b.name}
                    >
                      <p className="bereich__titel" aria-hidden="true">
                        {b.name}
                      </p>
                      <div className="marken-wahl marken-wahl--gross">{darin.map(leistungsMarke)}</div>
                    </div>
                  </Fragment>
                );
              })}
              <label className="bereich-knopf bereich-knopf--wahl">
                <input
                  type="checkbox"
                  name="leistung"
                  value="anderes"
                  defaultChecked={leistungenVorab.includes("anderes")}
                  aria-invalid={fehler.leistung ? true : undefined}
                />
                <Zeichen name="sprechblase" className="bereich-knopf__zeichen" />
                <span className="bereich-knopf__text">
                  <span className="bereich-knopf__name">Etwas anderes</span>
                  <span className="bereich-knopf__liste">Beschreiben Sie es im nächsten Schritt</span>
                </span>
                <span className="bereich-knopf__ende">
                  <span className="bereich-knopf__kasten">
                    <Zeichen name="haken" />
                  </span>
                </span>
              </label>
            </div>
            {leistungFehler}
          </fieldset>
          <div className="schritt__fuss schritt__fuss--weiter">
            {zurueckKnopf}
            {weiterKnopf}
          </div>
        </section>

        <section {...abschnitt(3)}>
          {titel(3)}
          {feldNachricht}
          {/* Das Foto steht offen: Es spart die meisten Rückfragen. */}
          {datei}
          {zeit}
          {einwilligung}
          {falle}
          {status}
          <div className="schritt__fuss">
            {zurueckKnopf}
            {absenden}
          </div>
        </section>
      </form>
    );
  }

  return (
    <form
      className={`formular${bewerbung ? "" : " formular--anfrage"}`}
      ref={formular}
      action={aktion}
      onSubmit={pruefe}
      noValidate={mitSkript}
      aria-label={bewerbung ? "Bewerbung" : "Anfrage"}
    >
      <input type="hidden" name="mit_skript" value={mitSkript ? "1" : "0"} />
      <input type="hidden" name="seite" value={pfad} />

      {bewerbung ? (
        <fieldset className="formular__gruppe">
          <legend>Für welche Stelle?</legend>
          <div className="marken-wahl">
            {([...auswahl, { id: "initiativ", name: "Keine bestimmte" }] as Auswahl[]).map((a) => (
              <label className="wahlmarke" key={a.id}>
                <input
                  type="radio"
                  name="stelle"
                  value={a.id}
                  defaultChecked={gewaehlt ? gewaehlt === a.id : a.id === "initiativ"}
                />
                <span className="marke">
                  <Zeichen name="haken" />
                  {a.name}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        // Das Vorhaben als Marken zum Antippen, mehrere möglich.
        <fieldset
          className="formular__gruppe"
          data-fehler={fehler.leistung ? "true" : undefined}
          aria-describedby={fehler.leistung ? `${id}-leistung-fehler` : undefined}
          onChange={(e) => leistungenGewaehlt(e.currentTarget)}
        >
          <legend>
            Was haben Sie vor?<span className="formular__zusatz">Mehrere möglich</span>
          </legend>
          <div className="marken-wahl marken-wahl--gross">
            {([...auswahl, { id: "anderes", name: "Etwas anderes", zeichen: "sprechblase" }] as Auswahl[]).map(
              leistungsMarke,
            )}
          </div>
          {leistungFehler}
        </fieldset>
      )}

      <div className="formular__rest">
        {bewerbung ? (
          <>
            {feldNachricht}
            {feldName}
            {kontakt}
            {datei}
          </>
        ) : (
          <>
            <div className="formular__zeile">
              {feldName}
              {feldOrt}
            </div>

            {kontakt}
            {zeit}
            {werFragt}
            {feldNachricht}

            {/* Das Foto steht offen: Es spart die meisten Rückfragen. */}
            {datei}
          </>
        )}

        {einwilligung}
        {falle}
        {status}

        <div className="formular__fuss">{absenden}</div>
      </div>
    </form>
  );
}
