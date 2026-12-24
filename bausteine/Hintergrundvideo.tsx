"use client";

import { useEffect, useRef, useState } from "react";

import { Zeichen } from "./Zeichen";

/**
 * Stummes Video als Hintergrund des ersten Bildschirms, eine Bildfolge aus den Firmenfilmen ähnlich wie auf der
 * Bewerbungsseite (karriere-seite/bausteine/Auftakt.tsx). Darüber liegt eine Schicht wie leicht mattes Glas.
 * Das Video läuft nur, wenn der Besucher Bewegung zulässt, nicht im Datensparmodus surft und es im Bild ist.
 * Sonst steht das Standbild.
 */
export function Hintergrundvideo({ gross, klein, standbild }: { gross: string; klein: string; standbild: string }) {
  const [angehalten, setAngehalten] = useState(false);
  const [bewegt, setBewegt] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  // Darf sich das Video bewegen?
  useEffect(() => {
    const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sparen =
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    const pruefen = () => setBewegt(!ruhig.matches && !sparen);
    pruefen();
    ruhig.addEventListener("change", pruefen);
    return () => ruhig.removeEventListener("change", pruefen);
  }, []);

  // Es läuft nur, solange es im Bild ist. Das Aufräumen hält es auch an, wenn Next.js die Seite nach einem Wechsel
  // im Hintergrund behält.
  useEffect(() => {
    const film = video.current;
    if (!film || !bewegt || angehalten) return;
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
    waechter.observe(film);
    return () => {
      waechter.disconnect();
      film.pause();
    };
  }, [bewegt, angehalten]);

  return (
    <>
      <video
        ref={video}
        className="start-kopf__video"
        muted
        loop
        playsInline
        preload="none"
        poster={standbild}
        aria-hidden="true"
        tabIndex={-1}
        disablePictureInPicture
        disableRemotePlayback
      >
        <source src={klein} type="video/mp4" media="(max-width: 767px)" />
        <source src={gross} type="video/mp4" />
      </video>
      <div className="start-kopf__glas" aria-hidden="true" />
      {bewegt ? (
        <button
          type="button"
          className="rundknopf start-kopf__halt"
          aria-pressed={angehalten}
          onClick={() => setAngehalten((a) => !a)}
        >
          <span className="nur-vorlesen">Video anhalten</span>
          <Zeichen name={angehalten ? "weiter" : "pause"} />
        </button>
      ) : null}
    </>
  );
}
