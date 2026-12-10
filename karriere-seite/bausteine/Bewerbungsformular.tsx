"use client";

import {
  useActionState,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";

import { sendeBewerbung, type FormularStand } from "@/app/aktionen";
import {
  erfahrungen,
  istEmail,
  istTelefon,
  MAX_DATEIEN,
  MAX_GESAMT,
  MAX_GESAMT_TEXT,
  unterlagen,
  type UnterlageId,
} from "@/daten/bewerbung";
import { firma } from "@/daten/firma";

import { Zeichen } from "./Zeichen";

/**
 * Bewerbungsformular: Stelle wählen, Angaben zur Person, Berufserfahrung, Unterlagen hochladen.
 * Pflicht sind Stelle, Name, Telefon oder E-Mail und die Einwilligung.
 *
 * Ohne Skript schickt der Browser das Formular ab, die Server-Funktion prüft und leitet zur Seite /danke.
 * Mit Skript prüfen wir schon vor dem Absenden, gewählte Dateien stehen mit Namen da und lassen sich wieder
 * entfernen, und die Bestätigung erscheint an Ort und Stelle. Eine Stellen-Kachel der Seite (Link mit data-stelle)
 * wählt ihre Stelle hier vor.
 */

type Auswahl = { id: string; name: string };
type Dateien = Record<UnterlageId, File[]>;

const anfang: FormularStand = { status: "bereit" };
const keineDateien: Dateien = { lebenslauf: [], anschreiben: [], zeugnisse: [] };
const ERLAUBT = ".pdf,.doc,.docx,.odt,image/*";
const erlaubt = (datei: File) => datei.type.startsWith("image/") || /\.(pdf|docx?|odt|heic|heif)$/i.test(datei.name);

/** Fokus auf das erste markierte Feld. */
function fokusAufFehler(form: HTMLFormElement | null) {
  form
    ?.querySelector<HTMLElement>("[data-fehler='true'] :is(input, textarea), [aria-invalid='true']")
    ?.focus();
}

/** Große Handyfotos (zum Beispiel ein abfotografiertes Zeugnis) vor dem Hochladen verkleinern. */
async function verkleinere(datei: File): Promise<File> {
  if (!datei.type.startsWith("image/") || datei.size < 700 * 1024) return datei;
  try {
    const bild = await createImageBitmap(datei);
    const faktor = Math.min(1, 1800 / Math.max(bild.width, bild.height));
    const flaeche = document.createElement("canvas");
    flaeche.width = Math.round(bild.width * faktor);
    flaeche.height = Math.round(bild.height * faktor);
    flaeche.getContext("2d")?.drawImage(bild, 0, 0, flaeche.width, flaeche.height);
    const blob = await new Promise<Blob | null>((fertig) => flaeche.toBlob(fertig, "image/jpeg", 0.8));
    if (!blob || blob.size >= datei.size) return datei;
    return new File([blob], datei.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return datei;
  }
}

function Meldung({ id, text }: { id: string; text?: string }) {
  return text ? (
    <p className="feld__fehler" id={id}>
      <Zeichen name="warnung" />
      <span>{text}</span>
    </p>
  ) : null;
}

function Feld({
  id,
  name,
  beschriftung,
  art = "text",
  mehrzeilig,
  pflicht,
  markiert,
  vorgabe,
  fehler,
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
  /** Rot umrandet, ohne eigene Meldung: Die Meldung steht dann unter der Feldgruppe. */
  markiert?: boolean;
  vorgabe?: string;
  fehler?: string;
  autoComplete?: string;
  /** id einer Meldung außerhalb des Felds, die für dieses Feld mitgilt. */
  beschriebenVon?: string;
  onEingabe: (name: string) => void;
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
    onChange: () => onEingabe(name),
  };
  return (
    <div
      className={`feld${mehrzeilig ? " feld--text" : ""}`}
      data-fehler={fehler ? "true" : undefined}
      data-markiert={markiert ? "true" : undefined}
    >
      <div className="feld__rahmen">
        {mehrzeilig ? (
          <textarea {...gemeinsam} rows={4} />
        ) : (
          <input {...gemeinsam} type={art} inputMode={art === "text" ? undefined : art} />
        )}
        <label className="feld__beschriftung" htmlFor={id}>
          {beschriftung}
          {pflicht ? <span aria-hidden="true"> *</span> : null}
        </label>
        <span className="feld__linie" aria-hidden="true" />
      </div>
      <Meldung id={`${id}-fehler`} text={fehler} />
    </div>
  );
}

/** Ein Feld zum Hochladen: antippen oder Dateien daraufziehen. Das Dateifeld des Browsers liegt unsichtbar darüber. */
function Unterlage({
  id,
  feld,
  name,
  mehrere,
  dateien,
  fehlerId,
  onWahl,
  onWeg,
}: {
  id: string;
  feld: UnterlageId;
  name: string;
  mehrere: boolean;
  dateien: File[];
  fehlerId?: string;
  onWahl: (feld: UnterlageId, neu: File[]) => void;
  onWeg: (feld: UnterlageId, datei: File) => void;
}) {
  const [ziehen, setZiehen] = useState(false);
  const voll = dateien.length > 0;
  return (
    <div className="unterlage" data-voll={voll ? "true" : undefined} data-ziehen={ziehen ? "true" : undefined}>
      <label className="unterlage__wahl">
        <input
          id={id}
          type="file"
          name={feld}
          accept={ERLAUBT}
          multiple={mehrere}
          aria-invalid={fehlerId ? true : undefined}
          aria-describedby={fehlerId}
          onDragEnter={() => setZiehen(true)}
          onDragLeave={() => setZiehen(false)}
          onDrop={() => setZiehen(false)}
          onChange={(e) => {
            const gewaehlt = Array.from(e.currentTarget.files ?? []);
            // Leeren, damit sich dieselbe Datei nach dem Entfernen noch einmal wählen lässt.
            e.currentTarget.value = "";
            if (gewaehlt.length > 0) onWahl(feld, gewaehlt);
          }}
        />
        <Zeichen name={voll ? "haken" : "hochladen"} />
        <span className="unterlage__name">{name}</span>
        <span className="unterlage__hinweis">
          {!voll ? "Hochladen" : mehrere ? "Weitere hochladen" : "Andere Datei wählen"}
        </span>
      </label>
      {voll ? (
        <ul className="unterlage__liste">
          {dateien.map((d) => (
            <li key={`${d.name}-${d.size}-${d.lastModified}`}>
              <span>{d.name}</span>
              <button type="button" onClick={() => onWeg(feld, d)}>
                <span className="nur-vorlesen">{d.name} entfernen</span>
                <Zeichen name="kreuz" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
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
  // Ohne Skript schickt der Browser das Formular über diese Aktion ab.
  const [ohneSkript, aktion] = useActionState(sendeBewerbung, anfang);
  // Mit Skript senden wir selbst: Dann bleiben Eingaben und Dateien nach einer Fehlermeldung stehen.
  const [antwort, setAntwort] = useState<FormularStand | null>(null);
  const [laeuft, starte] = useTransition();
  const [eigeneFehler, setEigeneFehler] = useState<Record<string, string>>({});
  const [dateien, setDateien] = useState<Dateien>(keineDateien);
  // Im Browser true, beim Vorab-Rendern false: So bleibt die Prüfung des Browsers ohne Skript erhalten.
  const mitSkript = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const formular = useRef<HTMLFormElement>(null);
  const bestaetigung = useRef<HTMLDivElement>(null);
  const id = useId();

  const stand = antwort ?? ohneSkript;
  const fertig = stand.status === "gesendet";
  const fehler: Record<string, string> = {
    ...(stand.status === "fehler" ? stand.fehler : {}),
    ...eigeneFehler,
  };
  const werte = stand.werte ?? {};
  const anzahlFehler = Object.keys(fehler).length;

  // Nach einem Fehler vom Server zum ersten markierten Feld springen, nach dem Versand zur Bestätigung.
  useEffect(() => {
    if (stand.status === "fehler" && stand.fehler) fokusAufFehler(formular.current);
    if (stand.status === "gesendet") {
      const feld = bestaetigung.current;
      feld?.focus({ preventScroll: true });
      // Die Bestätigung ist viel niedriger als das Formular. Ohne diesen Schritt stünde danach der nächste Abschnitt im Bild.
      feld?.scrollIntoView({ block: "center", behavior: "instant" });
    }
  }, [stand]);

  /** Eine Angabe hat sich geändert: Ihre Meldung verschwindet. */
  const erledigt = useCallback((...namen: string[]) => {
    const ohne = (f: Record<string, string> | undefined) =>
      f && namen.some((n) => n in f) ? Object.fromEntries(Object.entries(f).filter(([n]) => !namen.includes(n))) : f;
    setEigeneFehler((f) => ohne(f) ?? f);
    setAntwort((a) => (a?.fehler && ohne(a.fehler) !== a.fehler ? { status: "bereit" } : a));
  }, []);

  // Eine Stellen-Kachel der Seite wählt ihre Stelle im Formular vor.
  useEffect(() => {
    const klick = (e: MouseEvent) => {
      const kachel = (e.target as Element | null)?.closest?.("a[data-stelle]");
      const wahl = kachel?.getAttribute("data-stelle");
      if (!wahl) return;
      for (const feld of formular.current?.querySelectorAll<HTMLInputElement>('input[name="stelle"]') ?? []) {
        feld.checked = feld.value === wahl;
      }
      erledigt("stelle");
    };
    document.addEventListener("click", klick);
    return () => document.removeEventListener("click", klick);
  }, [erledigt]);

  const eingabe = useCallback(
    (name: string) => (name === "telefon" || name === "email" ? erledigt("telefon", "email", "kontakt") : erledigt(name)),
    [erledigt],
  );

  async function dateiWahl(feld: UnterlageId, gewaehlt: File[]) {
    const passend = gewaehlt.filter(erlaubt);
    const mehrere = unterlagen.find((u) => u.id === feld)?.mehrere ?? false;
    const neu = await Promise.all((mehrere ? passend : passend.slice(0, 1)).map(verkleinere));
    if (neu.length > 0) {
      setDateien((d) => {
        const bisher = mehrere ? d[feld].filter((a) => !neu.some((n) => n.name === a.name)) : [];
        return { ...d, [feld]: [...bisher, ...neu] };
      });
    }
    if (passend.length < gewaehlt.length) {
      setEigeneFehler((f) => ({ ...f, unterlagen: "Dieses Dateiformat können wir nicht annehmen. Bitte nimm PDF, Word oder ein Foto." }));
    } else {
      erledigt("unterlagen");
    }
  }

  function dateiWeg(feld: UnterlageId, datei: File) {
    setDateien((d) => ({ ...d, [feld]: d[feld].filter((a) => a !== datei) }));
    erledigt("unterlagen");
  }

  const alleDateien = Object.values(dateien).flat();
  const zuViel =
    alleDateien.length > MAX_DATEIEN
      ? `Bitte wähle höchstens ${MAX_DATEIEN} Dateien aus.`
      : alleDateien.reduce((summe, d) => summe + d.size, 0) > MAX_GESAMT
        ? `Deine Dateien sind zusammen größer als ${MAX_GESAMT_TEXT}. Bitte verkleinere sie oder schick sie an ${firma.email}.`
        : undefined;
  const dateiFehler = zuViel ?? fehler.unterlagen;

  /** Alle Angaben prüfen. Gibt die Meldungen je Feld zurück, leer heißt: alles in Ordnung. */
  function findeFehler(daten: FormData) {
    const wert = (feld: string) => String(daten.get(feld) ?? "").trim();
    const neu: Record<string, string> = {};
    if (!wert("stelle")) neu.stelle = "Bitte wähle eine Stelle aus.";
    if (wert("vorname").length < 2) neu.vorname = "Bitte gib deinen Vornamen an.";
    if (wert("nachname").length < 2) neu.nachname = "Bitte gib deinen Nachnamen an.";
    if (!wert("telefon") && !wert("email")) {
      neu.kontakt = "Bitte gib eine Telefonnummer oder E‑Mail-Adresse an, damit wir dich erreichen.";
    } else {
      if (wert("telefon") && !istTelefon(wert("telefon"))) neu.telefon = "Bitte prüfe die Telefonnummer.";
      if (wert("email") && !istEmail(wert("email"))) {
        neu.email = "Bitte prüfe die E‑Mail-Adresse, zum Beispiel name@beispiel.de.";
      }
    }
    if (zuViel) neu.unterlagen = zuViel;
    if (daten.get("einwilligung") !== "ja") neu.einwilligung = "Bitte stimme der Verarbeitung deiner Angaben zu.";
    return neu;
  }

  function absenden(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (laeuft) return;
    const daten = new FormData(e.currentTarget);
    for (const { id: feld } of unterlagen) {
      daten.delete(feld);
      for (const datei of dateien[feld]) daten.append(feld, datei);
    }
    const neu = findeFehler(daten);
    setEigeneFehler(neu);
    setAntwort(null);
    if (Object.keys(neu).length > 0) {
      requestAnimationFrame(() => fokusAufFehler(formular.current));
      return;
    }
    starte(async () => {
      let ergebnis: FormularStand;
      try {
        ergebnis = await sendeBewerbung(anfang, daten);
      } catch {
        ergebnis = {
          status: "fehler",
          meldung: `Das hat nicht geklappt. Bitte prüfe deine Verbindung und versuch es noch einmal, oder ruf uns an: ${firma.telefon.anzeige}.`,
        };
      }
      starte(() => setAntwort(ergebnis));
    });
  }

  if (fertig) {
    return (
      <div className="formular__erfolg" ref={bestaetigung} role="status" tabIndex={-1}>
        <Zeichen name="haken" groesse="gross" />
        <h3>Deine Bewerbung ist angekommen</h3>
        <p>Wir melden uns bei dir.</p>
        <p>
          <button type="button" className="textlink" onClick={neuBeginnen}>
            Weitere Bewerbung senden
          </button>
        </p>
      </div>
    );
  }

  const kontaktBezug = fehler.kontakt ? `${id}-kontakt-fehler` : `${id}-kontakt-hinweis`;
  let status: ReactNode = null;
  if (anzahlFehler > 0 || (stand.status === "fehler" && stand.meldung)) {
    status = (
      <>
        <Zeichen name="warnung" />
        <span>
          {anzahlFehler === 0
            ? stand.meldung
            : anzahlFehler === 1
              ? "Eine Angabe fehlt noch oder stimmt nicht. Sie ist markiert."
              : `${anzahlFehler} Angaben fehlen noch oder stimmen nicht. Sie sind markiert.`}
        </span>
      </>
    );
  }

  return (
    <form
      className="formular"
      ref={formular}
      action={aktion}
      onSubmit={absenden}
      noValidate={mitSkript}
      data-skript={mitSkript ? "ja" : "nein"}
      aria-labelledby="bewerbung-titel"
    >
      <input type="hidden" name="mit_skript" value={mitSkript ? "1" : "0"} />

      <fieldset
        className="formular__gruppe"
        data-fehler={fehler.stelle ? "true" : undefined}
        aria-describedby={fehler.stelle ? `${id}-stelle-fehler` : undefined}
      >
        <legend>Als was möchtest du dich bewerben?</legend>
        <div className="stellenwahl">
          {auswahl.map((a) => (
            <label className="wahlkachel" key={a.id}>
              <input
                type="radio"
                name="stelle"
                value={a.id}
                required
                defaultChecked={werte.stelle === a.id}
                onChange={() => erledigt("stelle")}
              />
              <span className="wahlkachel__punkt" aria-hidden="true" />
              <span>{a.name}</span>
            </label>
          ))}
        </div>
        <Meldung id={`${id}-stelle-fehler`} text={fehler.stelle} />
      </fieldset>

      <fieldset className="formular__gruppe">
        <legend>Über dich</legend>
        <div className="formular__felder">
          <Feld
            id={`${id}-vorname`}
            name="vorname"
            beschriftung="Vorname"
            pflicht
            vorgabe={werte.vorname}
            fehler={fehler.vorname}
            autoComplete="given-name"
            onEingabe={eingabe}
          />
          <Feld
            id={`${id}-nachname`}
            name="nachname"
            beschriftung="Nachname"
            pflicht
            vorgabe={werte.nachname}
            fehler={fehler.nachname}
            autoComplete="family-name"
            onEingabe={eingabe}
          />
          <Feld
            id={`${id}-telefon`}
            name="telefon"
            beschriftung="Telefon"
            art="tel"
            markiert={Boolean(fehler.kontakt)}
            vorgabe={werte.telefon}
            fehler={fehler.telefon}
            autoComplete="tel"
            beschriebenVon={kontaktBezug}
            onEingabe={eingabe}
          />
          <Feld
            id={`${id}-email`}
            name="email"
            beschriftung="E‑Mail"
            art="email"
            markiert={Boolean(fehler.kontakt)}
            vorgabe={werte.email}
            fehler={fehler.email}
            autoComplete="email"
            beschriebenVon={kontaktBezug}
            onEingabe={eingabe}
          />
          {fehler.kontakt ? (
            <p className="feld__fehler formular__ganz" id={`${id}-kontakt-fehler`}>
              <Zeichen name="warnung" />
              <span>{fehler.kontakt}</span>
            </p>
          ) : (
            <p className="feld__hinweis formular__ganz" id={`${id}-kontakt-hinweis`}>
              Telefon oder E‑Mail, eines von beiden genügt.
            </p>
          )}
          <Feld
            id={`${id}-wohnort`}
            name="wohnort"
            beschriftung="Wohnort"
            vorgabe={werte.wohnort}
            autoComplete="address-level2"
            onEingabe={eingabe}
          />
          <Feld
            id={`${id}-ausbildung`}
            name="ausbildung"
            beschriftung="Ausbildung oder Beruf"
            vorgabe={werte.ausbildung}
            autoComplete="organization-title"
            onEingabe={eingabe}
          />
        </div>
      </fieldset>

      <fieldset className="formular__gruppe">
        <legend>Berufserfahrung</legend>
        <div className="marken-wahl">
          {erfahrungen.map((e) => (
            <label className="wahlmarke" key={e.id}>
              <input type="radio" name="erfahrung" value={e.id} defaultChecked={werte.erfahrung === e.id} />
              <span className="marke">{e.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="formular__gruppe" data-fehler={dateiFehler ? "true" : undefined}>
        <legend>Unterlagen</legend>
        <div className="unterlagen">
          {unterlagen.map((u) => (
            <Unterlage
              key={u.id}
              id={`${id}-${u.id}`}
              feld={u.id}
              name={u.name}
              mehrere={u.mehrere}
              dateien={dateien[u.id]}
              fehlerId={dateiFehler ? `${id}-unterlagen-fehler` : undefined}
              onWahl={dateiWahl}
              onWeg={dateiWeg}
            />
          ))}
        </div>
        <p className="feld__hinweis">PDF, Word oder Foto, zusammen höchstens {MAX_GESAMT_TEXT}.</p>
        <div role="status">
          <Meldung id={`${id}-unterlagen-fehler`} text={dateiFehler} />
        </div>
      </fieldset>

      <Feld
        id={`${id}-nachricht`}
        name="nachricht"
        beschriftung="Möchtest du uns noch etwas sagen?"
        mehrzeilig
        vorgabe={werte.nachricht}
        onEingabe={eingabe}
      />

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
            onChange={() => erledigt("einwilligung")}
          />
          <span className="fliesstext">
            Ich bin einverstanden, dass meine Angaben für meine Bewerbung verarbeitet werden. Mehr dazu in der{" "}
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
        <p className="feld__hinweis">* Pflichtfeld</p>
      </div>
    </form>
  );
}
