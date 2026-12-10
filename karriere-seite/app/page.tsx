import Image from "next/image";
import { preload } from "react-dom";

import { Auftakt } from "@/bausteine/Auftakt";
import { Film } from "@/bausteine/Film";
import { Zeichen } from "@/bausteine/Zeichen";
import { filme, firma } from "@/daten/firma";
import { bewerbungsSchritte, offeneStellen, vorteile, zahlwort } from "@/daten/stellen";

import besprechung from "@/bilder/film/besprechung.jpg";
import elmar from "@/bilder/film/elmar-preis.jpg";
import handgriff from "@/bilder/film/handgriff.jpg";
import werkstatt from "@/bilder/film/werkstatt-nah.jpg";

/** Sichtbarer Platzhalter für fehlende Inhalte, wie auf der Hauptseite. Suche im Code nach "Offen". */
function Offen({ children }: { children: string }) {
  return <mark className="offen">[OFFEN: {children}]</mark>;
}

/**
 * Startseite der Karriere-Seite. Grober Aufbau vom 10.12.2026 nach der Vorlage des Auftraggebers:
 * Video oben, Auszeichnungen, Gründe, Stellen, Bewerbung, langer Film ganz unten.
 * Formular, eigene Stellenseiten und Zertifikate folgen. Bis dahin stehen sichtbare Platzhalter.
 */
