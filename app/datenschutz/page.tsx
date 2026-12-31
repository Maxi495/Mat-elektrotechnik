import type { Metadata } from "next";

import { CookieKnopf } from "@/bausteine/CookieBanner";
import { Abschlussband, Seite, Seitenkopf } from "@/bausteine/Geruest";
import { adresszeile, firma } from "@/daten/firma";
import { assistentAktiv } from "@/lib/assistent/schalter";
import { mitGoogle } from "@/lib/messung";
import { seitenMeta } from "@/lib/seo";

export const metadata: Metadata = seitenMeta({
  titel: "Datenschutz | Mat-Elektrotechnik",
  beschreibung:
    "Datenschutzerklärung der Mat-Elektrotechnik GmbH: welche Daten diese Webseite verarbeitet, zu welchem Zweck und welche Rechte Sie haben.",
  pfad: "/datenschutz",
});

/**
 * Datenschutzerklärung. Sie beschreibt, was diese Seite technisch tatsächlich tut. Aus der Erklärung der alten Seite
 * (mat-elektrotechnik.de/de/datenschutz-1, Stand 24.12.2026) ist übernommen, was hier noch stimmt. Ihre Dienste
 * (Hetzner, Cloudflare, Schriften von Google und andere) gibt es hier nicht.
 * Die Bewerbungsseite hat eine eigene Fassung (karriere-seite/app/datenschutz). Rechtlich noch nicht geprüft.
 */
