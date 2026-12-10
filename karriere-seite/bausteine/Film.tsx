"use client";

import Image, { type StaticImageData } from "next/image";
import { useRef, useState, type MouseEvent } from "react";

import { Zeichen } from "./Zeichen";

/**
 * Der lange Firmenfilm. Bis zum Start steht ein Standbild mit großem Abspielknopf, die Videodatei
 * lädt erst beim Klick. Ohne Skript öffnet der Knopf die Filmdatei.
 */
export function Film({
  datei,
  dauer,
  bild,
  name,
}: {
  datei: string;
  dauer: string;
  bild: StaticImageData;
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
    <div className="film dunkel">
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
          <Image src={bild} alt="" fill sizes="(min-width: 1560px) 1320px, 92vw" />
          <span className="film__knopf">
            <Zeichen name="abspielen" />
          </span>
          <span className="film__zeile">
            <span className="film__wort">Film abspielen</span>
            <span className="ziffern">
              {dauer}
              <span className="nur-vorlesen"> Minuten</span>
            </span>
          </span>
        </a>
      )}
    </div>
  );
}
