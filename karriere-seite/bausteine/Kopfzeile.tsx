import { Zeichen } from "./Zeichen";

/** Sprungziele auf der Startseite. Mit "/" davor, damit sie später auch von Unterseiten aus stimmen. */
const punkte = [
  { name: "Gründe", ziel: "/#gruende" },
  { name: "Stellen", ziel: "/#stellen" },
  { name: "Film", ziel: "/#film" },
];

/** Kopfzeile: weiß auf jeder Seite, damit das Logo immer auf Weiß steht. Logo links, Bewerbung rechts. */
export function Kopfzeile() {
  return (
    <header className="kopf">
      <div className="kopf__innen">
        <a className="kopf__logo" href="/#oben" aria-label="Mat-Elektrotechnik Karriere, zum Seitenanfang">
          {/* Das Logo ist eine SVG-Datei, die Bildoptimierung von Next.js bringt hier nichts. */}
          <img src="/logo-mat.svg" alt="" width={115} height={60} />
        </a>
        <nav className="kopf__nav" aria-label="Abschnitte der Seite">
          <ul>
            {punkte.map((p) => (
              <li key={p.ziel}>
                <a className="kopf__link" href={p.ziel}>
                  <span>{p.name}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <a className="knopf knopf--haupt knopf--klein" href="/#bewerbung">
          <Zeichen name="stecker" className="knopf__stecker" />
          <span className="knopf__text">Jetzt bewerben</span>
        </a>
      </div>
    </header>
  );
}
