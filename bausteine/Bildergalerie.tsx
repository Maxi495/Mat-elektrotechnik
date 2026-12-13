import Image from "next/image";
import type { Referenz } from "@/daten/referenzen";
import { nr } from "./Geruest";

/** Referenzen als Bildergalerie: das erste Bild groß, die übrigen klein daneben, der Titel steht auf dem Bild. */
export function Bildergalerie({ liste }: { liste: Referenz[] }) {
  return (
    <ul className="galerie" data-reihe>
      {liste.map((r, i) => (
        <li key={r.id} style={nr(i)}>
          <figure className="galerie__bild">
            <Image
              src={r.bild}
              alt={r.bildAlt}
              fill
              sizes={i === 0 ? "(min-width: 900px) 50vw, 92vw" : "(min-width: 900px) 25vw, 46vw"}
            />
            <figcaption>{r.titel}</figcaption>
            {r.bildnachweis ? <small className="bildnachweis">{r.bildnachweis}</small> : null}
          </figure>
        </li>
      ))}
    </ul>
  );
}