export default function Startseite() {
  // Das Standbild des Auftakts ist das größte Bild im ersten Bildschirm und soll früh laden.
  preload(filme.vorschau.standbild, { as: "image", fetchPriority: "high" });

  return (
    <>
      {/* 1. Auftakt: Bildfolge aus den Filmen, per Klick der Kurzfilm mit Ton */}
      <Auftakt
        zeilen={["Wir suchen", "Verstärkung"]}
        vorspann="Elektroinstallateure, Projektleiter und Auszubildende: Kommen Sie in unser Team in Germering."
        fakten={[
          `Elektro-Meisterbetrieb seit ${firma.gegruendet}`,
          `${firma.mitarbeiter} Mitarbeiter und ${firma.lehrlinge} Lehrlinge`,
          `${firma.adresse.strasse}, ${firma.adresse.ort}`,
        ]}
        vorschau={filme.vorschau}
        film={filme.kurz}
      />

      <div className="strecke">
        <div className="leitung" aria-hidden="true">
          <span className="leitung__bahn" />
          <span className="leitung__strom" />
        </div>

        {/* 2. Auszeichnungen und Zertifikate. Die Zertifikate liefert der Betrieb nach. */}
        <section
          className="abschnitt abschnitt--eng abschnitt--siegel"
          id="auszeichnungen"
          aria-labelledby="auszeichnungen-titel"
        >
          <span className="abschnitt__knoten" aria-hidden="true" />
          <div className="rahmen">
            <div className="abschnitt__kopf">
              <h2 className="titel-3" id="auszeichnungen-titel">
                Auszeichnungen und Zertifikate
              </h2>
            </div>
            <ul className="siegelreihe">
              <li className="siegel siegel--echt">
                <div className="siegel__bild">
                  <Image
                    src={elmar}
                    alt="Preis ELMAR 2023: Kupferwürfel auf einem Sockel aus Beton"
                    fill
                    sizes="88px"
                  />
                </div>
                <div>
                  <p className="siegel__name">{firma.auszeichnung.name}</p>
                  <p className="klein">{firma.auszeichnung.text}</p>
                </div>
              </li>
              {[1, 2, 3].map((n) => (
                <li className="siegel siegel--offen" key={n}>
                  <Zeichen name="siegel" />
                  <span>Zertifikat</span>
                </li>
              ))}
            </ul>
            <p className="klein">
              <Offen>Zertifikate vom Betrieb, drei Plätze sind vorgesehen</Offen>
            </p>
          </div>
        </section>

        {/* 3. Warum hier arbeiten */}
        <section className="abschnitt abschnitt--nebel" id="gruende" aria-labelledby="gruende-titel">
          <span className="abschnitt__knoten" aria-hidden="true" />
          <div className="rahmen">
            <div className="gruende">
              <div className="abschnitt__kopf">
                <h2 id="gruende-titel">{zahlwort(vorteile.length)} Gründe, bei uns zu arbeiten</h2>
                <p className="vorspann">
                  Wir wachsen und suchen Menschen, die Elektrotechnik können und Freude am Kundenkontakt
                  haben.
                </p>
              </div>
              <ul className="aussagen">
                {vorteile.map((v) => (
                  <li key={v.titel}>
                    <h3>{v.titel}</h3>
                    <p>{v.text}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="bildpaar">
              <div className="bildrahmen">
                <Image
                  src={werkstatt}
                  alt="Drei Kollegen von Mat-Elektrotechnik arbeiten in der Werkstatt an einer Übungswand mit Sicherungen"
                  fill
                  sizes="(min-width: 768px) 55vw, 92vw"
                />
              </div>
              <div className="bildrahmen">
                <Image
                  src={handgriff}
                  alt="Hände schließen eine Leitung an einer Dose auf der Übungswand an"
                  fill
                  sizes="(min-width: 768px) 38vw, 92vw"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 4. Offene Stellen. Eigene Stellenseiten folgen, bis dahin führen die Kacheln zur Bewerbung. */}
        <section className="abschnitt" id="stellen" aria-labelledby="stellen-titel">
          <span className="abschnitt__knoten" aria-hidden="true" />
          <div className="rahmen">
            <div className="abschnitt__kopf">
              <h2 id="stellen-titel">{zahlwort(offeneStellen.length)} offene Stellen in Germering</h2>
            </div>
            <ul className="stellen">
              {offeneStellen.map((s) => (
                <li key={s.id}>
                  <a className="stelle" href="#bewerbung">
                    <h3 className="stelle__titel">{s.titel}</h3>
                    <p className="stelle__kurz">{s.kurz}</p>
                    <span className="stelle__fuss">
                      <span className="marke">{s.art}</span>
                      <span className="stelle__pfeil">
                        <Zeichen name="pfeil" />
                      </span>
                    </span>
                  </a>
                </li>
              ))}
              <li>
                <a className="stelle stelle--frei" href="#bewerbung">
                  <h3 className="stelle__titel">Keine passende Stelle dabei?</h3>
                  <p className="stelle__kurz">
                    Bewerben Sie sich trotzdem. Name und eine Telefonnummer oder E-Mail-Adresse genügen.
                  </p>
                  <span className="stelle__fuss">
                    <span className="marke">Initiativbewerbung</span>
                    <span className="stelle__pfeil">
                      <Zeichen name="pfeil" />
                    </span>
                  </span>
                </a>
              </li>
            </ul>
          </div>
        </section>

        {/* 5. Bewerbung: Ablauf und der Platz für das Formular */}
        <section className="abschnitt abschnitt--nebel" id="bewerbung" aria-labelledby="bewerbung-titel">
          <span className="abschnitt__knoten" aria-hidden="true" />
          <div className="rahmen">
            <div className="abschnitt__kopf">
              <h2 id="bewerbung-titel">In drei Schritten zum neuen Arbeitsplatz</h2>
            </div>
            <div className="bewerbung">
              <ol className="schritte">
                {bewerbungsSchritte.map((s, i) => (
                  <li className="schritt" key={s.titel}>
                    <span className="schritt__ziffer" aria-hidden="true">
                      {i + 1}
                    </span>
                    <h3>{s.titel}</h3>
                    <p>{s.text}</p>
                  </li>
                ))}
              </ol>
              <div className="karte">
                <div className="formularplatz">
                  <Zeichen name="brief" groesse="gross" />
                  <p>
                    <Offen>Bewerbungsformular folgt</Offen>
                  </p>
                </div>
                <h3>Direkt Kontakt aufnehmen</h3>
                <p>
                  Rufen Sie an oder schreiben Sie uns. Name und eine Telefonnummer oder E-Mail-Adresse
                  genügen, den Rest klären wir im Gespräch.
                </p>
                <div className="reihe-knoepfe">
                  <a className="knopf knopf--haupt" href={firma.telefon.href}>
                    <Zeichen name="stecker" className="knopf__stecker" />
                    <span className="knopf__text">{firma.telefon.anzeige} anrufen</span>
                  </a>
                  <a className="knopf knopf--zweit" href={`mailto:${firma.email}?subject=Bewerbung`}>
                    <span className="knopf__text">E-Mail schreiben</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Der lange Film, ganz unten */}
        <section className="abschnitt abschnitt--ende" id="film" aria-labelledby="film-titel">
          <span className="abschnitt__knoten" aria-hidden="true" />
          <div className="rahmen">
            <div className="abschnitt__kopf">
              <h2 id="film-titel">Mat-Elektrotechnik im Film</h2>
              <p className="vorspann">
                In gut sechs Minuten erzählen Geschäftsführer, Kollegen und ein Auszubildender, wie bei uns
                gearbeitet wird.
              </p>
            </div>
            <Film
              datei={filme.lang.datei}
              dauer={filme.lang.dauer}
              bild={besprechung}
              name={`Firmenfilm über Mat-Elektrotechnik, ${filme.lang.dauer} Minuten`}
            />
            <div className="schluss">
              <p className="telefonzeile">
                Lieber gleich sprechen?
                <a href={firma.telefon.href}>
                  <Zeichen name="telefon" />
                  <span className="ziffern">{firma.telefon.anzeige}</span>
                </a>
              </p>
              <a className="knopf knopf--haupt" href="#bewerbung">
                <Zeichen name="stecker" className="knopf__stecker" />
                <span className="knopf__text">Jetzt bewerben</span>
              </a>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
