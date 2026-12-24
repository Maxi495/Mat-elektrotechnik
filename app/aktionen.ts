"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { anfrageGruppen, gruppenMitFirma, rueckrufzeiten } from "@/daten/anfrage";
import { firma } from "@/daten/firma";
import { leistungen } from "@/daten/leistungen";
import { stellen } from "@/daten/stellen";

/**
 * Versand von Anfrage und Bewerbung (Informationsarchitektur.md, Abschnitt 10).
 *
 * Verschickt wird über Resend. Die Angaben kommen ausschließlich aus Umgebungsvariablen,
 * mit denselben Namen wie bei webgipfel:
 *   RESEND_API_KEY        Schlüssel von Resend, Berechtigung "Sending access"
 *   CONTACT_FROM          Absenderadresse. onboarding@resend.dev liefert nur an die Adresse des Resend-Kontos,
 *                         jede andere Adresse braucht eine bei Resend bestätigte Domain
 *   CONTACT_TO            Empfänger der Nachrichten
 *   ANFRAGE_TESTMODUS=1   verschickt nichts und schreibt die Nachricht ins Protokoll
 *
 * Schutz: ein unsichtbares Feld als Falle für automatische Einsendungen, eine Bremse je Absender
 * und die Prüfung der Anhänge an ihrem Inhalt statt an der Angabe des Browsers.
 */

export type FormularStand = {
  status: "bereit" | "fehler" | "gesendet";
  /** Meldung über dem Knopf, wenn der Versand scheitert. */
  meldung?: string;
  /** Fehlermeldung je Feld. */
  fehler?: Record<string, string>;
  /** Eingaben, damit nach einem Fehler nichts verloren geht. */
  werte?: Record<string, string>;
};

const MAX_DATEI = 3.5 * 1024 * 1024;

const leistungsNamen: Record<string, string> = {
  ...Object.fromEntries(leistungen.map((l) => [l.id, l.name])),
  anderes: "Etwas anderes",
};

const stellenNamen: Record<string, string> = Object.fromEntries(stellen.map((s) => [s.id, s.titel]));

const text = (daten: FormData, feld: string, laenge = 4000): string => {
  const wert = daten.get(feld);
  return typeof wert === "string" ? wert.trim().slice(0, laenge) : "";
};

const einzeilig = (wert: string): string => wert.replace(/[\r\n]+/g, " ").trim();

/** Steht der Wert als eigener Eintrag in der Liste? Geerbtes wie "constructor" zählt nicht. */
const kennt = <Liste extends object>(liste: Liste, wert: string): wert is Extract<keyof Liste, string> =>
  Object.prototype.hasOwnProperty.call(liste, wert);