export default function Datenschutz() {
  return (
    <Seite>
      <Seitenkopf krumen={[{ name: "Datenschutz", pfad: "/datenschutz" }]} titel="Datenschutzerklärung" />

      <section className="abschnitt abschnitt--eng abschnitt--ohne-oben">
        <div className="rahmen">
          <div className="rechtstext">
            <p>
              Wir nehmen den Schutz Ihrer personenbezogenen Daten ernst. Sie können diese Webseite nutzen, ohne
              uns Ihren Namen oder andere Angaben zu Ihrer Person zu nennen. Wo wir danach fragen, ist die
              Angabe freiwillig. Stand: Dezember 2026.
            </p>

            <h2>Verantwortlich</h2>
            <p>
              {firma.name}, {adresszeile}
              <br />
              Telefon: <a href={firma.telefon.href}>{firma.telefon.international}</a>
              <br />
              E-Mail: <a href={`mailto:${firma.email}`}>{firma.email}</a>
            </p>
            <p>Ansprechpartner für den Datenschutz: {firma.geschaeftsfuehrer}</p>

            <h2>Aufruf dieser Webseite</h2>
            <p>
              Wenn Sie diese Webseite aufrufen, verarbeitet der Server technisch notwendige Daten: Ihre
              IP-Adresse, Datum und Uhrzeit, die aufgerufene Adresse, die zuvor besuchte Seite und Angaben
              zu Browser und Betriebssystem. Das ist nötig, um Ihnen die Seite auszuliefern und ihren
              sicheren Betrieb zu gewährleisten (Art. 6 Abs. 1 Buchstabe f DSGVO).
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

            <h2>Anfrageformular</h2>
            <p>
              Wenn Sie uns über das Formular schreiben, verarbeiten wir die Angaben, die Sie eintragen: die
              gewünschten Leistungen, Ihre Nachricht, Ihren Namen, Telefonnummer oder E-Mail-Adresse. Dazu
              kommt, was Sie freiwillig angeben: Postleitzahl oder Ort, ob Sie als Privatkunde, Gewerbe oder
              Hausverwaltung anfragen, Ihre Firma, eine passende Zeit für den Rückruf und eine hochgeladene
              Datei. Mitgeschickt wird auch, auf welcher Seite Sie das Formular ausgefüllt haben. Wir nutzen
              diese Angaben nur, um Ihre Anfrage zu bearbeiten. Grundlage ist Ihre Einwilligung (Art. 6 Abs. 1
              Buchstabe a DSGVO), bei Anfragen zu einem Auftrag auch Art. 6 Abs. 1 Buchstabe b DSGVO.
            </p>
            <p>
              Das Formular schickt Ihre Angaben als E-Mail an uns. Auf dieser Webseite werden sie nicht
              gespeichert. Ihre IP-Adresse nutzt der Server kurzzeitig, um übermäßig viele Einsendungen zu
              begrenzen. Wir löschen Ihre Angaben, sobald wir sie nicht mehr brauchen und keine gesetzlichen
              Aufbewahrungspflichten bestehen.
            </p>
            <p>
              Bewerbungen laufen über unsere eigene Bewerbungsseite. Dort gilt{" "}
              <a href={`${firma.bewerbungsseite}/datenschutz`}>deren Datenschutzerklärung</a>.
            </p>
            <p>
              Für den Versand dieser E-Mail nutzen wir Resend, einen Dienst der Plus Five Five, Inc., 2261 Market
              Street #5039, San Francisco, CA 94114, USA. Resend verarbeitet Ihre Angaben und eine hochgeladene
              Datei in unserem Auftrag und speichert sie in den USA, nach eigenen Angaben 30 Tage lang. Der Anbieter
              ist nach dem EU-US Data Privacy Framework zertifiziert (Art. 45 DSGVO). Zusätzlich gelten die
              Standardvertragsklauseln der EU-Kommission (Art. 46 DSGVO). Mehr dazu in der{" "}
              <a href="https://resend.com/legal/privacy-policy" rel="noopener" target="_blank">
                Datenschutzerklärung von Resend
              </a>
              .
            </p>
            <p>
              Sie sind nicht verpflichtet, uns diese Angaben zu machen. Ohne sie können wir Ihr Anliegen aber
              nicht bearbeiten.
            </p>
            <p>
              Ihre Einwilligung können Sie jederzeit widerrufen, zum Beispiel per E-Mail an{" "}
              <a href={`mailto:${firma.email}`}>{firma.email}</a>.
            </p>

            <h2>Telefon und E-Mail</h2>
            <p>
              Wenn Sie uns anrufen oder eine E-Mail schreiben, verarbeiten wir Ihre Angaben, um Ihr
              Anliegen zu beantworten.
            </p>

            {/* Steht nur da, wenn der KI-Assistent eingeschaltet ist (lib/assistent/schalter.ts). */}
            {assistentAktiv ? (
              <>
                <h2>KI-Assistent</h2>
                <p>
                  Auf dieser Webseite können Sie einem KI-Assistenten Fragen stellen. Wenn Sie das tun,
                  verarbeitet der Server Ihre Frage, den bisherigen Verlauf des Gesprächs und die Angabe,
                  auf welcher Seite Sie gerade sind. Er übermittelt das an Anthropic, den Anbieter des
                  KI-Dienstes Claude, der daraus die Antwort erzeugt. Ihre IP-Adresse nutzt der Server
                  kurzzeitig, um übermäßig viele Anfragen zu begrenzen. An Anthropic gibt er sie nicht
                  weiter.
                </p>
                <p>
                  Auf dem Server speichert diese Webseite das Gespräch nicht. Damit es ein Neuladen der Seite
                  übersteht, liegt es im Speicher Ihres Browsers: nur auf Ihrem Gerät und nur, bis Sie den Tab
                  schließen oder ein neues Gespräch beginnen. Bitte geben Sie im Gespräch keine persönlichen
                  Daten ein. Die Antworten erzeugt eine KI. Sie können Fehler enthalten und sind keine
                  verbindliche Auskunft.
                </p>
                <p>
                  Grundlage ist unser berechtigtes Interesse, Ihre Fragen schnell zu beantworten (Art. 6 Abs. 1
                  Buchstabe f DSGVO). Anthropic verarbeitet die Daten auch in den USA. Mehr dazu in der{" "}
                  <a href="https://www.anthropic.com/legal/privacy" rel="noopener" target="_blank">
                    Datenschutzerklärung von Anthropic
                  </a>
                  .
                </p>
              </>
            ) : null}

            <h2>Reichweitenmessung</h2>
            <p>
              Wir möchten wissen, wie viele Menschen unsere Webseite besuchen und welche Seiten sie ansehen.
              Dafür setzen wir{" "}
              {mitGoogle
                ? "Google Analytics und Vercel Analytics ein. Beide starten nur, wenn Sie im Cookie-Banner zustimmen."
                : "Vercel Analytics ein. Es startet nur, wenn Sie im Cookie-Banner zustimmen."}{" "}
              Lehnen Sie ab, wird nichts davon geladen. Grundlage ist Ihre
              Einwilligung (Art. 6 Abs. 1 Buchstabe a DSGVO, § 25 Abs. 1 TDDDG).
            </p>
            <p>
              Sie können Ihre Entscheidung jederzeit ändern oder widerrufen:{" "}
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
                  zuvor besuchte Seite, ungefährer Standort sowie Angaben zu Browser und Gerät. Ihre IP-Adresse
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
              Kennwert, der nach Angaben von Vercel spätestens nach 24 Stunden verworfen wird. Sie werden
              dadurch nicht über mehrere Tage oder andere Webseiten hinweg wiedererkannt.
            </p>

            <h2>Cookies und Speicher im Browser</h2>
            <p>
              {mitGoogle
                ? "Cookies setzt diese Webseite nur, wenn Sie der Reichweitenmessung zustimmen, und dann nur die von Google Analytics. Cookies für Werbung gibt es nicht."
                : "Diese Webseite setzt keine Cookies."}{" "}
              Im Speicher Ihres Browsers merken wir
              uns drei Dinge, die nur auf Ihrem Gerät bleiben: Ihre Entscheidung im Cookie-Banner (für zwölf
              Monate), ob Sie den Lichtschalter in der Fußzeile auf „Licht aus“ gestellt haben und ob die
              Eingangsanimation der Startseite bei diesem Besuch schon gelaufen ist. Das ist nötig, damit die
              Seite so funktioniert, wie Sie es eingestellt haben (§ 25 Abs. 2 TDDDG).
              {assistentAktiv
                ? " Wenn Sie den KI-Assistenten nutzen, kommt Ihr Gespräch mit ihm dazu, bis Sie den Tab schließen."
                : null}
            </p>

            <h2>Schriften, Karten und andere Dienste</h2>
            <p>
              Die Schriften dieser Webseite liegen auf dem eigenen Server. Es werden keine Schriften von
              Google oder anderen Anbietern nachgeladen. Karten und Videos anderer Anbieter sind nicht
              eingebettet.
            </p>
            <p>
              Links zu Google Maps, zum Google-Profil, zu Facebook und zu Instagram öffnen die Seiten dieser Anbieter.
              Erst wenn Sie einen solchen Link anklicken, verarbeitet der jeweilige Anbieter Daten.
            </p>

            <h2>Ihre Rechte</h2>
            <p>Sie haben das Recht,</p>
            <ul>
              <li>Auskunft über Ihre bei uns gespeicherten Daten zu erhalten,</li>
              <li>unrichtige Daten berichtigen zu lassen,</li>
              <li>Ihre Daten löschen oder die Verarbeitung einschränken zu lassen,</li>
              <li>der Verarbeitung zu widersprechen,</li>
              <li>Ihre Daten in einem gängigen Format zu erhalten,</li>
              <li>eine erteilte Einwilligung jederzeit zu widerrufen.</li>
            </ul>
            <p>
              Beruht eine Verarbeitung auf unserem berechtigten Interesse, können Sie ihr aus Gründen
              widersprechen, die sich aus Ihrer besonderen Situation ergeben (Art. 21 DSGVO).
            </p>
            <p>
              Außerdem können Sie sich bei einer Datenschutz-Aufsichtsbehörde beschweren. Für uns zuständig ist
              das Bayerische Landesamt für Datenschutzaufsicht, Promenade 18, 91522 Ansbach,{" "}
              <a href="https://www.lda.bayern.de" rel="noopener" target="_blank">
                www.lda.bayern.de
              </a>
              .
            </p>
          </div>
        </div>
      </section>

      {/* Keine Seite endet ohne nächsten Schritt (Informationsarchitektur.md, 15; Design.md, 9.14). */}
      <Abschlussband titel="Sie haben eine Frage an Mat-Elektrotechnik?" text="Schreiben Sie uns, was Sie vorhaben, oder rufen Sie an." />
    </Seite>
  );
}
