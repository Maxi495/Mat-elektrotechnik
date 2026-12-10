/** Vorläufige Startseite. Aufbau und Gestaltung folgen. */
const stellen = "https://matelektrotechnik.vercel.app/karriere";

export default function Startseite() {
  return (
    <main className="platzhalter">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-mat.svg" alt="Mat-Elektrotechnik" width={1184} height={619} />
      <h1>Karriere bei Mat-Elektrotechnik</h1>
      <p>Diese Seite entsteht gerade. Die offenen Stellen finden Sie bis dahin auf unserer Webseite.</p>
      <a className="knopf" href={stellen}>
        Offene Stellen ansehen
      </a>
    </main>
  );
}
