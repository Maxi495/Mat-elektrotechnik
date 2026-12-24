import type { StaticImageData } from "next/image";
import type { LeistungId } from "./adressen";
import type { Gruppe } from "./leistungen";

import wendeltreppe from "@/bilder/wendeltreppe-stufenlicht.webp";
import pvDachfenster from "@/bilder/photovoltaik-dachfenster.webp";
import wallboxStellplatz from "@/bilder/wallbox-stellplatz.webp";
import wallboxGarage from "@/bilder/wallbox-garage.webp";
import kuecheSpots from "@/bilder/kueche-deckenspots.webp";
import dachgeschoss from "@/bilder/dachgeschoss-deckenspots.webp";
import badSpiegel from "@/bilder/bad-spiegelleuchte.webp";
import wohnraum from "@/bilder/wohnraum-deckenspots.webp";
import granittreppe from "@/bilder/granittreppe-led-stufen.webp";
import gartenweg from "@/bilder/gartenweg-pollerleuchte.webp";
import lichtsegel from "@/bilder/buero-lichtsegel.webp";
import pendelleuchte from "@/bilder/buero-pendelleuchte.webp";
import halle from "@/bilder/halle-led-beleuchtung.webp";
import klingelanlage from "@/bilder/klingelanlage-hauseingang.webp";
import niederspannung from "@/bilder/niederspannungsverteilung-offen.webp";
import touchpanel from "@/bilder/smart-home-touchpanel.webp";
import pvHaus from "@/bilder/photovoltaik-einfamilienhaus.webp";
import pvWalmdach from "@/bilder/photovoltaik-walmdach.webp";
import pvRot from "@/bilder/photovoltaik-rotes-ziegeldach.webp";
import pvTechnik from "@/bilder/photovoltaik-wechselrichter-speicher.webp";
import kameramast from "@/bilder/videoueberwachung-mast.webp";
import schlafzimmer from "@/bilder/schlafzimmer-led-beleuchtung.webp";
import treppe from "@/bilder/treppe-stufenbeleuchtung.webp";
import kueche from "@/bilder/kueche-led-beleuchtung.webp";
import wandleuchten from "@/bilder/wandleuchten-lichtkegel.webp";
import steinwand from "@/bilder/steinwand-einbaustrahler.webp";
import terrasse from "@/bilder/terrasse-beleuchtung.webp";
import bodenstrahler from "@/bilder/aussenbeleuchtung-bodenstrahler.webp";
import arbeitsplatte from "@/bilder/kueche-arbeitsplatte-led.webp";
import flur from "@/bilder/flur-deckenspots.webp";
import badNische from "@/bilder/bad-nische-beleuchtet.webp";
import rohbau from "@/bilder/rohbau-leerrohre-decke.webp";
import tuerstation from "@/bilder/sprechanlage-tuerstation.webp";
import unterverteilung from "@/bilder/unterverteilung-wohnung.webp";
import zaehlerschrank from "@/bilder/zaehlerschrank-digitalzaehler.webp";
import hauptverteilung from "@/bilder/hauptverteilung-schaltschrank.webp";
import sicherungsreihen from "@/bilder/verteiler-sicherungsreihen.webp";
import hausDesJahres from "@/bilder/haus-des-jahres-2025-aussen.webp";
import pvDach from "@/bilder/photovoltaik-module-dach.webp";
import wechselrichter from "@/bilder/photovoltaik-wechselrichter.webp";
import speicher from "@/bilder/photovoltaik-stromspeicher.webp";
import pvKeller from "@/bilder/photovoltaik-keller-speicher.webp";
import switches from "@/bilder/netzwerkschrank-switches.webp";
import patchfeld from "@/bilder/netzwerkschrank-patchfeld.webp";
import multimedia from "@/bilder/multimediaverteiler-wohnhaus.webp";
import flachdach from "@/bilder/blitzschutz-flachdach-fangstangen.webp";
import fangstangen from "@/bilder/blitzschutz-fangstangen-winter.webp";
import geraetepruefung from "@/bilder/geraetepruefung-pruefplaketten.webp";

