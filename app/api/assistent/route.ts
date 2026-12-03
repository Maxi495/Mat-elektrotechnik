import Anthropic from "@anthropic-ai/sdk";

import { frageErlaubt } from "@/lib/assistent/bremse";
import { GRENZEN, type Ereignis, type Nachricht } from "@/lib/assistent/grenzen";
import { assistentAktiv, assistentTestmodus } from "@/lib/assistent/schalter";
import { seitenName, systemText } from "@/lib/assistent/wissen";

/**
 * Schnittstelle des KI-Assistenten: nimmt den Gesprächsverlauf an und schickt die Antwort Stück für Stück zurück.
 *
 * - Der Schlüssel der Claude Console liegt nur auf dem Server (ANTHROPIC_API_KEY). Der Browser sieht ihn nie.
 * - Auftrag und Wissen stehen in lib/assistent/wissen.ts und gehen bei jeder Frage unverändert mit.
 *   Anthropic hält diesen Teil fünf Minuten im Zwischenspeicher, Folgefragen kosten dann nur einen Bruchteil.
 * - Gespeichert wird hier nichts. Ins Protokoll kommen nur Zahlen zum Verbrauch, nie Fragen oder Antworten.
 * - Gegen Missbrauch: nur Aufrufe von der eigenen Seite, kurze Fragen, begrenzte Gesprächslänge und eine
 *   Bremse je Absender (lib/assistent/bremse.ts). Die harte Kostengrenze setzt man in der Claude Console.
 */

export const maxDuration = 60;

/**
 * Modell für die Antworten: Claude Haiku 5.5, das schnelle und günstige Modell. So entschieden am 03.12.2026.
 * Wer das Modell wechselt, prüft unten die Einstellungen der Anfrage für das neue Modell (README, "KI-Assistent").
 */
const MODELL = "claude-haiku-5-5";

/**
 * Obergrenze für eine Antwort. Das Modell denkt vor dem Schreiben nach, und auch das zählt mit.
 * Die Antworten selbst sollen kurz sein, das regelt der Auftrag.
 */
const HOECHSTENS_TOKEN = 8192;

let client: Anthropic | null = null;
function anthropic(): Anthropic {
  // Feste Adresse: Der Schlüssel geht nur an Anthropic, auch wenn in der Umgebung eine andere Adresse steht.
  client ??= new Anthropic({ baseURL: "https://api.anthropic.com", maxRetries: 1, timeout: 45_000 });
  return client;
}

const kodierer = new TextEncoder();
const alsZeile = (e: Ereignis) => kodierer.encode(`${JSON.stringify(e)}\n`);
const stromKopf = {
  "Content-Type": "application/x-ndjson; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Accel-Buffering": "no",
};

const absage = (status: number, grund: string) =>
  Response.json({ fehler: grund }, { status, headers: { "Cache-Control": "no-store" } });

/** Prüft den Verlauf aus dem Browser: abwechselnd Frage und Antwort, am Ende eine Frage, alles in den Grenzen. */
function pruefeVerlauf(roh: unknown): Nachricht[] | null {
  if (!Array.isArray(roh) || roh.length === 0 || roh.length > GRENZEN.nachrichten) return null;
  if (roh.length % 2 === 0) return null;
  const verlauf: Nachricht[] = [];
  let gesamt = 0;
  for (const [i, eintrag] of roh.entries()) {
    if (typeof eintrag !== "object" || eintrag === null) return null;
    const { rolle, text } = eintrag as Record<string, unknown>;
    const erwartet = i % 2 === 0 ? "nutzer" : "assistent";
    if (rolle !== erwartet || typeof text !== "string") return null;
    const sauber = text.trim();
    const grenze = rolle === "nutzer" ? GRENZEN.frageZeichen : GRENZEN.antwortZeichen;
    if (sauber.length === 0 || sauber.length > grenze) return null;
    gesamt += sauber.length;
    verlauf.push({ rolle: erwartet, text: sauber });
  }
  return gesamt > GRENZEN.gesamtZeichen ? null : verlauf;
}

