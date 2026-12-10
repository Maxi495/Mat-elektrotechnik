"use client";

import {
  useActionState,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type DragEvent,
  type FormEvent,
  type ReactNode,
} from "react";

import { sendeBewerbung, type FormularStand } from "@/app/aktionen";

import { Zeichen } from "./Zeichen";

/**
 * Kurzes Bewerbungsformular, nach dem Bewerbungsformular der Hauptseite (bausteine/Anfrageformular.tsx dort):
 * Stelle wählen, Name, Telefon oder E-Mail. Nachricht und Lebenslauf sind freiwillig.
 *
 * Ohne Skript schickt der Browser das Formular ab, die Server-Funktion prüft und leitet zur Seite /danke.
 * Mit Skript prüfen wir schon vor dem Absenden, der Knopf zeigt einen Ladekreis, die Bestätigung erscheint
 * an Ort und Stelle. Eine Stellen-Kachel der Seite (Link mit data-stelle) wählt ihre Stelle hier vor.
 */

type Auswahl = { id: string; name: string };

const anfang: FormularStand = { status: "bereit" };

const istEmail = (wert: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(wert);
const istTelefon = (wert: string) => wert.replace(/[^\d]/g, "").length >= 6;

/** Fokus auf das erste markierte Feld. */
function fokusAufFehler(form: HTMLFormElement | null) {
  form
    ?.querySelector<HTMLElement>("[data-fehler='true'] :is(input, textarea), [aria-invalid='true']")
    ?.focus();
}

/** Große Handyfotos (zum Beispiel ein abfotografierter Lebenslauf) vor dem Hochladen verkleinern. */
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

function Meldung({ id, text }: { id: string; text?: string }) {
  return (
    <p className="feld__fehler" id={id}>
      {text ? (
        <>
          <Zeichen name="warnung" />
          <span>{text}</span>
        </>
      ) : null}
    </p>
  );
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
  autoComplete,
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
  autoComplete?: string;
  /** id einer Meldung außerhalb des Felds, die für dieses Feld mitgilt. */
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
    "aria-describedby":
      [fehler ? `${id}-fehler` : "", beschriebenVon ?? ""].filter(Boolean).join(" ") || undefined,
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
          <textarea {...gemeinsam} rows={4} onChange={(e) => onEingabe(name, e.target.value)} />
        ) : (
          <input
            {...gemeinsam}
            type={art}
            inputMode={art === "text" ? undefined : art}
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
      <Meldung id={`${id}-fehler`} text={fehler} />
    </div>
  );
}

type Eigenschaften = {
  /** Die offenen Stellen */
  auswahl: Auswahl[];
  /** Adresse der Datenschutzerklärung */
  datenschutz: string;
};

/** Hülle: "Weitere Bewerbung senden" setzt das ganze Formular samt Antwort des Servers zurück. */
export function Bewerbungsformular(eigenschaften: Eigenschaften) {
  const [runde, setRunde] = useState(0);
  const neuBeginnen = useCallback(() => setRunde((n) => n + 1), []);
  return <Formular key={runde} {...eigenschaften} neuBeginnen={neuBeginnen} />;
}