/**
 * Referenzprojekte. Einzige Stelle für Projektkarten auf Startseite, Referenzen und Leistungsseiten.
 *
 * Die Fotos stammen von der bisherigen Webseite (Originale in voller Größe) und seit 11.12.2026 vom Instagram-Profil
 * des Betriebs. Nur echte Arbeiten, keine Symbolfotos. Titel und Satz beschreiben nur, was auf dem Foto zu sehen ist.
 * Ort und Jahr sind nicht bekannt und bleiben leer, bis Mat sie liefert (Informationsarchitektur.md, Annahme A2).
 * Die Kundengruppe ist nur dort gesetzt, wo das Motiv sie nahelegt. Bitte von Mat prüfen lassen.
 *
 * Eine eigene Seite /referenzen/[projekt] bekommt ein Projekt erst mit mindestens drei Fotos,
 * Beschreibung (Aufgabe, Lösung, Ergebnis) und möglichst einer Kundenstimme (Informationsarchitektur.md, 7.4).
 */
export interface Referenz {
  id: string;
  titel: string;
  /** null = noch nicht geliefert, dann steht kein Ort auf der Karte */
  ort: string | null;
  jahr: number | null;
  /** Erste Leistung ist die Hauptleistung des Projekts. */
  leistungen: LeistungId[];
  gruppe: Gruppe | null;
  bild: StaticImageData;
  bildAlt: string;
  /** Nur bei fremden Fotos: steht klein auf dem Bild, zum Beispiel „Foto: Florian Holzherr“. */
  bildnachweis?: string;
  satz: string;
  /** Erscheint auf der Startseite. */
  /** Platz im Mosaik auf der Startseite (1 = groß). Je Leistung ein Foto, sauber und typisch für die Leistung. */
  start?: number;
  /** Für spätere Einzelseiten, beim Leitprojekt schon auf /referenzen zu sehen. */
  aufgabe?: string;
  loesung?: string;
  ergebnis?: string;
  /**
   * Ausgezeichnetes Projekt: steht auf /referenzen groß über allen Karten, trägt auf seiner Karte ein Abzeichen und
   * kommt in der Galerie seiner Leistung zuerst. Die weiteren Fotos stammen aus der Meldung auf /news.
   */
  leitprojekt?: { auszeichnung: string; meldung: string; bildnachweis?: string };
}

