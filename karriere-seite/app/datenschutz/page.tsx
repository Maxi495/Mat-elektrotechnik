import type { Metadata } from "next";

import { CookieKnopf } from "@/bausteine/CookieBanner";
import { firma } from "@/daten/firma";
import { mitGoogle } from "@/lib/messung";

export const metadata: Metadata = { title: "Datenschutzerklärung" };

/** Datenschutzerklärung der Bewerbungsseite mit Hinweisen für Bewerber. Schwesterfassung: app/datenschutz der Hauptseite. Rechtlich noch nicht geprüft. */
export default function Datenschutz() {
  return (
    <section className="abschnitt recht">
      <div className="rahmen">
        <h1>Datenschutzerklärung</h1>
        <div className="rechtstext">
        <p>
          Diese Erklärung gilt für die Bewerbungsseite der {firma.name}. Du kannst die Seite nutzen, ohne uns
          deinen Namen zu nennen. Angaben im Bewerbungsformular sind freiwillig. Stand: Dezember 2026.
        </p>

        <h2>Verantwortlich</h2>
        <p>
          {firma.name}, {firma.adresse.strasse}, {firma.adresse.plz} {firma.adresse.ort}
          <br />
          Telefon: <a href={firma.telefon.href}>{firma.telefon.anzeige}</a>
          <br />
          E-Mail: <a href={`mailto:${firma.email}`}>{firma.email}</a>
        </p>
        <p>Ansprechpartner für den Datenschutz: {firma.geschaeftsfuehrer}</p>

        <h2>Aufruf dieser Webseite</h2>
        <p>
          Wenn du diese Webseite aufrufst, verarbeitet der Server technisch notwendige Daten: deine
          IP-Adresse, Datum und Uhrzeit, die aufgerufene Adresse, die zuvor besuchte Seite und Angaben zu
          Browser und Betriebssystem. Das ist nötig, um dir die Seite auszuliefern und ihren sicheren
          Betrieb zu gewährleisten (Art. 6 Abs. 1 Buchstabe f DSGVO).
        </p>
        <p>
          Die Webseite liegt bei der Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, USA.
          Vercel verarbeitet die Daten in unserem Auftrag und auch in den USA. Vercel ist nach dem EU-US
          Data Privacy Framework zertifiziert (Art. 45 DSGVO). Mehr dazu in der{" "}
          <a href="https://vercel.com/legal/privacy-policy" rel="noopener" target="_blank">
            Datenschutzerklärung von Vercel
          </a>
          .
        </p>

        <h2>Deine Bewerbung</h2>
        <p>
          Wenn du dich über das Formular bewirbst, verarbeiten wir, was du einträgst und hochlädst: die
          gewünschte Stelle, deinen Namen, Telefonnummer oder E-Mail-Adresse und, wenn du sie angibst,
          Wohnort, Ausbildung, Berufserfahrung, Nachricht, Lebenslauf, Anschreiben und Zeugnisse. Das
          Gleiche gilt, wenn du dich per E-Mail oder Telefon bewirbst.
        </p>
        <p>
          Wir nutzen diese Angaben nur, um über deine Bewerbung zu entscheiden und dich zu erreichen.
          Grundlage sind Art. 6 Abs. 1 Buchstabe b DSGVO und § 26 BDSG, dazu deine Einwilligung im Formular
          (Art. 6 Abs. 1 Buchstabe a DSGVO). Im Betrieb sehen sie nur die Personen, die über die Bewerbung
          entscheiden.
        </p>
        <p>
          Das Formular schickt deine Angaben als E-Mail an uns. Auf dieser Webseite werden sie nicht
          gespeichert. Deine IP-Adresse nutzt der Server kurzzeitig, um übermäßig viele Einsendungen zu
          begrenzen.
        </p>
        <p>
          Für den Versand dieser E-Mail nutzen wir Resend, einen Dienst der Plus Five Five, Inc., 2261 Market
          Street #5039, San Francisco, CA 94114, USA. Resend verarbeitet deine Angaben und hochgeladene
          Unterlagen in unserem Auftrag und speichert sie in den USA, nach eigenen Angaben 30 Tage lang. Der
          Anbieter ist nach dem EU-US Data Privacy Framework zertifiziert (Art. 45 DSGVO). Zusätzlich gelten die
          Standardvertragsklauseln der EU-Kommission (Art. 46 DSGVO). Mehr dazu in der{" "}
          <a href="https://resend.com/legal/privacy-policy" rel="noopener" target="_blank">
            Datenschutzerklärung von Resend
          </a>
          .
        </p>
        <p>
          Kommt es zu einer Anstellung, übernehmen wir die Unterlagen in die Personalakte. Sonst löschen wir
          sie nach Abschluss des Verfahrens und Ablauf der Fristen für mögliche Ansprüche. Du bist nicht
          verpflichtet, uns Angaben zu machen. Ohne Kontaktdaten können wir dir aber nicht antworten.
        </p>
        <p>
          Deine Einwilligung kannst du jederzeit widerrufen, zum Beispiel per E-Mail an{" "}
          <a href={`mailto:${firma.email}`}>{firma.email}</a>.
        </p>

        <h2>Reichweitenmessung</h2>
        <p>
          Wir möchten wissen, wie viele Menschen unsere Webseite besuchen und welche Seiten sie ansehen.
          Dafür setzen wir{" "}
          {mitGoogle
            ? "Google Analytics und Vercel Analytics ein. Beide starten nur, wenn du im Cookie-Banner zustimmst."
            : "Vercel Analytics ein. Es startet nur, wenn du im Cookie-Banner zustimmst."}{" "}
          Lehnst du ab, wird nichts davon geladen. Grundlage ist deine
          Einwilligung (Art. 6 Abs. 1 Buchstabe a DSGVO, § 25 Abs. 1 TDDDG).
        </p>
        <p>
          Du kannst deine Entscheidung jederzeit ändern oder widerrufen:{" "}
          <CookieKnopf className="cookies__link" />. Die Verarbeitung bis zum Widerruf bleibt rechtmäßig.
        </p>

        {/* Steht nur da, wenn eine Mess-ID eingetragen ist (googleAnalytics in daten/firma.ts). */}
        {mitGoogle ? (
          <>
            <h2>Google Analytics</h2>
            <p>
              Anbieter ist die Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland. Google
              Analytics setzt Cookies (_ga und _ga_ mit einer Kennung), die bis zu zwei Jahre im Browser
              bleiben. Erfasst werden zum Beispiel aufgerufene Seiten, Zeitpunkt und Dauer des Besuchs, die
              zuvor besuchte Seite, ungefährer Standort sowie Angaben zu Browser und Gerät. Deine IP-Adresse
              speichert Google Analytics nach Angaben von Google nicht. Werbefunktionen haben wir abgeschaltet.
            </p>
            <p>
              Google kann die Daten auch in den USA bei der Google LLC verarbeiten. Sie ist nach dem
              EU-US Data Privacy Framework zertifiziert (Art. 45 DSGVO). Nutzungsdaten einzelner Besucher
              bewahrt Google Analytics höchstens 14 Monate auf. Mehr dazu in der{" "}
              <a href="https://policies.google.com/privacy?hl=de" rel="noopener" target="_blank">
                Datenschutzerklärung von Google
              </a>
              .
            </p>
          </>
        ) : null}

        <h2>Vercel Analytics</h2>
        <p>
          Anbieter ist die Vercel Inc., bei der auch diese Webseite liegt. Vercel Analytics setzt keine
          Cookies. Erfasst werden aufgerufene Seiten, die zuvor besuchte Seite, das Land und Angaben zu
          Browser, Betriebssystem und Gerät. Um Besuche zu zählen, bildet Vercel aus der Anfrage einen
          Kennwert, der nach Angaben von Vercel spätestens nach 24 Stunden verworfen wird. Du wirst
          dadurch nicht über mehrere Tage oder andere Webseiten hinweg wiedererkannt.
        </p>

        <h2>Cookies und Speicher im Browser</h2>
        <p>
          {mitGoogle
            ? "Cookies setzt diese Webseite nur, wenn du der Reichweitenmessung zustimmst, und dann nur die von Google Analytics. Cookies für Werbung gibt es nicht."
            : "Diese Webseite setzt keine Cookies."}{" "}
          Deine Entscheidung im Cookie-Banner merken
          wir uns zwölf Monate im Speicher deines Browsers (§ 25 Abs. 2 TDDDG).
        </p>

        <h2>Schriften, Videos und Links</h2>
        <p>
          Schriften und Videos liegen auf dem eigenen Server dieser Webseite. Inhalte anderer Anbieter sind
          nicht eingebettet.
        </p>

        <h2>Deine Rechte</h2>
        <p>Du hast das Recht,</p>
        <ul>
          <li>Auskunft über deine bei uns gespeicherten Daten zu erhalten,</li>
          <li>unrichtige Daten berichtigen zu lassen,</li>
          <li>deine Daten löschen oder die Verarbeitung einschränken zu lassen,</li>
          <li>der Verarbeitung zu widersprechen,</li>
          <li>deine Daten in einem gängigen Format zu erhalten,</li>
          <li>eine erteilte Einwilligung jederzeit zu widerrufen.</li>
        </ul>
        <p>
          Beruht eine Verarbeitung auf unserem berechtigten Interesse, kannst du ihr aus Gründen
          widersprechen, die sich aus deiner besonderen Situation ergeben (Art. 21 DSGVO).
        </p>
        <p>
          Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde beschweren. Für uns zuständig ist
          das Bayerische Landesamt für Datenschutzaufsicht, Promenade 18, 91522 Ansbach,{" "}
          <a href="https://www.lda.bayern.de" rel="noopener" target="_blank">
            www.lda.bayern.de
          </a>
          .
        </p>
        </div>
      </div>
    </section>
  );
}