const istEmail = (wert: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(wert);
const istTelefon = (wert: string): boolean => wert.replace(/[^\d]/g, "").length >= 6;

type Anhang = { filename: string; content: Buffer; contentType: string };
type Dateiart = "bild" | "pdf" | "word" | "odt";

/**
 * Erkennt das Dateiformat an den ersten Bytes. Die Angabe des Browsers und die Endung lassen sich frei wählen,
 * der Anfang der Datei nicht.
 */
function dateiart(b: Buffer): Dateiart | null {
  if (b.length < 12) return null;
  const anfang = (...bytes: number[]) => bytes.every((wert, i) => b[i] === wert);
  const ascii = (von: number, bis: number) => b.subarray(von, bis).toString("latin1");
  if (anfang(0xff, 0xd8, 0xff)) return "bild"; // JPEG
  if (anfang(0x89, 0x50, 0x4e, 0x47)) return "bild"; // PNG
  if (ascii(0, 4) === "GIF8") return "bild";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "bild";
  // HEIC vom iPhone und AVIF
  if (ascii(4, 8) === "ftyp" && /^(heic|heix|hevc|heim|heis|mif1|msf1|avif)/.test(ascii(8, 12))) return "bild";
  if (ascii(0, 5) === "%PDF-") return "pdf";
  if (anfang(0xd0, 0xcf, 0x11, 0xe0)) return "word"; // .doc
  if (anfang(0x50, 0x4b, 0x03, 0x04) && b.length > 30) {
    // .docx und .odt sind ZIP-Archive. Der Name des ersten Eintrags unterscheidet sie von beliebigen Archiven.
    const erster = ascii(30, 30 + Math.min(b.readUInt16LE(26), 60));
    if (erster === "mimetype") return "odt";
    if (erster === "[Content_Types].xml" || erster.startsWith("_rels/") || erster.startsWith("word/")) return "word";
  }
  return null;
}

async function anhang(
  daten: FormData,
  feld: string,
  erlaubt: Dateiart[],
): Promise<{ anhang?: Anhang; fehler?: string }> {
  const datei = daten.get(feld);
  if (!(datei instanceof File) || datei.size === 0) return {};
  if (datei.size > MAX_DATEI) {
    return { fehler: "Die Datei ist größer als 3,5 MB. Bitte wählen Sie eine kleinere Datei." };
  }
  const content = Buffer.from(await datei.arrayBuffer());
  const art = dateiart(content);
  if (!art || !erlaubt.includes(art)) {
    return { fehler: "Dieses Dateiformat können wir nicht annehmen." };
  }
  return {
    anhang: {
      filename: einzeilig(datei.name).slice(0, 120) || "anhang",
      content,
      contentType: datei.type || "application/octet-stream",
    },
  };
}

/**
 * Bremse gegen Massenversand: höchstens fünf Einsendungen je Absender in zehn Minuten.
 * Der Zähler liegt im Arbeitsspeicher der laufenden Funktion. Er hält also nicht über alle Instanzen
 * und Neustarts hinweg, bremst aber ein Skript, das dieselbe Instanz in Schleife anspricht.
 */
const FENSTER_MS = 10 * 60 * 1000;
const HOECHSTENS = 5;
const einsendungen = new Map<string, number[]>();

async function zuViele(): Promise<boolean> {
  const kopf = await headers();
  const absender = kopf.get("x-real-ip") ?? kopf.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unbekannt";
  const jetzt = Date.now();
  const bisher = (einsendungen.get(absender) ?? []).filter((zeit) => jetzt - zeit < FENSTER_MS);
  if (bisher.length >= HOECHSTENS) {
    einsendungen.set(absender, bisher);
    return true;
  }
  bisher.push(jetzt);
  einsendungen.set(absender, bisher);
  if (einsendungen.size > 2000) {
    for (const [wer, zeiten] of einsendungen) {
      if (zeiten.every((zeit) => jetzt - zeit >= FENSTER_MS)) einsendungen.delete(wer);
    }
  }
  return false;
}

async function verschicke({
  betreff,
  inhalt,
  antwortAn,
  anhaenge,
}: {
  betreff: string;
  inhalt: string;
  antwortAn?: string;
  anhaenge: Anhang[];
}): Promise<boolean> {
  if (process.env.ANFRAGE_TESTMODUS === "1") {
    console.info(`[Testmodus] ${betreff}\n${inhalt}\nAnhänge: ${anhaenge.length}`);
    return true;
  }

  const { RESEND_API_KEY, CONTACT_FROM, CONTACT_TO } = process.env;
  if (!RESEND_API_KEY || !CONTACT_FROM || !CONTACT_TO) {
    console.error("Formular-Versand ist nicht eingerichtet:", {
      RESEND_API_KEY: Boolean(RESEND_API_KEY),
      CONTACT_FROM: Boolean(CONTACT_FROM),
      CONTACT_TO: Boolean(CONTACT_TO),
    });
    return false;
  }

  try {
    const antwort = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: CONTACT_FROM.includes("<") ? CONTACT_FROM : `${firma.kurzname} Webseite <${CONTACT_FROM}>`,
        to: [CONTACT_TO],
        reply_to: antwortAn || undefined,
        subject: einzeilig(betreff).slice(0, 180),
        text: inhalt,
        attachments: anhaenge.map((a) => ({
          filename: a.filename,
          content: a.content.toString("base64"),
          content_type: a.contentType,
        })),
      }),
    });
    if (!antwort.ok) {
      console.error("Resend hat die Nachricht abgelehnt:", antwort.status, await antwort.text());
      return false;
    }
    return true;
  } catch (grund) {
    console.error("Formular-Versand gescheitert:", grund);
    return false;
  }
}

const versandFehler = `Ihre Nachricht konnte gerade nicht gesendet werden. Bitte rufen Sie uns an: ${firma.telefon.anzeige}, oder schreiben Sie an ${firma.email}.`;
const zuVieleFehler = `Sie haben uns gerade mehrere Nachrichten geschickt. Bitte warten Sie einige Minuten oder rufen Sie uns an: ${firma.telefon.anzeige}.`;

