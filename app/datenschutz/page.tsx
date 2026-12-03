import type { Metadata } from "next";

import { Offen } from "@/bausteine/Fliesstext";
import { Abschlussband, Seite, Seitenkopf } from "@/bausteine/Geruest";
import { adresszeile, firma } from "@/daten/firma";
import { assistentAktiv } from "@/lib/assistent/schalter";
import { googleKartenSchluessel } from "@/lib/googlekarte";
import { seitenMeta } from "@/lib/seo";

export const metadata: Metadata = seitenMeta({
  titel: "Datenschutz | Mat-Elektrotechnik GmbH Germering",
  beschreibung:
    "Datenschutzerklärung der Mat-Elektrotechnik GmbH: welche Daten diese Webseite verarbeitet, zu welchem Zweck und welche Rechte Sie haben.",
  pfad: "/datenschutz",
});

/**
 * Datenschutzerklärung als Entwurf für die neue Seite.
 * Sie beschreibt, was diese Seite technisch tatsächlich tut. Die Erklärung der alten Seite wurde nicht
 * übernommen, weil sie Dienste nennt, die es hier nicht gibt (Kontext.md, 4.19 und 6).
 * Vor dem Start rechtlich prüfen lassen.
 */
export default function Datenschutz() {
  return (
    <Seite>
      <Seitenkopf krumen={[{ name: "Datenschutz", pfad: "/datenschutz" }]} titel="Datenschutzerklärung" />

      <section className="abschnitt abschnitt--eng abschnitt--ohne-oben">
        <div className="rahmen">
          <div className="rechtstext">
            <p>
              <Offen>Entwurf. Datenschutzerklärung vor dem Start rechtlich prüfen lassen und Datum ergänzen</Offen>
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
              Die Webseite wird bei Vercel Inc. betrieben. <Offen>Auftragsverarbeitung mit Vercel, Serverstandort und Speicherdauer der Protokolle</Offen>
            </p>

            <h2>Anfrage- und Bewerbungsformular</h2>
            <p>
              Wenn Sie uns über ein Formular schreiben, verarbeiten wir die Angaben, die Sie eintragen:
              Ihr Anliegen, Ihren Namen, Telefonnummer oder E-Mail-Adresse, auf Wunsch Postleitzahl oder Ort
              und eine hochgeladene Datei. Wir nutzen diese Angaben nur, um Ihre Anfrage oder Bewerbung zu
              bearbeiten. Grundlage ist Ihre Einwilligung (Art. 6 Abs. 1 Buchstabe a DSGVO), bei
              Anfragen zu einem Auftrag auch Art. 6 Abs. 1 Buchstabe b DSGVO, bei Bewerbungen
              § 26 BDSG.
            </p>
            <p>
              Das Formular schickt Ihre Angaben als E-Mail an uns. Sie werden auf dieser Webseite nicht
              gespeichert. <Offen>E-Mail-Dienstleister und Speicherdauer von Anfragen und Bewerbungen</Offen>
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
                  <Offen>Vertragspartner bei Anthropic, Rechtsgrundlage, Auftragsverarbeitung, Übermittlung in Länder außerhalb der EU und Speicherdauer bei Anthropic</Offen>
                </p>
              </>
            ) : null}

            {/* Steht nur da, wenn die Karte von Google Maps eingebaut ist (lib/googlekarte.ts). */}
            {googleKartenSchluessel ? (
              <>
                <h2>Karte von Google Maps</h2>
                <p>
                  Beim Einzugsgebiet können Sie eine Karte von Google Maps laden. Sie lädt erst, wenn Sie auf
                  „Karte laden“ klicken. Vorher geht von dieser Webseite nichts an Google. Mit dem Klick
                  ruft Ihr Browser die Karte direkt bei Google ab. Google erhält dabei Ihre IP-Adresse,
                  Angaben zu Browser und Gerät und die Angabe, von welcher Webseite der Abruf kommt. Die
                  Karte lädt weitere Dateien von Google nach, zum Beispiel Kartenbilder und Schriften.
                </p>
                <p>
                  Wenn Sie eine Adresse eintippen, gehen Ihre Eingabe und der gewählte Ort an Google. Daraus
                  berechnet Google die Strecke von unserem Betrieb zu diesem Ort und die Fahrzeit mit dem
                  aktuellen Verkehr. Diese Webseite speichert weder Ihre Eingabe noch das Ergebnis.
                </p>
                <p>
                  Grundlage ist Ihre Einwilligung (Art. 6 Abs. 1 Buchstabe a DSGVO), die Sie mit dem Klick
                  geben. Sie gilt, bis Sie den Tab schließen. Mit „Google Maps wieder ausschalten“ unter
                  der Karte nehmen Sie sie sofort zurück.
                </p>
                <p>
                  <Offen>Vertragspartner bei Google, Übermittlung in Länder außerhalb der EU, Speicherdauer bei Google, Cookies und Speicher von Google im Browser und Verweis auf die Datenschutzerklärung von Google</Offen>
                </p>
              </>
            ) : null}

            <h2>Cookies und Speicher im Browser</h2>
            <p>
              Diese Webseite setzt keine Cookies zur Reichweitenmessung oder Werbung. Im Speicher Ihres
              Browsers merken wir uns zwei Dinge, die nur auf Ihrem Gerät bleiben: ob Sie den Lichtschalter
              in der Fußzeile auf „Licht aus“ gestellt haben und ob die Eingangsbewegung der Startseite
              in diesem Besuch schon gelaufen ist. Beides dient allein der Darstellung.
              {assistentAktiv
                ? " Wenn Sie den KI-Assistenten nutzen, kommt Ihr Gespräch mit ihm dazu, bis Sie den Tab schließen."
                : null}
              {googleKartenSchluessel
                ? " Wenn Sie die Karte von Google Maps laden, merken wir uns Ihre Zustimmung, bis Sie den Tab schließen."
                : null}
            </p>

            <h2>Schriften, Karten und andere Dienste</h2>
            <p>
              Die Schriften dieser Webseite liegen auf dem eigenen Server. Die Webseite selbst lädt keine
              Schriften von Google oder anderen Anbietern nach.{" "}
              {googleKartenSchluessel
                ? "Die Karte von Google Maps lädt erst nach Ihrem Klick, siehe oben. Videos anderer Anbieter sind nicht eingebettet."
                : "Karten und Videos anderer Anbieter sind nicht eingebettet."}
            </p>
            <p>
              Links zu Google Maps, zum Google-Profil und zu Facebook öffnen die Seiten dieser Anbieter.
              Erst wenn Sie einen solchen Link anklicken, verarbeitet der jeweilige Anbieter Daten.
            </p>
            <p>
              <Offen>Falls Reichweitenmessung gewünscht ist: Dienst, Einwilligung und Text ergänzen</Offen>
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
              Außerdem können Sie sich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel
              beim Bayerischen Landesamt für Datenschutzaufsicht.
            </p>
          </div>
        </div>
      </section>

      {/* Keine Seite endet ohne nächsten Schritt (Informationsarchitektur.md, 15; Design.md, 9.14). */}
      <Abschlussband titel="Sie haben eine Frage an Mat-Elektrotechnik?" text="Schreiben Sie uns, was Sie vorhaben, oder rufen Sie an." />
    </Seite>
  );
}
