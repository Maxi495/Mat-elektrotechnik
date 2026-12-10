"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import { Zeichen } from "./Zeichen";

/**
 * Auftakt der Karriere-Seite: der Slogan in der Mitte, dahinter bildschirmfüllend eine stumme Bildfolge aus den
 * Firmenfilmen. Sie läuft nur, wenn der Besucher Bewegung zulässt, nicht im Datensparmodus surft und der Auftakt
 * im Bild ist. Sonst steht das Standbild.
 */
export function Auftakt({
  zeilen,
  vorschau,
}: {
  /** Slogan, zeilenweise */
  zeilen: readonly string[];
  vorschau: { gross: string; klein: string; standbild: string };
}) {
  const [angehalten, setAngehalten] = useState(false);
  const [bewegt, setBewegt] = useState(false);

  const abschnitt = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  // Darf sich die Bildfolge bewegen?
  useEffect(() => {
    const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sparen =
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    const pruefen = () => setBewegt(!ruhig.matches && !sparen);
    pruefen();
    ruhig.addEventListener("change", pruefen);
    return () => ruhig.removeEventListener("change", pruefen);
  }, []);

  // Die Bildfolge läuft nur, solange der Auftakt im Bild ist. Das spart Daten und Rechenzeit.
  useEffect(() => {
    const film = video.current;
    const ort = abschnitt.current;
    if (!film || !ort) return;
    if (!bewegt || angehalten) {
      film.pause();
      return;
    }
    const waechter = new IntersectionObserver(
      ([eintrag]) => {
        if (eintrag.isIntersecting) {
          film.muted = true;
          void film.play().catch(() => {});
        } else {
          film.pause();
        }
      },
      { threshold: 0.15 },
    );
    waechter.observe(ort);
    return () => waechter.disconnect();
  }, [bewegt, angehalten]);

  return (
    <section className="auftakt dunkel" id="oben" ref={abschnitt}>
      <video
        ref={video}
        className="auftakt__video"
        muted
        loop
        playsInline
        preload="none"
        poster={vorschau.standbild}
        aria-hidden="true"
        tabIndex={-1}
        disablePictureInPicture
        disableRemotePlayback
      >
        <source src={vorschau.klein} type="video/mp4" media="(max-width: 767px)" />
        <source src={vorschau.gross} type="video/mp4" />
      </video>

      <div className="auftakt__text">
        <h1 className="auftakt__titel">
          {zeilen.map((z, i) => (
            <span className="zeile" key={z}>
              <span style={{ "--i": i } as CSSProperties}>{z}</span>{" "}
            </span>
          ))}
        </h1>
        <a className="knopf knopf--haupt" href="#bewerbung">
          <Zeichen name="stecker" className="knopf__stecker" />
          <span className="knopf__text">Jetzt bewerben</span>
        </a>
      </div>

      {bewegt ? (
        <button
          type="button"
          className="rundknopf rundknopf--bild auftakt__halt"
          aria-pressed={angehalten}
          onClick={() => setAngehalten((a) => !a)}
        >
          <span className="nur-vorlesen">Bildfolge anhalten</span>
          <Zeichen name={angehalten ? "abspielen" : "pause"} />
        </button>
      ) : null}
    </section>
  );
}
