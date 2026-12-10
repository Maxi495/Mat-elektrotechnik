"use client";

import Image, { type StaticImageData } from "next/image";
import { useRef, useState, type MouseEvent } from "react";

import { Zeichen } from "./Zeichen";

/**
 * Der lange Firmenfilm, über die ganze Breite. Bis zum Start füllt ein Standbild die Fläche, die Videodatei lädt
 * erst beim Klick. Ohne Skript öffnet der Link die Filmdatei.
 */
export function Film({
  datei,
  dauer,
  bild,
  titel,
  name,
}: {
  datei: string;
  dauer: string;
  bild: StaticImageData;
  titel: string;
  /** Wie der Film für Vorleseprogramme heißt */
  name: string;
}) {
  const [gestartet, setGestartet] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  function starten(e: MouseEvent<HTMLAnchorElement>) {
    const v = video.current;
    if (!v) return;
    e.preventDefault();
    setGestartet(true);
    void v.play().catch(() => {});
    v.focus({ preventScroll: true });
  }

  return (
    <section className="film dunkel" id="film" aria-label={titel} data-gestartet={gestartet ? "" : undefined}>
      <video
        ref={video}
        controls={gestartet}
        playsInline
        preload="none"
        aria-label={name}
        tabIndex={gestartet ? 0 : -1}
      >
        <source src={datei} type="video/mp4" />
      </video>
      {gestartet ? null : (
        <a className="film__start" href={datei} onClick={starten}>
          <Image src={bild} alt="" fill sizes="100vw" />
          <span className="film__knopf">
            <Zeichen name="abspielen" />
          </span>
          <h2 className="film__titel">{titel}</h2>
          <span className="film__dauer">
            Film abspielen, <span className="ziffern">{dauer}</span> Minuten
          </span>
        </a>
      )}
    </section>
  );
}