/**
 * Anfrageformular: überall dasselbe. Pflicht sind das Vorhaben (eine oder mehrere Leistungen), die Nachricht,
 * der Name, Telefon oder E-Mail und die Einwilligung. Ort, Kundengruppe, Firma, Rückrufzeit und Foto sind freiwillig.
 */
export async function sendeAnfrage(_vorher: FormularStand, daten: FormData): Promise<FormularStand> {
  // Das Vorhaben: Unbekannte Werte fallen weg, die Reihenfolge ist die der Seite, nicht die des Antippens.
  const angekreuzt = new Set(daten.getAll("leistung"));
  const gewaehlt = Object.keys(leistungsNamen).filter((id) => angekreuzt.has(id));
  const gruppeRoh = text(daten, "gruppe", 20);
  const zeitRoh = text(daten, "zeit", 20);
  const gruppe = kennt(anfrageGruppen, gruppeRoh) ? gruppeRoh : undefined;
  const zeit = kennt(rueckrufzeiten, zeitRoh) ? zeitRoh : undefined;

  const werte = {
    // Mehrere Leistungen als Liste mit Kommas: So kommen sie nach einem Fehler ins Formular zurück.
    leistung: gewaehlt.join(","),
    nachricht: text(daten, "nachricht"),
    name: einzeilig(text(daten, "name", 120)),
    telefon: einzeilig(text(daten, "telefon", 40)),
    email: einzeilig(text(daten, "email", 160)),
    ort: einzeilig(text(daten, "ort", 80)),
    gruppe: gruppe ?? "",
    firma: einzeilig(text(daten, "firma", 120)),
    zeit: zeit ?? "",
    einwilligung: daten.get("einwilligung") === "ja" ? "ja" : "",
  };

  // Falle für automatische Einsendungen: Das Feld sieht kein Mensch. Ist es gefüllt, tun wir so, als sei alles gut.
  if (text(daten, "firma_webseite") !== "") {
    return daten.get("mit_skript") === "1" ? { status: "gesendet" } : redirect("/kontakt/danke");
  }

  const fehler: Record<string, string> = {};
  if (gewaehlt.length === 0) fehler.leistung = "Bitte wählen Sie aus, was Sie vorhaben.";
  if (werte.nachricht.length < 10) {
    fehler.nachricht = "Bitte beschreiben Sie Ihr Anliegen in ein paar Worten.";
  }
  if (werte.name.length < 2) fehler.name = "Bitte nennen Sie uns Ihren Namen.";
  if (!werte.telefon && !werte.email) {
    fehler.kontakt =
      "Bitte geben Sie eine Telefonnummer oder E-Mail-Adresse an, damit wir Sie erreichen.";
  } else {
    if (werte.telefon && !istTelefon(werte.telefon)) {
      fehler.telefon = "Bitte prüfen Sie die Telefonnummer.";
    }
    if (werte.email && !istEmail(werte.email)) {
      fehler.email = "Bitte prüfen Sie die E-Mail-Adresse, zum Beispiel name@beispiel.de.";
    }
  }
  if (werte.einwilligung !== "ja") {
    fehler.einwilligung = "Bitte stimmen Sie der Verarbeitung Ihrer Angaben zu.";
  }

  const foto = await anhang(daten, "foto", ["bild"]);
  if (foto.fehler) fehler.foto = foto.fehler;

  if (Object.keys(fehler).length > 0) {
    return { status: "fehler", fehler, werte, meldung: "Bitte prüfen Sie die markierten Angaben." };
  }
  if (await zuViele()) return { status: "fehler", werte, meldung: zuVieleFehler };

  const vorhaben = einzeilig(gewaehlt.map((id) => leistungsNamen[id]).join(", "));
  // Firma und Rückrufzeit zählen nur, wenn ihr Feld im Formular zu sehen war:
  // die Firma bei Gewerbe und Hausverwaltung, die Uhrzeit mit Telefonnummer.
  const firmaDazu = gruppe && gruppenMitFirma.includes(gruppe) && werte.firma ? ` (${werte.firma})` : "";
  const zeitDazu = werte.telefon && zeit ? ` (${rueckrufzeiten[zeit].inDerNachricht})` : "";
  const inhalt = [
    `Neue Anfrage über die Webseite`,
    ``,
    `Vorhaben: ${vorhaben}`,
    `Name: ${werte.name}`,
    `Anfrage als: ${gruppe ? anfrageGruppen[gruppe] + firmaDazu : "nicht angegeben"}`,
    `E-Mail: ${werte.email || "nicht angegeben"}`,
    `Telefon: ${werte.telefon ? werte.telefon + zeitDazu : "nicht angegeben"}`,
    `PLZ oder Ort: ${werte.ort || "nicht angegeben"}`,
    `Foto: ${foto.anhang ? "im Anhang" : "keins"}`,
    `Seite: ${einzeilig(text(daten, "seite", 200)) || "unbekannt"}`,
    ``,
    `Nachricht:`,
    werte.nachricht,
    ``,
    `Die Einwilligung zur Verarbeitung wurde im Formular erteilt.`,
  ].join("\n");

  const ok = await verschicke({
    betreff: `Anfrage über die Webseite: ${vorhaben}`,
    inhalt,
    antwortAn: werte.email,
    anhaenge: foto.anhang ? [foto.anhang] : [],
  });

  if (!ok) return { status: "fehler", werte, meldung: versandFehler };
  if (daten.get("mit_skript") === "1") return { status: "gesendet" };
  redirect("/kontakt/danke");
}

