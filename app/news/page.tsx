import type { Metadata } from "next";
import Image from "next/image";

import { Seite, Seitenkopf } from "@/bausteine/Geruest";
import { meldungen } from "@/daten/news";
import { seitenMeta } from "@/lib/seo";

export const metadata: Metadata = seitenMeta({
  titel: "News | Mat-Elektrotechnik",
  beschreibung:
    "Neues von Mat-Elektrotechnik aus Germering: die Auszeichnung mit dem Markenpreis ELMAR 2023 und weitere Meldungen aus dem Betrieb.",
  pfad: "/news",
});

/** News (Wunsch des Auftraggebers vom 10.12.2026), vorerst mit der einen Meldung der bisherigen Webseite. */
export default function News() {
  return (
    <Seite>
      <Seitenkopf krumen={[{ name: "News", pfad: "/news" }]} titel="News" />

      {meldungen.map((m) => (
        <section className="abschnitt abschnitt--ohne-oben" key={m.id} aria-labelledby={m.id}>
          <div className="rahmen">
            <article className="meldung">
              <div className="meldung__bild bildrahmen">
                <Image src={m.bild.src} alt={m.bild.alt} sizes="(min-width: 1024px) 58vw, 92vw" loading="eager" />
              </div>
              <div className="meldung__text">
                <p className="klein">
                  <time dateTime={m.datum}>{m.datumText}</time>
                </p>
                <h2 id={m.id}>{m.titel}</h2>
                {m.absaetze.map((a) => (
                  <p key={a}>{a}</p>
                ))}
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
      ))}

      <section className="abschnitt abschnitt--nebel abschnitt--eng news-folgt" aria-label="Ausblick">
        <div className="rahmen">
          <p className="titel-2">Weitere News folgen in Kürze</p>
        </div>
      </section>
    </Seite>
  );
}