/** Nur die eigene Seite darf fragen. Browser schicken bei POST die Herkunft mit. */
function vonEigenerSeite(anfrage: Request): boolean {
  const art = anfrage.headers.get("sec-fetch-site");
  if (art && art !== "same-origin") return false;
  const herkunft = anfrage.headers.get("origin");
  if (!herkunft) return true;
  try {
    return new URL(herkunft).host === anfrage.headers.get("host");
  } catch {
    return false;
  }
}

export async function POST(anfrage: Request): Promise<Response> {
  if (!assistentAktiv) return absage(404, "aus");
  if (!vonEigenerSeite(anfrage)) return absage(403, "herkunft");

  const laenge = Number(anfrage.headers.get("content-length") ?? 0);
  if (laenge > 64_000) return absage(413, "zu-lang");

  let koerper: unknown;
  try {
    koerper = await anfrage.json();
  } catch {
    return absage(400, "form");
  }
  const { verlauf: roh, seite, wissen } = (koerper ?? {}) as Record<string, unknown>;

  // Testmodus: {"wissen": true} zeigt den Text, den der Assistent bei jeder Frage mitbekommt, zum Gegenlesen.
  if (assistentTestmodus && wissen === true) {
    return new Response(systemText, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  const verlauf = pruefeVerlauf(roh);
  if (!verlauf) return absage(400, "form");

  const absender =
    anfrage.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    anfrage.headers.get("x-real-ip") ||
    "unbekannt";
  if (!frageErlaubt(absender)) return absage(429, "voll");

  if (assistentTestmodus) return probeAntwort(verlauf[verlauf.length - 1].text);

  const nachrichten: Anthropic.MessageParam[] = verlauf.map((n) => ({
    role: n.rolle === "nutzer" ? "user" : "assistant",
    content: n.text,
  }));
  // Auf welcher Seite der Besucher gerade ist, sagt der Betreiber dem Modell, nicht der Besucher:
  // als eigene Nachricht nach der Frage. Der Name kommt aus der eigenen Liste, nie aus dem Browser.
  const ort = seitenName(seite);
  if (ort) {
    nachrichten.push({ role: "system", content: `Der Besucher hat gerade diese Seite der Webseite offen: ${ort}.` });
  }

  // Hält der Besucher an oder verlässt er die Seite, bricht auch die Anfrage bei Anthropic ab.
  let abbruch: (() => void) | null = null;

  const strom = new ReadableStream<Uint8Array>({
    async start(steuerung) {
      const sende = (e: Ereignis) => {
        try {
          steuerung.enqueue(alsZeile(e));
        } catch {
          // Der Besucher hat das Fenster schon geschlossen.
        }
      };
      try {
        const antwort = anthropic().messages.stream(
          {
            model: MODELL,
            max_tokens: HOECHSTENS_TOKEN,
            // Hohe Sorgfalt: Bei diesem Modell hält sie die Regeln des Auftrags am zuverlässigsten ein
            // (nichts erfinden, keine Preise, keine Anleitung). Kommt die Antwort zu langsam: "medium".
            output_config: { effort: "high" },
            // Auftrag und Wissen sind bei jeder Frage gleich: Marke für den Zwischenspeicher am Ende des Blocks.
            system: [{ type: "text", text: systemText, cache_control: { type: "ephemeral" } }],
            messages: nachrichten,
          },
          { signal: anfrage.signal },
        );
        abbruch = () => antwort.abort();
        antwort.on("text", (stueck: string) => sende({ a: "text", t: stueck }));
        const fertig = await antwort.finalMessage();

        const v = fertig.usage;
        console.info(
          "[assistent]",
          JSON.stringify({
            modell: fertig.model,
            ende: fertig.stop_reason,
            eingabe: v.input_tokens,
            ausSpeicher: v.cache_read_input_tokens,
            inSpeicher: v.cache_creation_input_tokens,
            ausgabe: v.output_tokens,
          }),
        );

        if (fertig.stop_reason === "refusal") {
          // Die Sicherheitsprüfung des Modells hat abgelehnt. Für dieses Modell gibt es kein Ersatzmodell
          // auf dem Server: Der Besucher bekommt einen ruhigen Hinweis und kann anders fragen.
          sende({ a: "ende", grund: "abgelehnt" });
        } else if (fertig.stop_reason === "max_tokens") {
          sende({ a: "ende", grund: "gekuerzt" });
        } else {
          sende({ a: "ende", grund: "fertig" });
        }
      } catch (fehler) {
        if (fehler instanceof Anthropic.APIUserAbortError || anfrage.signal.aborted) {
          // Der Besucher hat angehalten oder die Seite verlassen.
        } else if (fehler instanceof Anthropic.RateLimitError) {
          console.warn("[assistent] Anthropic meldet 429: Limit oder Ausgabengrenze erreicht.");
          sende({ a: "fehler", art: "voll" });
        } else if (fehler instanceof Anthropic.AuthenticationError) {
          console.error("[assistent] Der Schlüssel ANTHROPIC_API_KEY wird nicht angenommen.");
          sende({ a: "fehler", art: "stoerung" });
        } else if (fehler instanceof Anthropic.BadRequestError) {
          console.error(`[assistent] Anfrage abgewiesen (400): ${fehler.message}`);
          sende({ a: "fehler", art: "stoerung" });
        } else if (fehler instanceof Anthropic.APIConnectionError) {
          console.error("[assistent] Keine Verbindung zu Anthropic oder Zeit überschritten.");
          sende({ a: "fehler", art: "stoerung" });
        } else if (fehler instanceof Anthropic.APIError) {
          console.error(`[assistent] Anthropic meldet ${fehler.status}: ${fehler.message}`);
          sende({ a: "fehler", art: "stoerung" });
        } else {
          console.error("[assistent] Unerwarteter Fehler:", fehler);
          sende({ a: "fehler", art: "stoerung" });
        }
      } finally {
        try {
          steuerung.close();
        } catch {
          // schon geschlossen
        }
      }
    },
    cancel() {
      abbruch?.();
    },
  });

  return new Response(strom, { headers: stromKopf });
}

/* ---------------------------------------------------------------- Testmodus */

const warte = (ms: number) => new Promise((fertig) => setTimeout(fertig, ms));

/**
 * Feste Probe-Antwort ohne Schlüssel und ohne Kosten, um die Oberfläche zu prüfen.
 * Die Wörter "ablehnen", "störung", "voll" und "lang" in der Frage lösen die jeweiligen Zustände aus.
 */
function probeAntwort(frage: string): Response {
  const klein = frage.toLowerCase();
  const text = klein.includes("lang")
    ? "Testmodus, lange Antwort.\n\nDas gehört zum Beispiel dazu:\n- Erster Punkt der Liste\n- Zweiter Punkt mit einem Verweis auf [Wallbox & E-Mobilität](/leistungen/wallbox)\n- Dritter Punkt\n\nZum Schluss ein zweiter Absatz, damit das Fenster scrollen muss. ".repeat(3)
    : "Testmodus: Hier stünde die Antwort der KI. Mehr dazu steht auf [Leistungen](/leistungen). Für Ihr Vorhaben können Sie eine [Anfrage stellen](/anfrage) oder anrufen: [089 23750352](tel:+498923750352).";
  let abgebrochen = false;
  const strom = new ReadableStream<Uint8Array>({
    async start(steuerung) {
      const sende = (e: Ereignis) => {
        if (!abgebrochen) steuerung.enqueue(alsZeile(e));
      };
      await warte(700);
      if (klein.includes("störung")) {
        sende({ a: "fehler", art: "stoerung" });
      } else if (klein.includes("voll")) {
        sende({ a: "fehler", art: "voll" });
      } else {
        for (const stueck of text.match(/\S+\s*/g) ?? []) {
          if (abgebrochen) return;
          sende({ a: "text", t: stueck });
          await warte(35);
        }
        sende({ a: "ende", grund: klein.includes("ablehnen") ? "abgelehnt" : "fertig" });
      }
      if (!abgebrochen) steuerung.close();
    },
    cancel() {
      abgebrochen = true;
    },
  });
  return new Response(strom, { headers: stromKopf });
}