function Formular({ auswahl, datenschutz, neuBeginnen }: Eigenschaften & { neuBeginnen: () => void }) {
  const [stand, aktion, laeuft] = useActionState(sendeBewerbung, anfang);
  const [eigeneFehler, setEigeneFehler] = useState<Record<string, string>>({});
  const [gueltig, setGueltig] = useState<Record<string, boolean>>({});
  const [ziehen, setZiehen] = useState(false);
  // Im Browser true, beim Vorab-Rendern false: So bleibt die Prüfung des Browsers ohne Skript erhalten.
  const mitSkript = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const fertig = stand.status === "gesendet";
  const formular = useRef<HTMLFormElement>(null);
  const bestaetigung = useRef<HTMLDivElement>(null);
  const id = useId();

  const fehler: Record<string, string> = {
    ...(stand.status === "fehler" ? stand.fehler : {}),
    ...eigeneFehler,
  };
  const werte = stand.werte ?? {};
  // Wie viele Angaben nach der Prüfung im Browser noch fehlen. Die Zahl sinkt, während man sie nachträgt.
  const fehlt = Object.keys(eigeneFehler).length;

  // Nach einem Fehler vom Server zum ersten markierten Feld springen, nach dem Versand zur Bestätigung.
  useEffect(() => {
    if (stand.status === "fehler" && stand.fehler) fokusAufFehler(formular.current);
    if (stand.status === "gesendet") {
      const feld = bestaetigung.current;
      feld?.focus({ preventScroll: true });
      // Die Bestätigung ist viel niedriger als das Formular. Ohne diesen Schritt stünde danach der nächste Abschnitt im Bild.
      feld?.scrollIntoView({ block: "center" });
    }
  }, [stand]);

  // Eine Stellen-Kachel der Seite wählt ihre Stelle im Formular vor.
  useEffect(() => {
    const klick = (e: MouseEvent) => {
      const kachel = (e.target as Element | null)?.closest?.("a[data-stelle]");
      const wahl = kachel?.getAttribute("data-stelle");
      if (!wahl) return;
      for (const feld of formular.current?.querySelectorAll<HTMLInputElement>('input[name="stelle"]') ?? []) {
        feld.checked = feld.value === wahl;
      }
    };
    document.addEventListener("click", klick);
    return () => document.removeEventListener("click", klick);
  }, []);

  function eingabe(name: string, wert: string) {
    const w = wert.trim();
    const ok =
      name === "email" ? istEmail(w) : name === "telefon" ? istTelefon(w) : name === "nachricht" ? w.length > 0 : w.length >= 2;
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
    if (wert("name").length < 2) neu.name = "Bitte nennen Sie uns Ihren Namen.";
    if (!wert("telefon") && !wert("email")) {
      neu.kontakt = "Bitte geben Sie eine Telefonnummer oder E‑Mail-Adresse an, damit wir Sie erreichen.";
    } else {
      if (wert("telefon") && !istTelefon(wert("telefon"))) neu.telefon = "Bitte prüfen Sie die Telefonnummer.";
      if (wert("email") && !istEmail(wert("email"))) {
        neu.email = "Bitte prüfen Sie die E‑Mail-Adresse, zum Beispiel name@beispiel.de.";
      }
    }
    if (daten.get("einwilligung") !== "ja") {
      neu.einwilligung = "Bitte stimmen Sie der Verarbeitung Ihrer Angaben zu.";
    }
    // Eine zu große Datei bleibt als Fehler stehen, bis eine andere gewählt ist.
    if (eigeneFehler.lebenslauf) neu.lebenslauf = eigeneFehler.lebenslauf;
    return neu;
  }

  function pruefe(e: FormEvent<HTMLFormElement>) {
    const neu = findeFehler(new FormData(e.currentTarget));
    setEigeneFehler(neu);
    if (Object.keys(neu).length > 0) {
      e.preventDefault();
      requestAnimationFrame(() => fokusAufFehler(formular.current));
    }
  }

  async function dateiGewaehlt(feld: HTMLInputElement) {
    const datei = feld.files?.[0];
    if (!datei) {
      setEigeneFehler((f) => {
        if (!f.lebenslauf) return f;
        const neu = { ...f };
        delete neu.lebenslauf;
        return neu;
      });
      return;
    }
    const klein = await verkleinere(datei);
    if (klein !== datei) {
      const ablage = new DataTransfer();
      ablage.items.add(klein);
      feld.files = ablage.files;
    }
    setEigeneFehler((f) => {
      const neu = { ...f };
      delete neu.lebenslauf;
      if (klein.size > 3.5 * 1024 * 1024) {
        neu.lebenslauf = "Die Datei ist größer als 3,5 MB. Bitte wählen Sie eine kleinere Datei.";
      }
      return neu;
    });
  }

  // Datei hineinziehen: Das ganze Dateifeld nimmt eine Datei an, die man mit der Maus darauf ablegt.
  const ziehtDatei = (e: DragEvent<HTMLDivElement>) => Array.from(e.dataTransfer.types).includes("Files");
  const passendeDatei = (datei: File) => datei.type.startsWith("image/") || /\.(pdf|docx?|odt)$/i.test(datei.name);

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
        lebenslauf: "Dieses Dateiformat können wir nicht annehmen. Bitte eine PDF-, Word-Datei oder ein Foto.",
      }));
      return;
    }
    const ablage = new DataTransfer();
    ablage.items.add(datei);
    feld.files = ablage.files;
    void dateiGewaehlt(feld);
  }

  if (fertig) {
    return (
      <div className="formular__erfolg" ref={bestaetigung} role="status" tabIndex={-1}>
        <Zeichen name="haken" groesse="gross" />
        <h3>Ihre Bewerbung ist angekommen</h3>
        <p>Wir melden uns bei Ihnen.</p>
        <p>
          <button type="button" className="textlink" onClick={neuBeginnen}>
            Weitere Bewerbung senden
          </button>
        </p>
      </div>
    );
  }

  const gewaehlt = werte.stelle ?? "";
  const kontaktBezug = fehler.kontakt ? `${id}-kontakt-fehler` : `${id}-kontakt-hinweis`;
  let status: ReactNode = null;
  if (fehlt > 0) {
    status = (
      <>
        <Zeichen name="warnung" />
        <span>
          {fehlt === 1 ? "Es fehlt noch eine Angabe." : `Es fehlen noch ${fehlt} Angaben.`} Die Stellen sind
          markiert.
        </span>
      </>
    );
  } else if (stand.status === "fehler" && stand.meldung) {
    status = (
      <>
        <Zeichen name="warnung" />
        <span>{stand.meldung}</span>
      </>
    );
  }

  return (
    <form
      className="formular"
      ref={formular}
      action={aktion}
      onSubmit={pruefe}
      noValidate={mitSkript}
      aria-label="Bewerbung"
    >
      <input type="hidden" name="mit_skript" value={mitSkript ? "1" : "0"} />

      <fieldset className="formular__gruppe">
        <legend>Für welche Stelle?</legend>
        <div className="marken-wahl">
          {[...auswahl, { id: "initiativ", name: "Keine bestimmte" }].map((a) => (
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

      {/* Telefon und E-Mail als Gruppe: Eines von beiden genügt. */}
      <fieldset className="formular__gruppe formular__kontakt">
        <legend className="nur-vorlesen">Telefon oder E-Mail</legend>
        <div className="formular__zeile">
          <Feld
            id={`${id}-telefon`}
            name="telefon"
            beschriftung="Telefon"
            art="tel"
            zusatz=""
            markiert={Boolean(fehler.kontakt)}
            vorgabe={werte.telefon}
            fehler={fehler.telefon}
            gueltig={gueltig.telefon}
            autoComplete="tel"
            beschriebenVon={kontaktBezug}
            onEingabe={eingabe}
          />
          <Feld
            id={`${id}-email`}
            name="email"
            beschriftung="E-Mail"
            art="email"
            zusatz=""
            markiert={Boolean(fehler.kontakt)}
            vorgabe={werte.email}
            fehler={fehler.email}
            gueltig={gueltig.email}
            autoComplete="email"
            beschriebenVon={kontaktBezug}
            onEingabe={eingabe}
          />
        </div>
        {fehler.kontakt ? (
          <p className="feld__fehler feld__fehler--gruppe" id={`${id}-kontakt-fehler`}>
            <Zeichen name="warnung" />
            <span>{fehler.kontakt}</span>
          </p>
        ) : (
          <p className="feld__hinweis feld__hinweis--gruppe" id={`${id}-kontakt-hinweis`}>
            Eines von beiden genügt: Telefon oder E‑Mail.
          </p>
        )}
      </fieldset>

      <Feld
        id={`${id}-nachricht`}
        name="nachricht"
        beschriftung="Ihre Nachricht"
        mehrzeilig
        vorgabe={werte.nachricht}
        fehler={fehler.nachricht}
        gueltig={gueltig.nachricht}
        onEingabe={eingabe}
      />

      <div
        className="feld-datei"
        data-fehler={fehler.lebenslauf ? "true" : undefined}
        data-ziehen={ziehen ? "true" : undefined}
        onDragEnter={ueberDateifeld}
        onDragOver={ueberDateifeld}
        onDragLeave={vomDateifeldWeg}
        onDrop={aufDateifeldAbgelegt}
      >
        <label className="formular__beschriftung" htmlFor={`${id}-datei`}>
          Lebenslauf hochladen (freiwillig)
        </label>
        <input
          id={`${id}-datei`}
          type="file"
          name="lebenslauf"
          accept=".pdf,.doc,.docx,.odt,image/*"
          aria-invalid={fehler.lebenslauf ? true : undefined}
          aria-describedby={
            [fehler.lebenslauf ? `${id}-datei-fehler` : "", `${id}-datei-hinweis`].filter(Boolean).join(" ")
          }
          onChange={(e) => dateiGewaehlt(e.currentTarget)}
        />
        <p className="feld__hinweis" id={`${id}-datei-hinweis`}>
          PDF, Word oder Foto, höchstens 3,5 MB.
        </p>
        <Meldung id={`${id}-datei-fehler`} text={fehler.lebenslauf} />
      </div>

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
            Ich bin einverstanden, dass meine Angaben zur Bearbeitung meiner Bewerbung verarbeitet werden.
            Näheres steht in der{" "}
            <a href={datenschutz} target="_blank" rel="noopener">
              Datenschutzerklärung
            </a>
            .
          </span>
        </label>
        <Meldung id={`${id}-einwilligung-fehler`} text={fehler.einwilligung} />
      </div>

      {/* Falle für automatische Einsendungen: für Menschen unsichtbar */}
      <div className="formular__falle" aria-hidden="true">
        <label htmlFor={`${id}-falle`}>Dieses Feld bitte leer lassen</label>
        <input id={`${id}-falle`} type="text" name="firma_webseite" tabIndex={-1} autoComplete="off" />
      </div>

      <p className="formular__status" role="status" aria-live="polite" data-art={status ? "fehler" : undefined}>
        {status}
      </p>

      <div className="formular__fuss">
        <button
          type="submit"
          className="knopf knopf--haupt"
          data-laedt={laeuft ? "true" : undefined}
          aria-busy={laeuft || undefined}
        >
          <Zeichen name="stecker" className="knopf__stecker" />
          <span className="knopf__text">Bewerbung senden</span>
        </button>
      </div>
    </form>
  );
}