/** Kurzes Bewerbungsformular: Name, Telefon oder E-Mail, Lebenslauf freiwillig. */
export async function sendeBewerbung(_vorher: FormularStand, daten: FormData): Promise<FormularStand> {
  const werte = {
    stelle: text(daten, "stelle", 60),
    name: einzeilig(text(daten, "name", 120)),
    telefon: einzeilig(text(daten, "telefon", 40)),
    email: einzeilig(text(daten, "email", 160)),
    nachricht: text(daten, "nachricht"),
    einwilligung: daten.get("einwilligung") === "ja" ? "ja" : "",
  };

  if (text(daten, "firma_webseite") !== "") {
    return daten.get("mit_skript") === "1" ? { status: "gesendet" } : redirect("/kontakt/danke");
  }

  const fehler: Record<string, string> = {};
  if (werte.name.length < 2) fehler.name = "Bitte nennen Sie uns Ihren Namen.";
  if (!werte.telefon && !werte.email) {
    fehler.kontakt =
      "Bitte geben Sie eine Telefonnummer oder E-Mail-Adresse an, damit wir Sie erreichen.";
  } else {
    if (werte.telefon && !istTelefon(werte.telefon)) {
      fehler.telefon = "Bitte prüfen Sie die Telefonnummer.";
    }
    if (werte.email && !istEmail(werte.email)) {
      fehler.email = "Bitte prüfen Sie die E-Mail-Adresse, zum Beispiel name@beispiel.de.";
    }
  }
  if (werte.einwilligung !== "ja") {
    fehler.einwilligung = "Bitte stimmen Sie der Verarbeitung Ihrer Angaben zu.";
  }

  const lebenslauf = await anhang(daten, "lebenslauf", ["bild", "pdf", "word", "odt"]);
  if (lebenslauf.fehler) fehler.lebenslauf = lebenslauf.fehler;

  if (Object.keys(fehler).length > 0) {
    return { status: "fehler", fehler, werte, meldung: "Bitte prüfen Sie die markierten Angaben." };
  }
  if (await zuViele()) return { status: "fehler", werte, meldung: zuVieleFehler };

  const stelle = stellenNamen[werte.stelle] ?? "Initiativbewerbung";

  const inhalt = [
    `Neue Bewerbung über die Webseite`,
    ``,
    `Stelle: ${einzeilig(stelle)}`,
    `Name: ${werte.name}`,
    `Telefon: ${werte.telefon || "nicht angegeben"}`,
    `E-Mail: ${werte.email || "nicht angegeben"}`,
    ``,
    `Nachricht:`,
    werte.nachricht || "keine",
    ``,
    `Die Einwilligung zur Verarbeitung wurde im Formular erteilt.`,
  ].join("\n");

  const ok = await verschicke({
    betreff: `Bewerbung über die Webseite: ${stelle}`,
    inhalt,
    antwortAn: werte.email,
    anhaenge: lebenslauf.anhang ? [lebenslauf.anhang] : [],
  });

  if (!ok) return { status: "fehler", werte, meldung: versandFehler };
  if (daten.get("mit_skript") === "1") return { status: "gesendet" };
  redirect("/kontakt/danke");
}
