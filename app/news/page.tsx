import type { Metadata } from "next";
import Image from "next/image";

import { Seite } from "@/bausteine/Geruest";
import { meldungen, type Foto, type Meldung } from "@/daten/news";
import { seitenMeta } from "@/lib/seo";

export const metadata: Metadata = seitenMeta({
  titel: "News | Mat-Elektrotechnik",
  beschreibung:
    "Neues von Mat-Elektrotechnik aus Germering: Mitarbeit am Haus des Jahres 2025, der Markenpreis ELMAR 2023 und weitere Meldungen aus dem Betrieb.",
  pfad: "/news",
});

/**
 * News (Wunsch des Auftraggebers vom 10.12.2026). Das Foto der neuesten Meldung steht groß ganz oben, bei zwei Fotos
 * nebeneinander, erst darunter folgt der Text. Ältere Meldungen folgen darunter, jede mit ihren Fotos (seit 13.12.2026).
 */
export default function News() {
  const [neueste] = meldungen;
  const kopf = [neueste.bild, ...(neueste.bildDaneben ? [neueste.bildDaneben] : [])];
  return (
    <Seite>
      <div className={kopf.length > 1 ? "news-bild news-bild--paar" : "news-bild"}>
        {kopf.map((b, i) => (
          <div className="news-bild__teil" key={b.alt}>
            <Image
              src={b.src}
              alt={b.alt}
              fill
              sizes={kopf.length > 1 ? "50vw" : "100vw"}
              loading="eager"
              fetchPriority={i === 0 ? "high" : undefined}
              style={b.ausschnitt ? { objectPosition: b.ausschnitt } : undefined}
            />
            <Nachweis foto={b} />
          </div>
        ))}
      </div>

      <section className="abschnitt abschnitt--eng" aria-labelledby="news-titel">
        <div className="rahmen">
          <h1 id="news-titel">News</h1>
          {meldungen.map((m, i) => (
            <Artikel m={m} mitBild={i > 0} key={m.id} />
          ))}
          <p className="meldung__folgt">Weitere News folgen in Kürze</p>
        </div>
      </section>
    </Seite>
  );
}

/** Eine Meldung. Die neueste zeigt ihr Hauptfoto schon oben im Kopfbild, ältere zeigen es hier über den weiteren Fotos. */
function Artikel({ m, mitBild }: { m: Meldung; mitBild: boolean }) {
  const fotos = mitBild ? [m.bild, ...m.weitere] : m.weitere;
  return (
    <article className="meldung" aria-labelledby={m.id}>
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
      </div>
      <div className={mitBild ? "meldung__weitere meldung__weitere--mit-haupt" : "meldung__weitere"}>
        {fotos.map((b, i) => (
          <div className="bildrahmen" key={b.alt}>
            <Image
              src={b.src}
              alt={b.alt}
              sizes={mitBild && i === 0 ? "(min-width: 1024px) 80vw, 92vw" : "(min-width: 1024px) 40vw, 92vw"}
            />
            <Nachweis foto={b} />
          </div>
        ))}
      </div>
    </article>
  );
}

function Nachweis({ foto }: { foto: Foto }) {
  return foto.nachweis ? <small className="bildnachweis">{foto.nachweis}</small> : null;
}
