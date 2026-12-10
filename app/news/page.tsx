import type { Metadata } from "next";
import Image from "next/image";

import { Seite } from "@/bausteine/Geruest";
import { meldungen } from "@/daten/news";
import { seitenMeta } from "@/lib/seo";

export const metadata: Metadata = seitenMeta({
  titel: "News | Mat-Elektrotechnik",
  beschreibung:
    "Neues von Mat-Elektrotechnik aus Germering: die Auszeichnung mit dem Markenpreis ELMAR 2023 und weitere Meldungen aus dem Betrieb.",
  pfad: "/news",
});

/**
 * News (Wunsch des Auftraggebers vom 10.12.2026), vorerst mit der einen Meldung der bisherigen Webseite.
 * Das Foto der neuesten Meldung steht groß ganz oben, erst darunter folgt der Text. Sobald es eine zweite Meldung
 * gibt, braucht sie hier ihren eigenen Platz.
 */
export default function News() {
  const [m] = meldungen;
  return (
    <Seite>
      <div className="news-bild">
        <Image src={m.bild.src} alt={m.bild.alt} fill sizes="100vw" loading="eager" fetchPriority="high" />
      </div>

      <section className="abschnitt abschnitt--eng" aria-labelledby={m.id}>
        <div className="rahmen">
          <h1>News</h1>
          <article className="meldung">
            <div className="meldung__kopf">
              <p className="klein">
                <time dateTime={m.datum}>{m.datumText}</time>
              </p>
              <h2 id={m.id}>{m.titel}</h2>
            </div>
            <div className="meldung__text">
              {m.absaetze.map((a) => (
                <p key={a}>{a}</p>
              ))}
              <p className="meldung__folgt">Weitere News folgen in Kürze</p>
            </div>
            <div className="meldung__weitere">
              {m.weitere.map((b) => (
                <div className="bildrahmen" key={b.alt}>
                  <Image src={b.src} alt={b.alt} sizes="(min-width: 1024px) 40vw, 92vw" />
                </div>
              ))}
            </div>
          </article>
        </div>
      </section>
    </Seite>
  );
}
