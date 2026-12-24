"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  erfahrungen,
  istEmail,
  istTelefon,
  MAX_DATEIEN,
  MAX_GESAMT,
  MAX_GESAMT_TEXT,
  unterlagen,
} from "@/daten/bewerbung";
import { firma } from "@/daten/firma";
import { stellen } from "@/daten/stellen";

/**
 * Versand der Bewerbung. Übernommen aus app/aktionen.ts der Hauptseite (sendeBewerbung), mit denselben
 * Prüfungen und denselben Umgebungsvariablen, damit beide Vercel-Projekte gleich eingerichtet werden:
 *   RESEND_API_KEY        Schlüssel von Resend, Berechtigung "Sending access"
 *   CONTACT_FROM          Absenderadresse. onboarding@resend.dev liefert nur an die Adresse des Resend-Kontos,
 *                         jede andere Adresse braucht eine bei Resend bestätigte Domain
 *   CONTACT_TO            Empfänger der Nachrichten
 *   ANFRAGE_TESTMODUS=1   verschickt nichts und schreibt die Nachricht ins Protokoll
 *
 * Schutz: ein unsichtbares Feld als Falle für automatische Einsendungen, eine Bremse je Absender
 * und die Prüfung des Anhangs an seinem Inhalt statt an der Angabe des Browsers.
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

const stellenNamen: Record<string, string> = Object.fromEntries(
  stellen.filter((s) => s.offen).map((s) => [s.id, s.titel]),
);
const erfahrungsNamen: Record<string, string> = Object.fromEntries(erfahrungen.map((e) => [e.id, e.name]));

const text = (daten: FormData, feld: string, laenge = 4000): string => {
  const wert = daten.get(feld);
  return typeof wert === "string" ? wert.trim().slice(0, laenge) : "";
};

const einzeilig = (wert: string): string => wert.replace(/[\r\n]+/g, " ").trim();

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

/** Alle hochgeladenen Unterlagen prüfen und als Anhänge vorbereiten. Der Dateiname im Anhang beginnt mit der Art. */
async function leseUnterlagen(daten: FormData): Promise<{ anhaenge: Anhang[]; liste: string[]; fehler?: string }> {
  const anhaenge: Anhang[] = [];
  const liste: string[] = [];
  const alle = unterlagen.flatMap((u) =>
    daten
      .getAll(u.id)
      .filter((d): d is File => d instanceof File && d.size > 0)
      .map((datei) => ({ art: u.name, datei })),
  );
  if (alle.length > MAX_DATEIEN) {
    return { anhaenge, liste, fehler: `Bitte wähle höchstens ${MAX_DATEIEN} Dateien aus.` };
  }
  if (alle.reduce((summe, { datei }) => summe + datei.size, 0) > MAX_GESAMT) {
    return { anhaenge, liste, fehler: zuGross };
  }
  for (const { art, datei } of alle) {
    const content = Buffer.from(await datei.arrayBuffer());
    const name = einzeilig(datei.name).slice(0, 120) || "anhang";
    if (!dateiart(content)) {
      return { anhaenge, liste, fehler: `„${name}“ können wir nicht öffnen. Bitte nimm PDF, Word oder ein Foto.` };
    }
    anhaenge.push({
      filename: `${art} - ${name}`,
      content,
      contentType: datei.type || "application/octet-stream",
    });
    liste.push(`${art}: ${name}`);
  }
  return { anhaenge, liste };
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
    console.info(`[Testmodus] ${betreff}\n${inhalt}\nAnhänge: ${anhaenge.map((a) => a.filename).join(" | ") || "keine"}`);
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
        from: CONTACT_FROM.includes("<") ? CONTACT_FROM : `${firma.kurzname} Karriere <${CONTACT_FROM}>`,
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

const zuGross = `Deine Dateien sind zusammen größer als ${MAX_GESAMT_TEXT}. Bitte verkleinere sie oder schick sie an ${firma.email}.`;
const versandFehler = `Deine Bewerbung konnte gerade nicht gesendet werden. Bitte ruf uns an: ${firma.telefon.anzeige}, oder schreib an ${firma.email}.`;
const zuVieleFehler = `Du hast uns gerade mehrere Nachrichten geschickt. Bitte warte einige Minuten oder ruf uns an: ${firma.telefon.anzeige}.`;

/** Bewerbung prüfen und verschicken. Pflicht: Stelle, Name, Telefon oder E-Mail, Einwilligung. Der Rest ist freiwillig. */
export async function sendeBewerbung(_vorher: FormularStand, daten: FormData): Promise<FormularStand> {
  const mitSkript = daten.get("mit_skript") === "1";
  const werte = {
    stelle: text(daten, "stelle", 60),
    vorname: einzeilig(text(daten, "vorname", 80)),
    nachname: einzeilig(text(daten, "nachname", 80)),
    telefon: einzeilig(text(daten, "telefon", 40)),
    email: einzeilig(text(daten, "email", 160)),
    wohnort: einzeilig(text(daten, "wohnort", 120)),
    ausbildung: einzeilig(text(daten, "ausbildung", 160)),
    erfahrung: text(daten, "erfahrung", 20),
    nachricht: text(daten, "nachricht"),
    einwilligung: daten.get("einwilligung") === "ja" ? "ja" : "",
  };

  // Falle für automatische Einsendungen: Das Feld sieht kein Mensch. Ist es gefüllt, tun wir so, als sei alles gut.
  if (text(daten, "firma_webseite") !== "") {
    return mitSkript ? { status: "gesendet" } : redirect("/danke");
  }

  const stelle = stellenNamen[werte.stelle];
  const fehler: Record<string, string> = {};
  if (!stelle) fehler.stelle = "Bitte wähle eine Stelle aus.";
  if (werte.vorname.length < 2) fehler.vorname = "Bitte gib deinen Vornamen an.";
  if (werte.nachname.length < 2) fehler.nachname = "Bitte gib deinen Nachnamen an.";
  if (!werte.telefon && !werte.email) {
    fehler.kontakt = "Bitte gib eine Telefonnummer oder E‑Mail-Adresse an, damit wir dich erreichen.";
  } else {
    if (werte.telefon && !istTelefon(werte.telefon)) fehler.telefon = "Bitte prüfe die Telefonnummer.";
    if (werte.email && !istEmail(werte.email)) {
      fehler.email = "Bitte prüfe die E‑Mail-Adresse, zum Beispiel name@beispiel.de.";
    }
  }
  if (werte.einwilligung !== "ja") fehler.einwilligung = "Bitte stimme der Verarbeitung deiner Angaben zu.";

  const dateien = await leseUnterlagen(daten);
  if (dateien.fehler) fehler.unterlagen = dateien.fehler;

  if (Object.keys(fehler).length > 0) {
    return { status: "fehler", fehler, werte, meldung: "Bitte prüfe die markierten Angaben." };
  }
  if (await zuViele()) return { status: "fehler", werte, meldung: zuVieleFehler };

  const name = `${werte.vorname} ${werte.nachname}`;
  const ohne = "nicht angegeben";
  const inhalt = [
    `Neue Bewerbung über die Karriere-Seite`,
    ``,
    `Stelle: ${stelle}`,
    ``,
    `Name: ${name}`,
    `Telefon: ${werte.telefon || ohne}`,
    `E-Mail: ${werte.email || ohne}`,
    `Wohnort: ${werte.wohnort || ohne}`,
    ``,
    `Ausbildung oder Beruf: ${werte.ausbildung || ohne}`,
    `Berufserfahrung: ${erfahrungsNamen[werte.erfahrung] ?? ohne}`,
    ``,
    `Unterlagen im Anhang:`,
    ...(dateien.liste.length > 0 ? dateien.liste.map((z) => `- ${z}`) : ["keine"]),
    ``,
    `Nachricht:`,
    werte.nachricht || "keine",
    ``,
    `Die Einwilligung zur Verarbeitung wurde im Formular erteilt.`,
  ].join("\n");

  const ok = await verschicke({
    betreff: `Bewerbung: ${stelle}, ${name}`,
    inhalt,
    antwortAn: werte.email,
    anhaenge: dateien.anhaenge,
  });

  if (!ok) return { status: "fehler", werte, meldung: versandFehler };
  if (mitSkript) return { status: "gesendet" };
  redirect("/danke");
}
