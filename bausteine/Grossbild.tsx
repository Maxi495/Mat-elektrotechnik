import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";

/**
 * Urkunde oder Zeitungsausschnitt, ganz gezeigt und nicht zugeschnitten (seit 24.12.2026: ISO-Zertifikat, Urkunden der
 * Stadt Germering, Merkur-Artikel). Ein Klick öffnet das Bild groß über der Seite (lib/bedienung.ts, grossbild).
 * Ohne Skript öffnet der Link die Bilddatei selbst.
 */
export function Grossbild({
  foto,
  sizes,
  unterschrift,
}: {
  foto: { src: StaticImageData; alt: string; nachweis?: string };
  sizes: string;
  unterschrift?: ReactNode;
}) {
  const bild = (
    <a
      className="bildrahmen bildrahmen--ganz"
      href={foto.src.src}
      data-gross
      data-zeiger="ansehen"
      aria-label={`${foto.alt}. Groß anzeigen`}
    >
      <Image src={foto.src} alt={foto.alt} sizes={sizes} />
    </a>
  );
  // Der Nachweis steht hier unter dem Blatt, damit er nichts auf der Urkunde oder im Artikel verdeckt.
  const text = unterschrift ?? foto.nachweis;
  if (!text) return bild;
  return (
    <figure className="grossbild-vorschau">
      {bild}
      <figcaption>{text}</figcaption>
    </figure>
  );
}
