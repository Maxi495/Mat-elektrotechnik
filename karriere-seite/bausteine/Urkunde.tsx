"use client";

import Image, { type StaticImageData } from "next/image";
import { useRef, type MouseEvent } from "react";

import { Zeichen } from "./Zeichen";

/**
 * Urkunde in der Siegelreihe. Ein Klick zeigt das ganze Blatt groß, ein Klick auf das Blatt zeigt es in voller Breite,
 * wie auf der Hauptseite. Das große Bild lädt erst beim Öffnen. Ohne Skript öffnet der Link die Bilddatei.
 */
export function Urkunde({ bild, alt, sizes }: { bild: StaticImageData; alt: string; sizes: string }) {
  const fenster = useRef<HTMLDialogElement>(null);
  const blatt = useRef<HTMLImageElement>(null);

  function oeffnen(e: MouseEvent<HTMLAnchorElement>) {
    const d = fenster.current;
    if (!d || !blatt.current || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    blatt.current.src = bild.src;
    d.showModal();
    d.scrollTop = 0;
  }

  function klick(e: MouseEvent<HTMLDialogElement>) {
    if (e.target === blatt.current) e.currentTarget.classList.toggle("ist-gross");
    else e.currentTarget.close();
  }

  return (
    <>
      <a className="siegel__feld siegel__feld--blatt" href={bild.src} onClick={oeffnen} aria-label={`${alt}. Groß anzeigen`}>
        <Image src={bild} alt="" fill sizes={sizes} />
      </a>
      <dialog
        className="grossbild"
        ref={fenster}
        aria-label={alt}
        onClick={klick}
        onClose={(e) => e.currentTarget.classList.remove("ist-gross")}
      >
        <button className="grossbild__zu" type="button" aria-label="Schließen">
          <Zeichen name="kreuz" />
        </button>
        {/* Die Adresse kommt erst beim Öffnen dazu, damit die großen Dateien nicht mit der Seite laden. */}
        <img className="grossbild__bild" ref={blatt} alt={alt} width={bild.width} height={bild.height} />
      </dialog>
    </>
  );
}
