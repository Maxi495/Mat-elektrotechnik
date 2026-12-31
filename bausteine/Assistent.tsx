"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { GRENZEN, type Ereignis, type Nachricht } from "@/lib/assistent/grenzen";
import { Zeichen } from "./Zeichen";

/**
 * KI-Assistent: das Gespräch mit dem Assistenten.
 *
 * Eingebaut ist es als eigene Seite (/fragen, Eigenschaft `seite`): eine schmale Spalte in der Mitte.
 * Der Baustein kann es auch als Knopf unten rechts mit Fenster zeigen. Das ist seit 03.12.2026 nirgends
 * mehr eingebaut, weil der Auftraggeber nur die eigene Seite wollte.
 *
 * Die Antwort kommt Stück für Stück von /api/assistent. Gespräch und angefangene Frage überstehen das
 * Neuladen: Sie liegen im Sitzungsspeicher des Browsers, bis der Tab zu ist. Auf dem Server liegt nichts.
 *
 * Ohne Skript gibt es den Assistenten nicht: Die Seite zeigt dann einen Hinweis mit der Telefonnummer.
 */

type Art = "stoerung" | "voll" | "abgelehnt" | "gekuerzt";

const HINWEISE: Record<Art, string> = {
  stoerung: "Das hat gerade nicht geklappt. Bitte versuchen Sie es noch einmal.",
  voll: "Gerade kommen sehr viele Fragen an. Bitte versuchen Sie es in einer Minute noch einmal.",
  abgelehnt:
    "Dazu kann ich nichts sagen. Fragen zu unseren Leistungen, zum Ablauf und zum Betrieb beantworte ich gern.",
  gekuerzt: "Die Antwort wurde an dieser Stelle gekürzt. Fragen Sie gern gezielter nach.",
};

/* ---------------------------------------------------------------- Antworttext */

const VERWEIS = /\[([^\]\n]+)\]\(([^)\s]+)\)/g;

type Block = { art: "absatz"; zeilen: string[] } | { art: "liste"; punkte: string[]; nummern: boolean };

/** Zerlegt eine Antwort in Absätze und einfache Listen. Mehr Form kennt das Fenster nicht. */
function bloecke(text: string): Block[] {
  const ergebnis: Block[] = [];
  for (const teil of text.split(/\n{2,}/)) {
    let absatz: string[] = [];
    let liste: string[] = [];
    let nummern = false;
    const schliesse = () => {
      if (absatz.length > 0) ergebnis.push({ art: "absatz", zeilen: absatz });
      if (liste.length > 0) ergebnis.push({ art: "liste", punkte: liste, nummern });
      absatz = [];
      liste = [];
    };
    for (const zeile of teil.split("\n")) {
      if (!zeile.trim()) continue;
      const punkt = /^\s*(?:[-•*]|(\d+)[.)])\s+(.*)$/.exec(zeile);
      if (punkt) {
        if (absatz.length > 0) schliesse();
        if (liste.length === 0) nummern = Boolean(punkt[1]);
        liste.push(punkt[2]);
      } else {
        if (liste.length > 0) schliesse();
        absatz.push(zeile.trim());
      }
    }
    schliesse();
  }
  return ergebnis;
}

/**
 * Text einer Zeile mit Links. Erlaubt sind nur Pfade dieser Webseite sowie Telefon und E-Mail des Betriebs.
 * Jeder andere Verweis erscheint als schlichter Text, egal was das Modell schreibt.
 */
function mitLinks(text: string, erlaubt: Set<string>, beiLink: () => void): ReactNode[] {
  // Fettdruck und Überschriften sind nicht vorgesehen. Kommen sie doch, bleibt nur der Text.
  const sauber = text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/^#{1,6}\s+/, "");
  const teile: ReactNode[] = [];
  let ende = 0;
  let nr = 0;
  for (const treffer of sauber.matchAll(VERWEIS)) {
    const start = treffer.index ?? 0;
    if (start > ende) teile.push(sauber.slice(ende, start));
    const [ganz, name, ziel] = treffer;
    if (/^\/(?![/\\])/.test(ziel)) {
      teile.push(
        <Link href={ziel} key={nr++} onClick={beiLink}>
          {name}
        </Link>,
      );
    } else if (erlaubt.has(ziel)) {
      teile.push(
        <a href={ziel} key={nr++}>
          {name}
        </a>,
      );
    } else {
      teile.push(name);
    }
    ende = start + ganz.length;
  }
  if (ende < sauber.length) teile.push(sauber.slice(ende));
  return teile;
}