export const referenzen: Referenz[] = [
  {
    id: "wendeltreppe-stufenlicht",
    titel: "Stufenlicht an der Wendeltreppe",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "privat",
    bild: wendeltreppe,
    bildAlt:
      "Elektroinstallation: Wendeltreppe mit Holzstufen, kleine Wandleuchten werfen warmes Licht auf jede Stufe",
    satz: "Kleine Leuchten in der Wand begleiten jede Kurve und machen die Treppe auch nachts sicher.",
    start: 1,
  },
  {
    id: "photovoltaik-dachfenster",
    titel: "Photovoltaik rund um die Dachfenster",
    ort: null,
    jahr: null,
    leistungen: ["photovoltaik"],
    gruppe: null,
    bild: pvDachfenster,
    bildAlt:
      "Photovoltaik: dunkle Solarmodule auf einem Ziegeldach mit Dachfenstern, in den Modulen spiegeln sich Wolken",
    satz: "Die Module nutzen die Dachfläche bis an Fenster und First aus.",
  },
  {
    id: "wallbox-stellplatz",
    titel: "Wallbox am Stellplatz",
    ort: null,
    jahr: null,
    leistungen: ["wallbox"],
    gruppe: "hausverwaltung",
    bild: wallboxStellplatz,
    bildAlt:
      "Wallbox: schwarze Ladestation mit Kabel an der Wand einer Garage, daneben die Nummer des Stellplatzes",
    satz: "Die Ladestation hängt gut erreichbar direkt am Stellplatz.",
    start: 3,
  },
  {
    id: "wallbox-garage",
    titel: "Ladepunkt in der Garage",
    ort: null,
    jahr: null,
    leistungen: ["wallbox"],
    gruppe: null,
    bild: wallboxGarage,
    bildAlt:
      "Wallbox: Ladestation in einer Garage, darüber Schutzkasten und sauber verlegte Rohre",
    satz: "Die Zuleitung kommt in Rohren von der Decke, der Schutz sitzt direkt darüber.",
  },
  {
    id: "kueche-deckenspots",
    titel: "Licht für die neue Küche",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "privat",
    bild: kuecheSpots,
    bildAlt:
      "Elektroinstallation: helle Küche mit Aufbauspots an der Decke und Lichtband unter der Arbeitsplatte",
    satz: "Aufbauspots leuchten die Küche aus, ein Lichtband fasst die Arbeitsplatte ein.",
  },
  {
    id: "dachgeschoss-deckenspots",
    titel: "Deckenspots im Dachgeschoss",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "privat",
    bild: dachgeschoss,
    bildAlt:
      "Elektroinstallation: ausgebautes Dachgeschoss mit Einbauspots in der Dachschräge, Bett und Sessel",
    satz: "Einbauspots folgen der Dachschräge und geben dem Schlafzimmer ruhiges Licht.",
  },
  {
    id: "bad-spiegelleuchte",
    titel: "Beleuchteter Spiegel im Bad",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "privat",
    bild: badSpiegel,
    bildAlt:
      "Elektroinstallation: runder Spiegel mit Lichtring über einem Waschbecken, dunkle Fliesen",
    satz: "Ein Lichtring hinter dem Spiegel und ein Lichtband am Waschtisch geben weiches Licht.",
  },
  {
    id: "wohnraum-deckenspots",
    titel: "Aufbauspots im Wohnraum",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "privat",
    bild: wohnraum,
    bildAlt:
      "Elektroinstallation: Wohnraum mit Parkett, Aufbauspots an der Decke und Fernseher an der Wand",
    satz: "Aufbauspots verteilen das Licht über den ganzen Raum, am Fernseher ist kein Kabel zu sehen.",
  },
  {
    id: "granittreppe-led-stufen",
    titel: "LED-Licht unter den Stufen",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "privat",
    bild: granittreppe,
    bildAlt:
      "Elektroinstallation: Treppe aus Stein, unter jeder Stufe leuchtet ein LED-Band",
    satz: "Unter jeder Stufe sitzt ein LED-Band und beleuchtet die Trittfläche darunter.",
  },
  {
    id: "gartenweg-pollerleuchte",
    titel: "Leuchte am Gartenweg",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "privat",
    bild: gartenweg,
    bildAlt:
      "Elektroinstallation: schwarze Pollerleuchte vor grünen Blättern in einem Garten",
    satz: "Pollerleuchten beleuchten den Weg durch den Garten.",
  },
  {
    id: "buero-lichtsegel",
    titel: "Lichtsegel im Büro",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "gewerbe",
    bild: lichtsegel,
    bildAlt:
      "Elektroinstallation: großer leerer Büroraum mit beleuchteten Deckensegeln und Stromschienen mit Strahlern",
    satz: "Beleuchtete Deckensegel und Strahler an Stromschienen leuchten die große Fläche aus.",
  },
  {
    id: "buero-pendelleuchte",
    titel: "Pendelleuchte im Büro",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "gewerbe",
    bild: pendelleuchte,
    bildAlt:
      "Elektroinstallation: lange Pendelleuchte strahlt die Decke eines Büroraums an",
    satz: "Die Pendelleuchte strahlt die Decke an und gibt dem Raum helles, weiches Licht.",
  },
  {
    id: "halle-led-beleuchtung",
    titel: "LED-Licht in der Halle",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "gewerbe",
    bild: halle,
    bildAlt:
      "Elektroinstallation: Halle mit LED-Lichtbändern an der Decke, auf dem Boden Werkzeug und ein Gerüst",
    satz: "LED-Lichtbänder leuchten die Halle gleichmäßig aus.",
  },
  {
    id: "klingelanlage-hauseingang",
    titel: "Klingelanlage am Hauseingang",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "hausverwaltung",
    bild: klingelanlage,
    bildAlt:
      "Sprechanlage: Klingelanlage mit vielen Tastern neben der Haustür eines Mehrfamilienhauses",
    satz: "Die Klingelanlage sitzt bündig neben der Haustür.",
  },
  {
    id: "niederspannungsverteilung-offen",
    titel: "Verteilung mit Kupferschienen",
    ort: null,
    jahr: null,
    leistungen: ["verteilerbau"],
    gruppe: "gewerbe",
    bild: niederspannung,
    bildAlt:
      "Verteilerbau: geöffneter Schaltschrank mit Kupferschienen, Lasttrennern und Leistungsschalter",
    satz: "Kupferschienen, Lasttrenner und Leistungsschalter für ein Gebäude mit hohem Strombedarf.",
  },
  {
    id: "smart-home-touchpanel",
    titel: "Touchpanel an der Wand",
    ort: null,
    jahr: null,
    leistungen: ["smart-home"],
    gruppe: "privat",
    bild: touchpanel,
    bildAlt:
      "Smart Home: Touchpanel an einer Wand",
    satz: "Ein Panel an der Wand bündelt die Steuerung des Hauses.",
    start: 4,
  },
  {
    id: "photovoltaik-einfamilienhaus",
    titel: "Photovoltaik auf dem Einfamilienhaus",
    ort: null,
    jahr: null,
    leistungen: ["photovoltaik"],
    gruppe: "privat",
    bild: pvHaus,
    bildAlt:
      "Photovoltaik: Wohnhaus mit Balkon und Solarmodulen auf dem Dach vor blauem Himmel",
    satz: "Die Module belegen die ganze Dachseite bis zum First.",
    start: 2,
  },
  {
    id: "photovoltaik-walmdach",
    titel: "Solarmodule auf dem Walmdach",
    ort: null,
    jahr: null,
    leistungen: ["photovoltaik"],
    gruppe: null,
    bild: pvWalmdach,
    bildAlt:
      "Photovoltaik: Solarmodule auf einem grauen Walmdach, dahinter Felder und Wolken",
    satz: "Die Reihen sind der schrägen Kante des Walmdachs angepasst.",
  },
  {
    id: "photovoltaik-rotes-ziegeldach",
    titel: "Große Anlage auf dem Ziegeldach",
    ort: null,
    jahr: null,
    leistungen: ["photovoltaik"],
    gruppe: null,
    bild: pvRot,
    bildAlt:
      "Photovoltaik: viele Solarmodule dicht an dicht auf einem roten Ziegeldach",
    satz: "Modul an Modul nutzt die Anlage die ganze Dachfläche.",
  },
  {
    id: "photovoltaik-wechselrichter-speicher",
    titel: "Wechselrichter mit Speicher",
    ort: null,
    jahr: null,
    leistungen: ["photovoltaik"],
    gruppe: null,
    bild: pvTechnik,
    bildAlt:
      "Photovoltaik: Wechselrichter an der Wand, daneben ein hoher Stromspeicher",
    satz: "Wechselrichter und Speicher stehen platzsparend nebeneinander.",
  },
  {
    id: "schlafzimmer-indirektes-licht",
    titel: "Indirektes Licht im Schlafzimmer",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "privat",
    bild: schlafzimmer,
    bildAlt:
      "Elektroinstallation: LED-Bänder unter dem Bettpodest und hinter dem Wandpaneel eines Schlafzimmers",
    satz: "LED-Bänder unter Bett und Wandpaneel geben dem Raum warmes, blendfreies Licht.",
  },
  {
    // 1. Preis bei „Häuser des Jahres 2025“ (Callwey, 10.10.2025), Zweifamilienhaus aus Holz von Kuntscher Tscherning
    // Architekten. Mat hat dort Photovoltaik und Stromverteilung gebaut (Aleksandar, 10.12.2026). Das Foto ist nicht
    // von Mat: Bildnachweis Florian Holzherr, vor dem Einsatz Erlaubnis einholen. Ersetzt das Baustellenfoto
    // photovoltaik-neubau-geruest.webp (13.12.2026).
    id: "haus-des-jahres-2025",
    titel: "Photovoltaik am Haus des Jahres 2025",
    ort: null,
    jahr: null,
    leistungen: ["photovoltaik", "verteilerbau"],
    gruppe: "privat",
    bild: hausDesJahres,
    bildAlt:
      "Photovoltaik: Zweifamilienhaus aus Holz mit Solarmodulen auf dem Blechdach, davor Bäume und Wiese",
    bildnachweis: "Foto: Florian Holzherr",
    satz: "Für das Holzhaus, 1.\u00a0Preis bei „Häuser des Jahres 2025“, hat Mat die Photovoltaik und die Stromverteilung gebaut.",
    leitprojekt: {
      auszeichnung: "1.\u00a0Preis „Häuser des Jahres 2025“",
      meldung: "haus-des-jahres-2025",
      bildnachweis: "Fotos des fertigen Hauses: Florian Holzherr",
    },
    aufgabe:
      "Ein Zweifamilienhaus aus Holz, geplant von Kuntscher Tscherning Architekten und Stadtplaner, sollte Strom vom eigenen Dach bekommen und eine Stromverteilung für das ganze Haus.",
    loesung:
      "Mat hat die Solarmodule rund um die Dachfenster auf das Blechdach gesetzt und die Stromverteilung gebaut, Hand in Hand mit der Zimmerei Das Bau-Team aus Unterschleißheim.",
    ergebnis:
      "Im Oktober 2025 hat der Callwey Verlag das Haus mit dem 1.\u00a0Preis bei „Häuser des Jahres 2025“ ausgezeichnet, ausgewählt aus den 50 besten Einfamilienhäusern des Jahres.",
  },
  {
    id: "blitzschutz-flachdach",
    titel: "Blitzschutz auf dem Flachdach",
    ort: null,
    jahr: null,
    leistungen: ["blitzschutz"],
    gruppe: "hausverwaltung",
    bild: flachdach,
    bildAlt:
      "Blitzschutz: Fangstangen neben Lichtkuppeln auf dem verschneiten Flachdach eines Wohnhauses",
    satz: "Fangstangen schützen die Lichtkuppeln und Aufbauten auf dem Dach vor direkten Einschlägen.",
  },
  {
    id: "treppe-stufenlicht",
    titel: "Stufenlicht an der Holztreppe",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "privat",
    bild: treppe,
    bildAlt: "Elektroinstallation: Wandeinbauleuchten beleuchten die Stufen einer Holztreppe",
    satz: "Wandeinbauleuchten beleuchten jede Stufe und machen die Treppe auch nachts sicher.",
  },
  {
    id: "kueche-lichtkonzept",
    titel: "Licht für die offene Küche",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "privat",
    bild: kueche,
    bildAlt:
      "Elektroinstallation: offene Küche mit Lichtlinie an der Decke und Einbauspots",
    satz: "Eine Lichtlinie an der Decke und Einbauspots leuchten die offene Küche aus.",
  },
  {
    id: "wandleuchten-lichtkegel",
    titel: "Wandleuchten mit Lichtkegel",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "privat",
    bild: wandleuchten,
    bildAlt:
      "Elektroinstallation: zwei Wandleuchten werfen Lichtkegel nach oben und unten auf eine graue Wand",
    satz: "Zwei Wandleuchten zeichnen Lichtkegel auf die Wand, darüber liegt indirektes Licht.",
  },
  {
    id: "steinwand-einbaustrahler",
    titel: "Einbaustrahler an der Natursteinwand",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "privat",
    bild: steinwand,
    bildAlt:
      "Elektroinstallation: Strahler oben und unten beleuchten eine Wand aus Naturstein",
    satz: "Strahler von oben und unten bringen die Struktur des Steins zur Geltung.",
  },
  {
    id: "kueche-arbeitsplatte",
    titel: "Arbeitslicht über dem Kochfeld",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "privat",
    bild: arbeitsplatte,
    bildAlt:
      "Elektroinstallation: LED-Band unter den Hängeschränken beleuchtet Arbeitsplatte und Kochfeld",
    satz: "Ein LED-Band unter den Hängeschränken leuchtet die Arbeitsplatte gleichmäßig aus.",
  },
  {
    id: "flur-deckenspots",
    titel: "Deckenspots im Flur",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "privat",
    bild: flur,
    bildAlt: "Elektroinstallation: Flur mit einer Reihe von Einbauspots in der Decke",
    satz: "Eine Reihe Einbauspots führt durch den Flur bis zur Glastür.",
  },
  {
    id: "bad-nische",
    titel: "Beleuchtete Nische im Bad",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "privat",
    bild: badNische,
    bildAlt: "Elektroinstallation: beleuchtete Wandnische in einem gefliesten Bad",
    satz: "Ein Lichtband in der Wandnische setzt einen ruhigen Akzent.",
  },
  {
    id: "terrasse-beleuchtung",
    titel: "Licht auf der Dachterrasse",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "privat",
    bild: terrasse,
    bildAlt:
      "Elektroinstallation: Leuchten auf den Pfosten der Brüstung einer Dachterrasse",
    satz: "Leuchten auf den Pfosten der Brüstung geben der Terrasse abends Licht.",
  },
  {
    id: "aussenbeleuchtung-bodenstrahler",
    titel: "Bodenstrahler an der Fassade",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: "privat",
    bild: bodenstrahler,
    bildAlt:
      "Elektroinstallation: zwei Bodeneinbaustrahler im Kiesstreifen strahlen eine Hauswand an",
    satz: "Zwei Bodenstrahler im Kiesstreifen heben die Hauswand hervor.",
  },
  {
    id: "rohbau-leerrohre",
    titel: "Rohinstallation im Neubau",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation"],
    gruppe: null,
    bild: rohbau,
    bildAlt:
      "Elektroinstallation im Rohbau: Monteur verlegt Leerrohre auf der Bewehrung einer Decke",
    satz: "Die Leerrohre liegen auf der Bewehrung, bevor die Decke betoniert wird.",
  },
  {
    id: "sprechanlage-tuerstation",
    titel: "Türstation im Natursteinpfeiler",
    ort: null,
    jahr: null,
    leistungen: ["elektroinstallation", "smart-home"],
    gruppe: "privat",
    bild: tuerstation,
    bildAlt:
      "Sprechanlage: Video-Türstation aus Edelstahl, eingelassen in einen Pfeiler aus Naturstein",
    satz: "Die Video-Türstation sitzt bündig im Pfeiler am Eingang.",
  },
  {
    id: "unterverteilung-wohnung",
    titel: "Unterverteilung in der Wohnung",
    ort: null,
    jahr: null,
    leistungen: ["verteilerbau", "elektroinstallation"],
    gruppe: "privat",
    bild: unterverteilung,
    bildAlt:
      "Verteilerbau: geöffnete Unterverteilung im Flur einer Wohnung mit beschriftetem Stromkreisverzeichnis",
    satz: "Jeder Stromkreis ist beschriftet, das Verzeichnis hängt in der Tür.",
  },
  {
    id: "zaehlerschrank-digitalzaehler",
    titel: "Zählerschrank mit digitalem Zähler",
    ort: null,
    jahr: null,
    leistungen: ["verteilerbau"],
    gruppe: null,
    bild: zaehlerschrank,
    bildAlt:
      "Zählerschrank: digitaler Zähler, Sicherungsautomaten und ein Feld für Netzwerktechnik",
    satz: "Zähler, Sicherungen und Netzwerktechnik sitzen getrennt in einem Schrank.",
  },
  {
    id: "hauptverteilung-schaltschrank",
    titel: "Hauptverteilung im Technikraum",
    ort: null,
    jahr: null,
    leistungen: ["verteilerbau"],
    gruppe: "gewerbe",
    bild: hauptverteilung,
    bildAlt:
      "Verteilerbau: geöffneter Schaltschrank mit Sicherungslasttrennern in einem Technikraum",
    satz: "Der Schaltschrank nimmt die Einspeisung des Gebäudes auf und verteilt sie weiter.",
    start: 5,
  },
  {
    id: "verteiler-sicherungsreihen",
    titel: "Großer Verteiler mit vielen Stromkreisen",
    ort: null,
    jahr: null,
    leistungen: ["verteilerbau"],
    gruppe: null,
    bild: sicherungsreihen,
    bildAlt:
      "Verteilerbau: großer Verteiler mit dicht bestückten Reihen aus Sicherungsautomaten",
    satz: "Reihe für Reihe sitzen Sicherungsautomaten, Schutzschalter und Klemmen an ihrem Platz.",
  },
  {
    id: "photovoltaik-module-dach",
    titel: "Solarmodule auf dem Blechdach",
    ort: null,
    jahr: null,
    leistungen: ["photovoltaik"],
    gruppe: null,
    bild: pvDach,
    bildAlt: "Photovoltaik: schwarze Solarmodule auf einem dunklen Blechdach",
    satz: "Schwarze Module fügen sich in die dunkle Dachfläche ein.",
  },
  {
    id: "photovoltaik-wechselrichter",
    titel: "Wechselrichter im Keller",
    ort: null,
    jahr: null,
    leistungen: ["photovoltaik"],
    gruppe: null,
    bild: wechselrichter,
    bildAlt:
      "Photovoltaik: Wechselrichter mit Anschlusskasten an einer Kellerwand",
    satz: "Der Wechselrichter wandelt den Strom vom Dach für das Hausnetz um.",
  },
  {
    id: "photovoltaik-stromspeicher",
    titel: "Stromspeicher im Technikraum",
    ort: null,
    jahr: null,
    leistungen: ["photovoltaik"],
    gruppe: null,
    bild: speicher,
    bildAlt: "Photovoltaik: Stromspeicher als schmaler Standschrank in einem Technikraum",
    satz: "Der Speicher hält den Solarstrom für Abend und Nacht bereit.",
  },
  {
    id: "photovoltaik-keller-speicher",
    titel: "Wechselrichter und Speicher",
    ort: null,
    jahr: null,
    leistungen: ["photovoltaik"],
    gruppe: null,
    bild: pvKeller,
    bildAlt:
      "Photovoltaik: Wechselrichter und Anschlusskasten an der Kellerwand, darunter ein Stromspeicher auf dem Boden",
    satz: "Wechselrichter, Anschlusskasten und Speicher teilen sich eine Ecke im Keller.",
  },
  {
    id: "netzwerkschrank-switches",
    titel: "Netzwerkschrank mit Switches",
    ort: null,
    jahr: null,
    leistungen: ["netzwerktechnik"],
    gruppe: "gewerbe",
    bild: switches,
    bildAlt:
      "Netzwerkverkabelung: Netzwerkschrank mit Switches und gebündelten Patchkabeln",
    satz: "Alle Strecken des Gebäudes laufen im Netzwerkschrank zusammen.",
  },
  {
    id: "netzwerkschrank-patchfeld",
    titel: "Patchfelder im Netzwerkschrank",
    ort: null,
    jahr: null,
    leistungen: ["netzwerktechnik"],
    gruppe: "gewerbe",
    bild: patchfeld,
    bildAlt:
      "Netzwerkverkabelung: beschriftete Patchfelder und gebündelte orangefarbene Datenleitungen",
    satz: "Jede Dose hat ihren beschrifteten Platz auf dem Patchfeld.",
  },
  {
    id: "multimediaverteiler-wohnhaus",
    titel: "Multimediaverteiler im Wohnhaus",
    ort: null,
    jahr: null,
    leistungen: ["netzwerktechnik"],
    gruppe: "privat",
    bild: multimedia,
    bildAlt:
      "Netzwerkverkabelung: Multimediaverteiler in der Wand mit Router, Verteiler und Datenleitungen",
    satz: "Router, Verteiler und Datenleitungen finden im Wandverteiler Platz.",
  },
  {
    id: "blitzschutz-fangstangen",
    titel: "Fangstangen an den Lichtkuppeln",
    ort: null,
    jahr: null,
    leistungen: ["blitzschutz"],
    gruppe: "hausverwaltung",
    bild: fangstangen,
    bildAlt:
      "Blitzschutz: Fangstangen auf einem verschneiten Flachdach, im Hintergrund ein Monteur",
    satz: "Jede Lichtkuppel liegt im Schutzbereich einer Fangstange.",
  },
  {
    id: "geraetepruefung-pruefplaketten",
    titel: "Geräteprüfung mit Prüfplakette",
    ort: null,
    jahr: null,
    leistungen: ["pruefung"],
    gruppe: "gewerbe",
    bild: geraetepruefung,
    bildAlt:
      "Geräteprüfung nach DGUV Vorschrift 3: Prüfgerät und gelbe Prüfplaketten auf einem Tisch",
    satz: "Jedes geprüfte Gerät bekommt eine Plakette mit dem nächsten Prüftermin.",
  },
  {
    id: "videoueberwachung-mast",
    titel: "Kameras und Strahler am Mast",
    ort: null,
    jahr: null,
    leistungen: ["netzwerktechnik"],
    gruppe: "gewerbe",
    bild: kameramast,
    bildAlt:
      "Videotechnik: Mast mit Kameras und Strahlern auf einem Betriebsgelände",
    satz: "Kameras und Strahler am Mast überblicken das Gelände.",
  },
];

/** Projekte einer Leistung. Hauptleistung zuerst, dann Projekte, in denen die Leistung mit vorkommt. */
export function referenzenFuer(leistung: LeistungId, anzahl = 3): Referenz[] {
  // Ein Leitprojekt steht vorn (bei Photovoltaik das große erste Bild der Galerie).
  const haupt = referenzen
    .filter((r) => r.leistungen[0] === leistung)
    .sort((a, b) => Number(!!b.leitprojekt) - Number(!!a.leitprojekt));
  const neben = referenzen.filter(
    (r) => r.leistungen[0] !== leistung && r.leistungen.includes(leistung),
  );
  return [...haupt, ...neben].slice(0, anzahl);
}

/** Für das Mosaik auf der Startseite: das erste groß, dann vier kleine (bausteine/Karten.tsx, Referenzmosaik). */
export const startReferenzen = referenzen.filter((r) => r.start).sort((a, b) => (a.start ?? 0) - (b.start ?? 0));
