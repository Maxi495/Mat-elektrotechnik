import Image from "next/image";
import { preload } from "react-dom";

import { Auftakt } from "@/bausteine/Auftakt";
import { Bewerbungsformular } from "@/bausteine/Bewerbungsformular";
import { Film } from "@/bausteine/Film";
import { Zeichen } from "@/bausteine/Zeichen";
import { filme, firma } from "@/daten/firma";
import { offeneStellen, zahlwort } from "@/daten/stellen";

import besprechung from "@/bilder/film/besprechung.jpg";
import elmar from "@/bilder/film/elmar-preis.jpg";
import handgriff from "@/bilder/film/handgriff.jpg";
import werkstatt from "@/bilder/film/werkstatt-nah.jpg";

/**
 * Startseite der Karriere-Seite, schlichte Fassung nach den Wünschen des Auftraggebers vom 10.12.2026:
 * Slogan über dem Film, Zertifikate, ein kurzer Text, zwei Bilder, vier Stellen, Bewerbung, langer Film.
 * Der Grund ist überall dasselbe helle Grau. Angesprochen wird mit "du", passend zum Slogan.
 */
export default function Startseite() {
  // Das Standbild des Auftakts ist das größte Bild im ersten Bildschirm und soll früh laden.
  preload(filme.vorschau.standbild, { as: "image", fetchPriority: "high" });

  return (
    <>
      {/* 1. Slogan, dahinter die Bildfolge aus den Filmen */}
      <Auftakt zeilen={firma.slogan} vorschau={filme.vorschau} />

      <div className="strecke">
        <div className="leitung" aria-hidden="true">
          <span className="leitung__bahn" />
          <span className="leitung__strom" />
        </div>

        {/* 2. Auszeichnungen. [OFFEN: Zertifikate vom Betrieb, drei Plätze sind vorgesehen] */}
        <section className="abschnitt abschnitt--siegel" id="auszeichnungen" aria-labelledby="auszeichnungen-titel">
          <span className="abschnitt__knoten" aria-hidden="true" />
          <div className="rahmen zweispalter">
            <h2 className="titel-3" id="auszeichnungen-titel">
              Auszeichnungen und Zertifikate
            </h2>
            <ul className="siegelreihe">
              <li className="siegel">
                <div className="siegel__feld">
                  <Image
                    src={elmar}
                    alt="Preis ELMAR 2023: Kupferwürfel auf einem Sockel aus Beton"
                    fill
                    sizes="(min-width: 900px) 170px, 44vw"
                  />
                </div>
                <p>{firma.auszeichnung}</p>
              </li>
              {[1, 2, 3].map((n) => (
                <li className="siegel siegel--offen" key={n}>
                  <div className="siegel__feld">
                    <Zeichen name="siegel" groesse="gross" />
                  </div>
                  <p>Zertifikat folgt</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 3. Wer wir sind, in einem kurzen Text. Der Inhalt sind die Vorteile aus den Stellenanzeigen. */}
        <section className="abschnitt abschnitt--ohne-oben abschnitt--ueber" aria-labelledby="ueber-titel">
          <span className="abschnitt__knoten" aria-hidden="true" />
          <div className="rahmen zweispalter">
            <h2 className="ueber__name" id="ueber-titel" aria-label={firma.kurzname}>
              <span>MAT</span>
              <span>Elektro-</span>
              <span>technik</span>
            </h2>
            <div className="ueber__text">
              <p>
                Wir sind ein Elektro-Meisterbetrieb in {firma.adresse.ort}, gegründet {firma.gegruendet}, heute mit{" "}
                {firma.mitarbeiter} Mitarbeitern und {firma.lehrlinge} Lehrlingen. Von der Elektroinstallation über
                Photovoltaik bis Smart Home: Kein Tag gleicht dem anderen.
              </p>
              <p>
                Kleidung, Werkzeug, Maschinen und Fahrzeug stellen wir. Fachkräfte verdienen überdurchschnittlich,
                Auszubildende nach Tarif. Wir schulen dich laufend und fördern dich, bis zum Obermonteur oder
                Projektleiter. Dazu kommt ein kollegiales Team mit gutem Betriebsklima.
              </p>
            </div>
          </div>
        </section>

        {/* 4. Zwei Bilder aus der Werkstatt */}
        <section className="abschnitt abschnitt--ohne-oben" aria-label="Einblick in unsere Werkstatt">
          <div className="rahmen">
            <div className="bildpaar">
              <div className="bildrahmen bildpaar__gross">
                <Image
                  src={werkstatt}
                  alt="Drei Kollegen von Mat-Elektrotechnik arbeiten in der Werkstatt an einer Übungswand mit Sicherungen"
                  fill
                  sizes="(min-width: 768px) 70vw, 92vw"
                />
              </div>
              <div className="bildrahmen bildpaar__klein">
                <Image
                  src={handgriff}
                  alt="Hände schließen eine Leitung an einer Dose auf der Übungswand an"
                  fill
                  sizes="(min-width: 768px) 38vw, 60vw"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 5. Offene Stellen. Die Kacheln führen zum Formular und wählen dort ihre Stelle vor. */}
        <section className="abschnitt abschnitt--ohne-oben" id="stellen" aria-labelledby="stellen-titel">
          <span className="abschnitt__knoten" aria-hidden="true" />
          <div className="rahmen">
            <div className="abschnitt__kopf">
              <h2 id="stellen-titel">Komm zu MAT als</h2>
              <p className="vorspann">
                {zahlwort(offeneStellen.length)} offene Stellen in {firma.adresse.ort}
              </p>
            </div>
            <ul className="stellen">
              {offeneStellen.map((s) => (
                <li key={s.id}>
                  <a className="stelle" href="#bewerbung" data-stelle={s.id}>
                    <h3 className="stelle__titel">{s.titel}</h3>
                    <p className="stelle__kurz">{s.kurz}</p>
                    <span className="stelle__pfeil">
                      <Zeichen name="pfeil" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 6. Bewerbung */}
        <section className="abschnitt abschnitt--ohne-oben" id="bewerbung" aria-labelledby="bewerbung-titel">
          <span className="abschnitt__knoten" aria-hidden="true" />
          <div className="rahmen">
            <div className="bewerbung">
              <h2 id="bewerbung-titel">Jetzt bewerben</h2>
              <Bewerbungsformular
                auswahl={offeneStellen.map((s) => ({ id: s.id, name: s.titel }))}
                datenschutz={`${firma.hauptseite}/datenschutz`}
              />
              <p className="telefonzeile">
                Fragen vorab?
                <a href={firma.telefon.href}>
                  <Zeichen name="telefon" />
                  <span className="ziffern">{firma.telefon.anzeige}</span>
                </a>
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* 7. Der lange Film, über die ganze Breite */}
      <Film
        datei={filme.lang.datei}
        dauer={filme.lang.dauer}
        bild={besprechung}
        titel="Wir stellen uns vor"
        name={`Firmenfilm über Mat-Elektrotechnik, ${filme.lang.dauer} Minuten`}
      />
    </>
  );
}
