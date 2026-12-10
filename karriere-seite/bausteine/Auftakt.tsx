"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";

import { Zeichen } from "./Zeichen";

/**
 * Auftakt der Karriere-Seite.
 *
 * Oben läuft stumm eine kurze Bildfolge aus beiden Firmenfilmen. Sie startet nur, wenn der Besucher
 * Bewegung zulässt, nicht im Datensparmodus surft und der Auftakt im Bild ist. Sonst steht das Standbild.
 * "Film ansehen" spielt an derselben Stelle den Kurzfilm mit Ton. Ohne Skript öffnet der Knopf die Filmdatei.
 */
export function Auftakt({
  zeilen,
  vorspann,
  fakten,
  vorschau,
  film,
}: {
  /** Überschrift, zeilenweise */
  zeilen: string[];
  vorspann: string;
  fakten: string[];
  vorschau: { gross: string; klein: string; standbild: string };
  film: { gross: string; klein: string; dauer: string };
}) {
  const [zustand, setZustand] = useState<"vorschau" | "film">("vorschau");
  const [angehalten, setAngehalten] = useState(false);
  const [bewegt, setBewegt] = useState(false);

  const abschnitt = useRef<HTMLElement>(null);
  const vorschauVideo = useRef<HTMLVideoElement>(null);
  const filmVideo = useRef<HTMLVideoElement>(null);
  const filmKnopf = useRef<HTMLAnchorElement>(null);
  const imBild = useRef(false);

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
    const video = vorschauVideo.current;
    const ort = abschnitt.current;
    if (!video || !ort) return;

    const steuern = () => {
      if (bewegt && !angehalten && zustand === "vorschau" && imBild.current) {
        video.muted = true;
        void video.play().catch(() => {});
      } else {
        video.pause();
      }
    };

    const waechter = new IntersectionObserver(
      ([eintrag]) => {
        imBild.current = eintrag.isIntersecting;
        steuern();
      },
      { threshold: 0.15 },
    );
    waechter.observe(ort);
    steuern();
    return () => waechter.disconnect();
  }, [bewegt, angehalten, zustand]);

  const filmSchliessen = useCallback(() => {
    filmVideo.current?.pause();
    setZustand("vorschau");
  }, []);

  // Im Film: Fokus auf das Video, Escape schließt. Danach geht der Fokus zurück auf "Film ansehen".
  const warFilm = useRef(false);
  useEffect(() => {
    if (zustand !== "film") {
      if (warFilm.current) {
        warFilm.current = false;
        filmKnopf.current?.focus({ preventScroll: true });
      }
      return;
    }
    warFilm.current = true;
    filmVideo.current?.focus({ preventScroll: true });
    const taste = (e: KeyboardEvent) => {
      if (e.key === "Escape") filmSchliessen();
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  }, [zustand, filmSchliessen]);

  function filmStarten(e: MouseEvent<HTMLAnchorElement>) {
    const video = filmVideo.current;
    if (!video) return;
    e.preventDefault();
    vorschauVideo.current?.pause();
    setZustand("film");
    video.muted = false;
    void video.play().catch(() => {});
    // Am Handy steht das Video über dem Knopf. Ist es aus dem Bild gerollt, holen wir es zurück.
    const oben = abschnitt.current?.getBoundingClientRect().top ?? 0;
    if (oben < 0) abschnitt.current?.scrollIntoView({ block: "start" });
  }

  function filmZuEnde() {
    if (filmVideo.current) filmVideo.current.currentTime = 0;
    filmSchliessen();
  }

  return (
    <section className="auftakt dunkel" id="oben" ref={abschnitt} data-zustand={zustand}>
      <div className="auftakt__buehne">
        <video
          ref={vorschauVideo}
          className="auftakt__vorschau"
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
        <video
          ref={filmVideo}
          className="auftakt__film"
          controls
          playsInline
          preload="none"
          aria-label={`Kurzfilm über Mat-Elektrotechnik, ${film.dauer} Minuten`}
          tabIndex={zustand === "film" ? 0 : -1}
          onEnded={filmZuEnde}
        >
          <source src={film.klein} type="video/mp4" media="(max-width: 767px)" />
          <source src={film.gross} type="video/mp4" />
        </video>
      </div>

      <div className="auftakt__text">
        <h1 className="titel-schau auftakt__titel">
          {zeilen.map((z, i) => (
            <span className="zeile" key={z}>
              <span style={{ "--i": i } as CSSProperties}>{z}</span>{" "}
            </span>
          ))}
        </h1>
        <p className="vorspann">{vorspann}</p>
        <div className="reihe-knoepfe">
          <a className="knopf knopf--haupt" href="#bewerbung">
            <Zeichen name="stecker" className="knopf__stecker" />
            <span className="knopf__text">Jetzt bewerben</span>
          </a>
          <a className="knopf knopf--zweit filmknopf" href={film.gross} ref={filmKnopf} onClick={filmStarten}>
            <Zeichen name="abspielen" />
            <span className="knopf__text">Film ansehen</span>
            <span className="filmknopf__dauer ziffern">
              {film.dauer}
              <span className="nur-vorlesen"> Minuten</span>
            </span>
          </a>
        </div>
        <ul className="auftakt__fakten">
          {fakten.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </div>

      {bewegt && zustand === "vorschau" ? (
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

      {zustand === "film" ? (
        <button type="button" className="rundknopf rundknopf--bild auftakt__zu" onClick={filmSchliessen}>
          <span className="nur-vorlesen">Film schließen</span>
          <Zeichen name="kreuz" />
        </button>
      ) : null}
    </section>
  );
}