function Antworttext({
  text,
  laeuft = false,
  erlaubt,
  beiLink,
}: {
  text: string;
  laeuft?: boolean;
  erlaubt: Set<string>;
  beiLink: () => void;
}) {
  // Solange die Antwort entsteht, bleibt ein halb angekommener Link unsichtbar, statt als Klammern zu flackern.
  const sichtbar = laeuft ? text.replace(/\[[^\]\n]*$|\[[^\]\n]*\]\([^)\n]*$/, "") : text;
  const liste = bloecke(sichtbar);
  const zeiger = laeuft ? <span className="assistent__zeiger" aria-hidden="true" key="zeiger" /> : null;
  if (liste.length === 0) {
    // Noch kein Wort da: Strom läuft durch die Leitung zum nächsten Knoten.
    return (
      <div className="assistent__wartet">
        <span className="assistent__strom" aria-hidden="true">
          <i />
        </span>
        <span>Ich schaue nach</span>
      </div>
    );
  }
  return (
    <div className="assistent__antwort">
      {liste.map((b, i) => {
        const letzter = i === liste.length - 1;
        if (b.art === "absatz") {
          return (
            <p key={i}>
              {b.zeilen.map((z, n) => (
                <span key={n}>
                  {n > 0 ? <br /> : null}
                  {mitLinks(z, erlaubt, beiLink)}
                </span>
              ))}
              {letzter ? zeiger : null}
            </p>
          );
        }
        const Liste = b.nummern ? "ol" : "ul";
        return (
          <Liste key={i}>
            {b.punkte.map((p, n) => (
              <li key={n}>
                {mitLinks(p, erlaubt, beiLink)}
                {letzter && n === b.punkte.length - 1 ? zeiger : null}
              </li>
            ))}
          </Liste>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- Getippte Beispielfragen */

const RUHIG = "(prefers-reduced-motion: reduce)";
const beobachteRuhe = (melde: () => void) => {
  const abfrage = window.matchMedia(RUHIG);
  abfrage.addEventListener("change", melde);
  return () => abfrage.removeEventListener("change", melde);
};

/**
 * Im leeren Feld tippt sich eine Beispielfrage nach der anderen, bleibt kurz stehen und wird wieder gelöscht.
 * So sieht man, wo man schreibt und was man fragen kann. Ablauf und Zeiten wie beim Assistenten auf der
 * Startseite von webgipfel.com (gewünscht am 03.12.2026). Reiner Schmuck: Die Fragen lassen sich nicht
 * absenden, Vorleseprogramme überspringen sie. Der Baustein steht nur da, solange getippt werden soll,
 * und beginnt deshalb jedes Mal von vorn.
 */
function Tippfrage({ fragen }: { fragen: string[] }) {
  const [text, setText] = useState("");
  const [tippt, setTippt] = useState(false);

  useEffect(() => {
    let nr = 0;
    let stand = 0;
    let vor = true;
    let zeit: ReturnType<typeof setTimeout>;
    const schritt = () => {
      const frage = fragen[nr];
      let pause: number;
      if (vor) {
        stand++;
        if (stand < frage.length) {
          pause = 34 + Math.random() * 56; // unregelmäßig wie von Hand
        } else {
          vor = false;
          pause = 2200; // die fertige Frage bleibt kurz stehen
        }
      } else {
        stand--;
        if (stand > 0) {
          pause = 20;
        } else {
          vor = true;
          nr = (nr + 1) % fragen.length;
          pause = 600;
        }
      }
      setText(frage.slice(0, stand));
      setTippt(pause < 200); // die Schreibmarke blinkt nur in den Pausen
      zeit = setTimeout(schritt, pause);
    };
    zeit = setTimeout(schritt, 700);
    return () => clearTimeout(zeit);
  }, [fragen]);

  return (
    <span className="assistent__tippfrage" data-tippt={tippt ? "" : undefined} aria-hidden="true">
      {text}
    </span>
  );
}

/* ---------------------------------------------------------------- Merken über das Neuladen hinweg */

/**
 * Gespräch und angefangene Frage bleiben beim Neuladen der Seite erhalten (gewünscht am 03.12.2026).
 * Sie liegen im Sitzungsspeicher des Browsers: nur auf dem Gerät und nur, bis der Tab geschlossen wird
 * oder ein neues Gespräch beginnt. Auf dem Server liegt nichts.
 */
const SPEICHER = "mat-assistent";

type Stand = { verlauf: Nachricht[]; eingabe: string };
const LEER: Stand = { verlauf: [], eingabe: "" };

function liesSpeicher(): Stand {
  try {
    const roh: unknown = JSON.parse(sessionStorage.getItem(SPEICHER) ?? "null");
    if (typeof roh !== "object" || roh === null) return LEER;
    const { verlauf, eingabe } = roh as Record<string, unknown>;
    const liste: Nachricht[] = [];
    if (Array.isArray(verlauf)) {
      for (const [i, n] of verlauf.slice(0, GRENZEN.nachrichten).entries()) {
        const rolle = i % 2 === 0 ? "nutzer" : "assistent";
        if (typeof n !== "object" || n === null || n.rolle !== rolle || typeof n.text !== "string" || !n.text.trim()) break;
        liste.push({ rolle, text: n.text.slice(0, GRENZEN.antwortZeichen) });
      }
    }
    let text = typeof eingabe === "string" ? eingabe.slice(0, GRENZEN.frageZeichen) : "";
    // Wurde mitten in einer Antwort neu geladen, steht die letzte Frage ohne Antwort da: Sie kommt zurück ins Feld.
    if (liste.length % 2 === 1) {
      const offene = liste.pop();
      if (!text && offene) text = offene.text.slice(0, GRENZEN.frageZeichen);
    }
    return { verlauf: liste, eingabe: text };
  } catch {
    return LEER;
  }
}

function schreibeSpeicher(stand: Stand) {
  try {
    if (stand.verlauf.length === 0 && !stand.eingabe) sessionStorage.removeItem(SPEICHER);
    else sessionStorage.setItem(SPEICHER, JSON.stringify(stand));
  } catch {
    // Speicher gesperrt oder voll: Dann bleibt das Gespräch eben nur bis zum Neuladen.
  }
}

const nieMelden = () => () => {};

/* ---------------------------------------------------------------- Fenster */

const SCHMAL = "(max-width: 639px)";
const beobachteBreite = (melde: () => void) => {
  const abfrage = window.matchMedia(SCHMAL);
  abfrage.addEventListener("change", melde);
  return () => abfrage.removeEventListener("change", melde);
};

interface Angaben {
  /** true: das Gespräch als eigene Seite (/fragen), ohne Knopf und Fenster. */
  seite?: boolean;
  firmenname: string;
  telefon: { anzeige: string; href: string };
  email: string;
  /** Fragen zum Antippen je Seite. Der Eintrag "*" gilt für alle übrigen Seiten. */
  vorschlaege: Record<string, string[]>;
  /** Beispielfragen, die sich im leeren Feld von selbst tippen. Ohne Angabe steht dort nur der feste Hinweis. */
  tippfragen?: string[];
}

/**
 * Die Seite kommt fertig vom Server, ohne Gespräch. Erst im Browser ist bekannt, ob eines gemerkt ist:
 * Dann beginnt das Gespräch neu mit dem gemerkten Stand.
 */
export function Assistent(angaben: Angaben) {
  const imBrowser = useSyncExternalStore(
    nieMelden,
    () => true,
    () => false,
  );
  return (
    <Gespraech
      key={imBrowser ? "browser" : "server"}
      bereit={imBrowser}
      start={imBrowser ? liesSpeicher() : LEER}
      {...angaben}
    />
  );
}

function Gespraech({
  firmenname,
  telefon,
  email,
  vorschlaege,
  tippfragen,
  seite = false,
  bereit,
  start,
}: Angaben & { bereit: boolean; start: Stand }) {
  const pfad = usePathname();
  const id = useId();
  const [offen, setOffen] = useState(false);
  const [verlauf, setVerlauf] = useState<Nachricht[]>(start.verlauf);
  /** Die Antwort, die gerade entsteht. null heißt: Es läuft nichts. */
  const [laufend, setLaufend] = useState<string | null>(null);
  /** Eine Frage, auf die keine Antwort kam. Sie bleibt stehen, bis man es noch einmal versucht. */
  const [offeneFrage, setOffeneFrage] = useState<string | null>(null);
  const [hinweis, setHinweis] = useState<Art | null>(null);
  const [eingabe, setEingabe] = useState(start.eingabe);
  /** Der Zeiger steht im Feld: Dann tippt sich keine Beispielfrage mehr. */
  const [imFeld, setImFeld] = useState(false);
  const ruhig = useSyncExternalStore(
    beobachteRuhe,
    () => window.matchMedia(RUHIG).matches,
    () => true,
  );

  /** Am Handy füllt das Fenster den Bildschirm. */
  const schmal = useSyncExternalStore(
    beobachteBreite,
    () => window.matchMedia(SCHMAL).matches,
    () => false,
  );
  const blatt = !seite && schmal;

  const fenster = useRef<HTMLElement>(null);
  /** Ende des Gesprächs auf der eigenen Seite: Dorthin rollt die Seite, wenn Neues dazukommt. */
  const ende = useRef<HTMLSpanElement>(null);
  const knopf = useRef<HTMLButtonElement>(null);
  const feld = useRef<HTMLTextAreaElement>(null);
  const liste = useRef<HTMLDivElement>(null);
  const abbruch = useRef<AbortController | null>(null);
  /** Der Verlauf folgt neuen Zeilen nur, solange man nicht selbst nach oben gescrollt hat. */
  const haftet = useRef(true);
  const warOffen = useRef(false);

  const beschaeftigt = laufend !== null;
  const amEnde = verlauf.length + 1 > GRENZEN.nachrichten;
  const erlaubt = new Set([telefon.href, `mailto:${email}`]);

  // Am Handy liegt das Fenster über der ganzen Seite: Nach einem Seitenwechsel ist es zu.
  const [letzterPfad, setLetzterPfad] = useState(pfad);
  if (pfad !== letzterPfad) {
    setLetzterPfad(pfad);
    if (blatt) setOffen(false);
  }

  const fragen =
    vorschlaege[pfad] ?? (pfad.startsWith("/karriere") ? vorschlaege["/karriere"] : undefined) ?? vorschlaege["*"] ?? [];

  // Öffnen: Fokus ins Fenster. Schließen: zurück zum Knopf.
  useEffect(() => {
    if (seite) return;
    if (offen) {
      warOffen.current = true;
      // Am Handy würde der Fokus im Feld sofort die Tastatur über die Vorschläge schieben.
      (blatt ? fenster.current : feld.current)?.focus({ preventScroll: true });
    } else if (warOffen.current) {
      warOffen.current = false;
      knopf.current?.focus({ preventScroll: true });
    }
    // Nur beim Öffnen und Schließen, nicht wenn sich währenddessen die Fensterbreite ändert.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offen]);

  // Am Handy: Seite dahinter sperren und das Fenster an den sichtbaren Bereich über der Tastatur binden.
  useEffect(() => {
    if (!offen || !blatt) return;
    const wurzel = document.documentElement;
    const hinten = document.querySelectorAll<HTMLElement>("header.kopf, .handymenue, main, footer, .handyleiste");
    wurzel.dataset.assistent = "blatt";
    hinten.forEach((el) => el.setAttribute("inert", ""));

    const sicht = window.visualViewport;
    const masse = () => {
      if (!sicht || !fenster.current) return;
      fenster.current.style.setProperty("--sicht-hoehe", `${Math.round(sicht.height)}px`);
      fenster.current.style.setProperty("--sicht-oben", `${Math.round(sicht.offsetTop)}px`);
    };
    masse();
    sicht?.addEventListener("resize", masse);
    sicht?.addEventListener("scroll", masse);
    return () => {
      sicht?.removeEventListener("resize", masse);
      sicht?.removeEventListener("scroll", masse);
      delete wurzel.dataset.assistent;
      hinten.forEach((el) => el.removeAttribute("inert"));
    };
  }, [offen, blatt]);

  // Neue Zeilen im Blick halten.
  useEffect(() => {
    if (seite) {
      // Eigene Seite: Die ganze Seite rollt mit, solange das Ende des Gesprächs in der Nähe ist.
      const marke = ende.current;
      if (!marke || verlauf.length + (laufend === null ? 0 : 1) + (offeneFrage === null ? 0 : 1) === 0) return;
      if (haftet.current || marke.getBoundingClientRect().top < window.innerHeight + 160) {
        haftet.current = false;
        marke.scrollIntoView({ block: "end" });
      }
      return;
    }
    const el = liste.current;
    if (el && haftet.current) el.scrollTop = el.scrollHeight;
  }, [seite, verlauf, laufend, hinweis, offeneFrage, offen]);

  // Beim Verlassen der Seite läuft keine Anfrage weiter.
  useEffect(() => () => abbruch.current?.abort(), []);

  // Gespräch und angefangene Frage merken, damit sie ein Neuladen überstehen.
  useEffect(() => {
    if (bereit) schreibeSpeicher({ verlauf, eingabe });
  }, [bereit, verlauf, eingabe]);

  // Eine gemerkte, längere Frage braucht nach dem Laden die passende Höhe des Felds.
  useEffect(() => {
    const el = feld.current;
    if (!el || !el.value) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, 132)}px`;
  }, []);

  const passeFeldAn = () => {
    const el = feld.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, 132)}px`;
  };

  /**
   * Der Fokus bleibt im Fenster, auch wenn der Auslöser verschwindet (ein Vorschlag, "Noch einmal versuchen",
   * der Knopf zum Anhalten). Am Rechner steht er im Feld. Am Handy geht er ans Fenster selbst:
   * So fährt die Tastatur ein und die Antwort hat Platz.
   */
  const haltFokus = () => {
    requestAnimationFrame(() => {
      passeFeldAn();
      // Eigene Seite am Handy: Tastatur einfahren, damit die Antwort Platz hat.
      if (seite && schmal) feld.current?.blur();
      else (blatt ? fenster.current : feld.current)?.focus({ preventScroll: true });
    });
  };

  async function frage(roh: string) {
    const text = roh.trim().slice(0, GRENZEN.frageZeichen);
    if (!text || beschaeftigt || amEnde) return;

    const bisher = verlauf;
    const mitFrage: Nachricht[] = [...bisher, { rolle: "nutzer", text }];
    setVerlauf(mitFrage);
    setOffeneFrage(null);
    setHinweis(null);
    setEingabe("");
    setLaufend("");
    haftet.current = true;
    haltFokus();

    const halt = new AbortController();
    abbruch.current = halt;
    let antwort = "";

    /** Die Frage blieb ohne Antwort: Sie steht weiter da, zählt aber nicht zum Verlauf für die nächste Frage. */
    const ohneAntwort = (art: Art) => {
      setVerlauf(bisher);
      setOffeneFrage(text);
      setHinweis(art);
    };

    try {
      const erwiderung = await fetch("/api/assistent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verlauf: mitFrage, seite: pfad }),
        signal: halt.signal,
      });
      if (!erwiderung.ok || !erwiderung.body) {
        ohneAntwort(erwiderung.status === 429 ? "voll" : "stoerung");
        return;
      }

      const leser = erwiderung.body.getReader();
      const dekodierer = new TextDecoder();
      let rest = "";
      let schluss: Ereignis | null = null;
      for (;;) {
        const { value, done } = await leser.read();
        if (done) break;
        rest += dekodierer.decode(value, { stream: true });
        let umbruch: number;
        while ((umbruch = rest.indexOf("\n")) >= 0) {
          const zeile = rest.slice(0, umbruch);
          rest = rest.slice(umbruch + 1);
          if (!zeile) continue;
          const ereignis = JSON.parse(zeile) as Ereignis;
          if (ereignis.a === "text") {
            antwort += ereignis.t;
            setLaufend(antwort);
          } else {
            schluss = ereignis;
          }
        }
      }

      const fertig = schluss as Ereignis | null;
      if (fertig?.a === "ende" && fertig.grund !== "abgelehnt" && antwort.trim()) {
        setVerlauf([...mitFrage, { rolle: "assistent", text: antwort.trim().slice(0, GRENZEN.antwortZeichen) }]);
        if (fertig.grund === "gekuerzt") setHinweis("gekuerzt");
      } else if (fertig?.a === "ende" && fertig.grund === "abgelehnt") {
        // Was bis dahin ankam, gilt nicht und verschwindet.
        ohneAntwort("abgelehnt");
      } else {
        ohneAntwort(fertig?.a === "fehler" && fertig.art === "voll" ? "voll" : "stoerung");
      }
    } catch {
      if (halt.signal.aborted) {
        // Selbst angehalten: Was schon da ist, bleibt stehen. War noch nichts da, kommt die Frage zurück ins Feld.
        if (antwort.trim()) {
          setVerlauf([...mitFrage, { rolle: "assistent", text: antwort.trim().slice(0, GRENZEN.antwortZeichen) }]);
        } else {
          setVerlauf(bisher);
          setEingabe(text);
        }
        haltFokus();
      } else {
        ohneAntwort("stoerung");
      }
    } finally {
      if (abbruch.current === halt) abbruch.current = null;
      setLaufend(null);
    }
  }

  const neuesGespraech = () => {
    abbruch.current?.abort();
    setVerlauf([]);
    setOffeneFrage(null);
    setHinweis(null);
    setEingabe("");
    haftet.current = true;
    requestAnimationFrame(() => {
      passeFeldAn();
      feld.current?.focus({ preventScroll: true });
    });
  };

  const absenden = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (beschaeftigt) abbruch.current?.abort();
    else void frage(eingabe);
  };

  const taste = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!beschaeftigt) void frage(eingabe);
    }
  };

  /** Ein Link im Gespräch führt auf eine Seite: Am Handy gibt das Fenster sie frei. */
  const beiLink = () => {
    if (blatt) setOffen(false);
  };

  const leer = verlauf.length === 0 && !beschaeftigt && offeneFrage === null;
  // Beispielfragen tippen sich nur auf der eigenen Seite, im leeren Gespräch, im leeren Feld und ohne Fokus.
  // Wer weniger Bewegung eingestellt hat, sieht den festen Hinweis.
  const tipptVor = seite && bereit && leer && !eingabe && !imFeld && !ruhig && (tippfragen?.length ?? 0) > 0;

  const hinweisZurKi = (
    <p className="assistent__klein">
      Meine Antworten können Fehler enthalten. Ihre Eingaben gehen zur Beantwortung an den KI-Dienst
      Anthropic. Mehr dazu im{" "}
      <Link href="/datenschutz" onClick={beiLink}>
        Datenschutz
      </Link>
      .
    </p>
  );

  const vorschlagsliste = (
    <>
      {leer && fragen.length > 0 ? (
        <ul className="assistent__vorschlaege" aria-label="Häufige Fragen">
          {fragen.map((f) => (
            <li key={f}>
              <button type="button" onClick={() => void frage(f)}>
                <span>{f}</span>
                <Zeichen name="pfeil" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );

  const nachrichten = (
    <>
      {verlauf.map((n, i) =>
        n.rolle === "nutzer" ? (
          <p className="assistent__frage" key={i}>
            <span className="nur-vorlesen">Ihre Frage: </span>
            {n.text}
          </p>
        ) : (
          <Antworttext text={n.text} erlaubt={erlaubt} beiLink={beiLink} key={i} />
        ),
      )}

      {offeneFrage !== null ? (
        <p className="assistent__frage">
          <span className="nur-vorlesen">Ihre Frage: </span>
          {offeneFrage}
        </p>
      ) : null}

      {beschaeftigt ? <Antworttext text={laufend} laeuft erlaubt={erlaubt} beiLink={beiLink} /> : null}

      {hinweis ? (
        <div className="assistent__hinweis" data-art={hinweis}>
          <p>
            {hinweis === "stoerung" || hinweis === "voll" ? <Zeichen name="warnung" /> : null}
            <span>
              {HINWEISE[hinweis]}
              {hinweis === "stoerung" ? (
                <>
                  {" "}
                  Oder rufen Sie an: <a href={telefon.href}>{telefon.anzeige}</a>.
                </>
              ) : null}
            </span>
          </p>
          {offeneFrage !== null && hinweis !== "abgelehnt" ? (
            <button type="button" className="assistent__nochmal" onClick={() => void frage(offeneFrage)}>
              Noch einmal versuchen
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );

  const eingabeTeil = (
    <>
      {amEnde ? (
        <div className="assistent__schluss">
          <p>Für weitere Fragen beginnen Sie bitte ein neues Gespräch.</p>
          <button type="button" className="assistent__nochmal" onClick={neuesGespraech}>
            Neues Gespräch
          </button>
        </div>
      ) : (
        <form className="assistent__eingabe" onSubmit={absenden}>
          <label className="nur-vorlesen" htmlFor={`${id}-feld`}>
            Ihre Frage
          </label>
          <div className="assistent__feldrahmen">
            <textarea
              id={`${id}-feld`}
              className="assistent__feld"
              ref={feld}
              rows={1}
              value={eingabe}
              maxLength={GRENZEN.frageZeichen}
              // Wie beim Assistenten auf webgipfel.com: erst die Aufforderung, nach der ersten Frage "Weitere Frage".
              // Solange sich eine Beispielfrage tippt, bleibt das Feld selbst leer.
              placeholder={tipptVor ? "" : leer ? "Ihre Frage eintippen …" : "Weitere Frage eintippen …"}
              enterKeyHint="send"
              autoComplete="off"
              aria-describedby={eingabe.length >= GRENZEN.frageZeichen ? `${id}-grenze` : undefined}
              onChange={(e) => {
                setEingabe(e.target.value);
                passeFeldAn();
              }}
              onKeyDown={taste}
              onFocus={() => setImFeld(true)}
              onBlur={() => setImFeld(false)}
            />
            {tipptVor && tippfragen ? <Tippfrage fragen={tippfragen} /> : null}
          </div>
          <button
            type="submit"
            className="assistent__senden"
            data-haelt={beschaeftigt ? "" : undefined}
            disabled={!beschaeftigt && eingabe.trim().length === 0}
            aria-label={beschaeftigt ? "Antwort anhalten" : "Frage senden"}
          >
            <Zeichen name={beschaeftigt ? "stopp" : "pfeil"} />
          </button>
          {eingabe.length >= GRENZEN.frageZeichen ? (
            <p className="assistent__grenze" id={`${id}-grenze`}>
              Höchstens {GRENZEN.frageZeichen} Zeichen je Frage.
            </p>
          ) : null}
        </form>
      )}
    </>
  );

  // Eigene Seite: das Gespräch ohne Knopf und Fenster, in der Mitte der Seite.
  if (seite) {
    return (
      <div className="gespraech" data-leer={leer ? "" : undefined} data-bereit={bereit ? "" : undefined}>
        {/*
          Seit 04.12.2026 ohne Satz darunter (Wunsch des Auftraggebers), dafür mit einem Zeichen über der Frage:
          ein Blitz mit zwei Lötpunkten in einem Kreis, um den ein Ring kreist wie Strom in der Leitung
          (gewählt aus drei Entwürfen: "Strom-Ring"). Die Bewegung steht in stil/assistent.css.
        */}
        <header className="gespraech__kopf">
          <span className="gespraech__zeichen" aria-hidden="true">
            <span className="gespraech__ring" />
            <svg viewBox="0 0 32 32" focusable="false">
              <path className="gespraech__blitz" d="M18.8 4.2 9.8 17.6h6.8L13.2 27.8" pathLength={1} />
              <circle className="gespraech__punkt" cx="18.8" cy="4.2" r="1.9" />
              <circle className="gespraech__punkt" cx="13.2" cy="27.8" r="1.9" />
            </svg>
          </span>
          <h1>Was möchten Sie wissen?</h1>
        </header>

        <div className="assistent__verlauf" role="log" aria-live="polite" aria-busy={beschaeftigt} aria-label="Gespräch">
          {vorschlagsliste}
          {nachrichten}
          <span className="gespraech__ende" ref={ende} aria-hidden="true" />
        </div>

        <div className="gespraech__unten">
          {eingabeTeil}
          {/* Das Gespräch übersteht das Neuladen. Deshalb braucht es einen eigenen Weg, von vorn zu beginnen. */}
          {leer || amEnde ? null : (
            <button type="button" className="gespraech__neu" onClick={neuesGespraech}>
              Neues Gespräch
            </button>
          )}
          {/* Hinweis auf die KI und Rechtslinks (31.12.2026): Die Fußzeile ist auf dieser Seite ausgeblendet. */}
          <p className="gespraech__recht">
            Hier antwortet eine KI. Antworten können Fehler enthalten, Ihre Eingaben gehen an den Dienst Anthropic.{" "}
            <Link href="/datenschutz">Datenschutz</Link> <Link href="/impressum">Impressum</Link>
          </p>
        </div>
        <noscript>
          <p className="gespraech__ohne">
            Der Assistent braucht JavaScript. Rufen Sie uns gern an: <a href={telefon.href}>{telefon.anzeige}</a>.
          </p>
        </noscript>
      </div>
    );
  }

  // Auf der eigenen Seite des Assistenten braucht es Knopf und Fenster nicht.
  if (pfad === "/fragen") return null;

  return (
    <div className="assistent">
      <button
        type="button"
        className="assistent__knopf"
        ref={knopf}
        hidden={offen}
        aria-haspopup="dialog"
        aria-expanded={offen}
        aria-controls={`${id}-fenster`}
        onClick={() => setOffen(true)}
      >
        <Zeichen name="sprechblase" />
        <span className="assistent__knopftext">Assistent fragen</span>
      </button>

      {offen ? (
        <section
          className="assistent__fenster"
          id={`${id}-fenster`}
          ref={fenster}
          role="dialog"
          aria-modal={blatt ? true : undefined}
          aria-labelledby={`${id}-titel`}
          aria-describedby={`${id}-art`}
          tabIndex={-1}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              setOffen(false);
            }
          }}
        >
          <header className="assistent__kopf">
            <div>
              <h2 id={`${id}-titel`}>Was möchten Sie wissen?</h2>
              <p className="assistent__art" id={`${id}-art`}>
                KI-Assistent von {firmenname}
              </p>
            </div>
            <button type="button" className="assistent__zu" aria-label="Assistent schließen" onClick={() => setOffen(false)}>
              <Zeichen name="kreuz" />
            </button>
          </header>

          <div
            className="assistent__verlauf"
            ref={liste}
            role="log"
            aria-live="polite"
            aria-busy={beschaeftigt}
            aria-label="Gespräch"
            tabIndex={0}
            onScroll={(e) => {
              const el = e.currentTarget;
              haftet.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
            }}
          >
            <div className="assistent__antwort">
              <p>
                Ich bin ein KI-Assistent und beantworte Fragen zu den Leistungen, zum Ablauf und zum Betrieb von{" "}
                {firmenname}. Preise und Termine klärt das Team mit Ihnen persönlich.
              </p>
              {hinweisZurKi}
            </div>

            {vorschlagsliste}
            {nachrichten}
          </div>

          {eingabeTeil}
        </section>
      ) : null}
    </div>
  );
}
