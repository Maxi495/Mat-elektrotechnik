# Relaunch mat-elektrotechnik.de

Neue Webseite der Mat-Elektrotechnik GmbH, Germering. Next.js (App Router) mit TypeScript, alle Seiten werden beim Bau statisch erzeugt.

Das Projekt liegt im Stammordner des Repos. Die frühere statische Seite wurde am 26.11.2026 entfernt; sie steht in der Git-Historie bis einschließlich Commit `9afc6ad`.

## Befehle

Im Stammordner ausführen:

```bash
npm install
npm run dev      # Entwicklung, http://localhost:3000
npm run build    # Bau, bricht ab, sobald eine Seite nicht statisch wäre
npm run start    # fertigen Bau ausliefern
npm run lint     # ESLint
npm run typen    # TypeScript-Prüfung
```

## Vercel

- Vercel baut aus dem Stammordner und veröffentlicht bei jedem Push auf `main`.
- `vercel.json` legt Next.js als Framework fest. In den Projekteinstellungen muss dafür nichts umgestellt werden.
- Build- und Install-Befehl: Standard

## Umgebungsvariablen

Für den Versand von Anfrage und Bewerbung. Ohne sie zeigt das Formular eine Fehlermeldung mit Telefonnummer.

| Variable | Pflicht | Bedeutung |
|---|---|---|
| `SMTP_HOST` | ja | Postausgangsserver, zum Beispiel `smtp.ionos.de` |
| `SMTP_PORT` | nein | Standard `587`. Bei `465` wird verschlüsselt verbunden |
| `SMTP_USER` | ja | Benutzername des Postfachs |
| `SMTP_PASS` | ja | Passwort des Postfachs |
| `ANFRAGE_EMPFAENGER` | nein | Empfänger der Anfragen. Standard `info@mat-elektrotechnik.de` |
| `BEWERBUNG_EMPFAENGER` | nein | Empfänger der Bewerbungen. Standard wie Anfragen |
| `ANFRAGE_ABSENDER` | nein | Absenderadresse. Standard `SMTP_USER` |
| `INDEXIERUNG` | nein | `an` gibt die Seite für Suchmaschinen frei, `aus` sperrt sie. Ohne Angabe: frei nur auf der echten Domain |
| `ANFRAGE_TESTMODUS` | nein | `1` verschickt nichts und schreibt die Nachricht ins Protokoll. Nur zum Testen |
| `ANTHROPIC_API_KEY` | nein | Schlüssel der Claude Console für den KI-Assistenten. Ohne ihn gibt es den Assistenten nicht (Abschnitt "KI-Assistent") |
| `ASSISTENT` | nein | `aus` schaltet den KI-Assistenten ab, auch wenn ein Schlüssel da ist |
| `ASSISTENT_TESTMODUS` | nein | `1` zeigt den Assistenten ohne Schlüssel mit fester Probe-Antwort. Nur lokal, nie auf der veröffentlichten Seite |
| `NEXT_PUBLIC_GOOGLE_MAPS_KEY` | nein | Schlüssel der Google Cloud Console für die Karte von Google Maps. Ohne ihn bleibt die eigene Karte (Abschnitt "Karte von Google Maps") |

Zugangsdaten stehen nie im Code. Der Schlüssel für Google Maps ist der einzige Wert, den der Browser zu sehen bekommt: Das ist bei Google Maps immer so. Geschützt wird er in der Google Cloud Console (Abschnitt "Karte von Google Maps").

## Wo was liegt

| Ordner | Inhalt |
|---|---|
| `daten/` | Alle Inhalte an je einer Stelle: Firma, Leistungen, Referenzen, Bewertungen, Stellen, Team, Orte, Weiterleitungen |
| `app/` | Die Seiten. Jede Seite gibt ihren Inhalt im Baustein `Seite` zurück |
| `bausteine/` | Bausteine nach `Design.md`, Abschnitt 9 |
| `stil/` | Gestaltung. `werte.css` enthält die zentralen Variablen aus `Design.md`, Abschnitt 12 |
| `lib/` | Bewegung, Bedienung, SEO, Umgebung, Karte. `lib/assistent/`: Auftrag, Wissen und Schutz des KI-Assistenten |
| `werkzeuge/` | Skripte, die Daten für die Seite bauen (Karte) |
| `public/karte/` | Kartendaten, gebaut aus OpenStreetMap |
| `bilder/` | Fotos von der bisherigen Webseite. `bilder/bewertungen/`: Profilbilder zu den Google-Bewertungen |
| `schriften/` | Bricolage Grotesque und Figtree als variable Dateien, mit Lizenz |

## Inhalte pflegen

- **Neue Leistung, neues Projekt, neue Stelle:** Eintrag in der passenden Datei unter `daten/`. Menü, Kacheln, Formular, Sitemap und Seiten übernehmen ihn.
- **Fehlende Inhalte:** stehen auf der Seite sichtbar als `[OFFEN: ...]`. Suche im Code nach `OFFEN` oder `offen(`.
- **Google-Bewertungen:** stehen in `daten/bewertungen.ts` in der Liste `googleBewertungen`, im Wortlaut aus dem Google-Profil (Stand in `daten/firma.ts`, `google.stand`). Die Seite holt nichts von Google nach. Eine neue Bewertung kommt von Hand dazu: Name und Text unverändert übernehmen, Leistung zuordnen, das Profilbild als WebP mit 96 × 96 px nach `bilder/bewertungen/` legen. Ohne eigenes Bild `bild: null` und bei `farbe` den Farbton des Buchstaben-Bilds eintragen. Danach `google.anzahl`, `google.note` und `google.stand` anpassen.

## Anfrage

Die Anfrage steht auf einer eigenen Seite, `/anfrage`, und zusätzlich als Abschnitt am Ende von Startseite, Leistungsübersicht, Leistungsseiten und Referenzen sowie auf `/kontakt`. Überall ist es dasselbe Formular. Seit 03.12.2026 stehen alle Angaben von Anfang an da (gewählt aus drei Entwürfen: "Alles auf einen Blick"). Vom 29.11. bis 03.12.2026 wählte man zuerst die Leistung, und der Rest erschien erst danach.

- **Ablauf:** Oben steht die Frage "Was haben Sie vor?" mit den neun Leistungen und "Etwas anderes" als Marken zum Antippen, mehrere möglich. Darunter folgen Name und PLZ oder Ort (freiwillig), die Frage "Wie erreichen wir Sie? Eines genügt." mit E-Mail und Telefon, die Frage "Wer fragt an?" (Privatkunde, Gewerbe, Hausverwaltung, freiwillig), die Nachricht, das Foto (freiwillig) und die Einwilligung. Zwei Zusatzfragen erscheinen nur, wenn sie passen: "Wann erreichen wir Sie am besten?", sobald eine Telefonnummer dasteht, und die Firma bei Gewerbe und Hausverwaltung. Die Auswahlen stehen in `daten/anfrage.ts`. Die Rückrufzeit ist eine Angabe des Kunden, keine Zusage des Betriebs.
- **Versand:** Die Mail an den Betrieb nennt alle gewählten Leistungen (auch im Betreff), die Kundengruppe mit Firma und die gewünschte Uhrzeit.
- **Hinweis je Leistung:** Unter der Nachricht steht ein Satz zur ersten gewählten Leistung: was der Betrieb dazu wissen möchte. Er kommt aus `anfrageHinweis` in `daten/leistungen.ts`. Die Sätze fehlen noch und müssen vom Betrieb kommen. Bis dahin steht dort ein Beispiel aus der Menüzeile der Leistung (`zeile`), seit 03.12.2026 statt des sichtbaren Platzhalters `[OFFEN: …]`. Der Punkt ist also weiter offen, auch wenn er auf der Seite nicht mehr markiert ist.
- **Farben im Formular:** Der Fokusring ist dort schwarz (bei "Licht aus" weiß), nicht rot wie auf der übrigen Seite, denn Rot heißt im Formular "hier fehlt etwas". Feldränder nutzen `--f-feldrand` (mindestens 3:1 zum Grund), fehlerhafte Felder `--f-fehlerrand`, beide in `stil/werte.css`.
- **Fehler:** Nach dem Absenden mit Lücken steht über dem Knopf eine Sammelmeldung ("Es fehlen noch 3 Angaben"), die Zahl sinkt beim Nachtragen. Jede Meldung hängt per `aria-describedby` an ihrem Feld, die zu Telefon und E-Mail an beiden.
- **Ohne Skript:** Alle Felder stehen auch ohne Skript da. Das Erscheinen der beiden Zusatzfragen regelt allein das Stylesheet (`stil/formular.css`) mit `:has()`. Browser ohne `:has()` zeigen beide von Anfang an. Abgeschickt wird auch ohne Skript, die Server-Funktion in `app/aktionen.ts` prüft alles noch einmal, auch dass mindestens eine Leistung gewählt ist.
- **Vorgewählte Leistung:** `/anfrage/[leistung]`, eine fertige Seite je Leistung. Dorthin führen die Knöpfe auf den Leistungsseiten. Diese Seiten stehen weder in Suchmaschinen noch in der Sitemap, als Hauptadresse gilt `/anfrage`. Auch im Abschnitt am Ende einer Leistungsseite ist die Leistung schon gewählt.
- **Rahmen:** Die Anfrage-Seite hat denselben Rahmen wie jede Seite: Kopfzeile mit Menü und Knopf, Leitung, feste Leiste am Handy, Fußzeile. Ein Versuch, das dort auszublenden, wurde am 29.11.2026 auf Wunsch des Auftraggebers zurückgenommen.
- **Wege zur Anfrage:** Knopf in Kopfzeile und Handyleiste (`lib/anfrageziel.ts`) und die Knöpfe im Seitenkopf führen zur Anfrage-Seite. Auf der Anfrage-Seite selbst springt der Knopf nur zum Formular, damit eine angefangene Anfrage nicht verloren geht. Der Abschnitt am Seitenende ist `Anfrage` in `bausteine/Abschnitte.tsx`. Die Kontaktseite endet zusätzlich mit dem roten Band (`Abschlussband` in `bausteine/Geruest.tsx`).
- **Prüfen:** lokal mit `ANFRAGE_TESTMODUS=1` in `.env.local`. Dann geht keine Mail hinaus, die Nachricht steht im Protokoll des Servers.
- **Abweichungen von den Vorgaben, alle vom 29.11.2026 auf Wunsch des Auftraggebers:**
  - `Informationsarchitektur.md` und `SEO-Optimierung.md` kennen keine eigene Anfrage-Seite. Sie ist dazugekommen, die Formulare auf `/kontakt` und am Ende von Startseite und Leistungsseiten stehen weiter dort.
  - `Design.md` (8.1, 9.12): Stecker und Steckdose am Ende der Leitung gibt es nicht mehr. Die Leitung endet im Knoten des letzten Abschnitts (`.abschnitt--ende` in `stil/leitung.css`), auf der Kontaktseite im roten Band. Die Danke-Seite zeigt statt der leuchtenden Steckdose einen Haken.
  - `Design.md` (9.12): Die Leistung wählt man in einem Auswahlfeld statt über zehn Marken. Das Bewerbungsformular behält seine Marken.

## KI-Assistent

Ein Chat-Fenster unten rechts, in dem Besucher Fragen stellen. Gewünscht vom Auftraggeber am 03.12.2026. Die Antworten erzeugt Claude von Anthropic.

- **An und aus:** Der Assistent erscheint nur, wenn der Server den Schlüssel `ANTHROPIC_API_KEY` hat. In Vercel unter Settings, Environment Variables eintragen und neu veröffentlichen, lokal in `.env.local`. Ohne Schlüssel gibt es weder den Knopf noch die Schnittstelle noch den Abschnitt in der Datenschutzerklärung. Der Schalter steht in `lib/assistent/schalter.ts`.
- **Wissen:** Der Assistent wird nicht trainiert, und es gibt keine eigene Wissensdatei. `lib/assistent/wissen.ts` stellt Auftrag und Wissen bei jedem Bau aus den Datendateien unter `daten/` zusammen, aus denen auch die Seiten entstehen. Wer Inhalte ändert, ändert sie wie bisher in `daten/`. Platzhalter `[OFFEN: ...]` werden dabei zu "Keine Angabe: ...": Der Assistent sagt dann, dass er es nicht weiß, statt zu raten. Unbestätigte Uhrzeiten und die Wortlaute der Google-Bewertungen gehen nicht hinein, vom Team nur Zahl und Funktionen.
- **Auftrag** (steht am Anfang von `wissen.ts`): nur Tatsachen aus dem Wissen, keine Preise, Termine oder Zusagen, keine Anleitung für Arbeiten an der Elektrik, bei Gefahr zuerst 112, Sie-Form, kurze Antworten, Links nur auf eigene Seiten sowie Telefon und E-Mail des Betriebs.
- **Schnittstelle:** `app/api/assistent/route.ts`. Modell `claude-haiku-5-5` mit hoher Sorgfalt (`effort: "high"`), weil dieses Modell die Regeln des Auftrags so am zuverlässigsten einhält. Die Antwort kommt Stück für Stück. Auftrag und Wissen liegen bei Anthropic fünf Minuten im Zwischenspeicher. Lehnt die Sicherheitsprüfung des Modells eine Frage ab, zeigt das Fenster einen ruhigen Hinweis. Die Seite speichert nichts. Ins Protokoll gehen nur Verbrauchszahlen, nie Fragen oder Antworten.
- **Schutz vor Missbrauch:** nur Aufrufe von der eigenen Seite, höchstens 600 Zeichen je Frage und zwölf Fragen je Gespräch (`lib/assistent/grenzen.ts`), acht Fragen je Minute und vierzig je Stunde je Absender (`lib/assistent/bremse.ts`). Die Bremse zählt je Server-Instanz und ist keine harte Kostengrenze. Die harte Grenze ist eine Ausgabengrenze für den Schlüssel in der Claude Console.
- **Baustein:** `bausteine/Assistent.tsx` und `stil/assistent.css`. Die Fragen zum Antippen kommen aus `lib/assistent/vorschlaege.ts`. Antworten zeigen nur Text, Listen und erlaubte Links, egal was das Modell schreibt. Gespräch und angefangene Frage überstehen das Neuladen der Seite (gewünscht am 03.12.2026): Sie liegen im Sitzungsspeicher des Browsers unter `mat-assistent`, bis der Tab zu ist oder jemand "Neues Gespräch" wählt. Wird mitten in einer Antwort neu geladen, steht die Frage wieder im Feld.
- **Kein Knopf mehr:** Den Knopf unten rechts mit dem kleinen Fenster hat der Auftraggeber am 03.12.2026 abgewählt. Der Assistent steht nur noch auf der Seite `/fragen`. Der Baustein kann das Fenster weiterhin (`Assistent` ohne `seite`), er ist nur nirgends mehr eingebaut.
- **Eigene Seite:** `/fragen`, im Menü "KI-Assistent" (`bausteine/Kopfzeile.tsx`, nur wenn es den Assistenten gibt). Schlicht wie ein Chat: leer steht die Frage mit Feld und Vorschlägen in der Mitte, im Gespräch haftet das Feld am unteren Rand. Auf dieser Seite entfallen auf Wunsch des Auftraggebers vom 03.12.2026 die Fußzeile, die Leitung am Rand und der Hinweis unter dem Feld (Antworten können Fehler enthalten, Eingaben gehen an Anthropic, Link zum Datenschutz). Dass ein KI-Assistent antwortet, steht im Vorspann und im Menü. Die Seite folgt "Licht aus" und steht nicht in Suchmaschinen. Beim Warten läuft Strom durch eine kleine Leitung (`.assistent__strom`).
- **Getippte Beispielfragen:** Im leeren Feld der Seite tippt sich eine Beispielfrage nach der anderen, bleibt kurz stehen und wird wieder gelöscht (gewünscht am 03.12.2026, Ablauf und Zeiten wie auf der Startseite von webgipfel.com). Die Fragen stehen in `assistentTippfragen` in `lib/assistent/vorschlaege.ts`. Sie sind reiner Schmuck: Absenden lassen sie sich nicht, Vorleseprogramme überspringen sie. Sobald der Zeiger im Feld steht oder Text darin ist, steht dort der feste Hinweis "Ihre Frage eintippen …", ebenso bei "weniger Bewegung". Nach der ersten Frage heißt er "Weitere Frage eintippen …".
- **Prüfen ohne Schlüssel:** `ASSISTENT_TESTMODUS=1` in `.env.local` zeigt den Assistenten mit fester Probe-Antwort und ohne Kosten. Die Wörter "störung", "voll", "ablehnen" und "lang" in der Frage lösen die jeweiligen Zustände aus. Den Text, den der Assistent bei jeder Frage mitbekommt, zeigt im Testmodus `curl -X POST localhost:4190/api/assistent -H "Content-Type: application/json" --data '{"wissen":true}'`.
- **Kosten und Modell:** Der Auftraggeber hat sich am 03.12.2026 für `claude-haiku-5-5` entschieden, das günstige Modell. Geschätzt, nicht gemessen: Auftrag und Wissen sind rund 60.000 Zeichen, grob 20.000 bis 25.000 Token. Nach der Preisliste vom 03.12.2026 (Eingabe 0,10 US-Dollar je Million Token, in den Zwischenspeicher 0,125, aus dem Zwischenspeicher 0,01, Ausgabe 0,50) kostet die erste Frage nach einer Pause damit etwa 0,3 bis 0,4 US-Cent, jede weitere innerhalb von fünf Minuten unter 0,1 Cent. Die echten Zahlen stehen je Frage im Protokoll von Vercel (Zeilen mit `[assistent]`). Mit `claude-opus-5-5` wären es rund vierzigmal so viel. Die Fassung für Opus mit Ersatzmodell bei abgelehnten Fragen steht in Commit `3b73e20`.
- **Offen (Stand 03.12.2026):** Der Abschnitt in der Datenschutzerklärung ist ein Entwurf mit Platzhalter und muss rechtlich geprüft werden. Dabei auch klären, ob am Eingabefeld ein Hinweis mit Link zum Datenschutz nötig ist: Er wurde auf Wunsch entfernt, und die Seite hat keine Fußzeile. Kommen Antworten zu langsam, in `route.ts` die Sorgfalt von `high` auf `medium` stellen. Echte Handys sind nicht geprüft.
- **Abweichung von den Vorgaben:** Die vier Grundlagen-Dateien kennen keinen Assistenten. Er ist auf Wunsch des Auftraggebers dazugekommen. Die Texte zu Geschichte und Werten (`daten/unternehmen.ts`), die drei Fragen zur Anfrage (`daten/fragen.ts`) und die Schritte der Bewerbung (`daten/stellen.ts`) standen vorher in den Seiten und liegen jetzt als Daten vor, im Wortlaut unverändert, damit Seite und Assistent dieselbe Quelle haben.

## Leistungs-Kacheln auf der Startseite

Die neun Streifen ("Sicherungsreihe", `bausteine/Abschnitte.tsx`, Bedienung in `lib/bedienung.ts`) führen seit 03.12.2026 als Ganzes zur Leistung, nicht nur über den Link "Mehr zu ...". Eine geschlossene Kachel klappt beim Antippen erst auf. Bei einer offenen führt ein Klick oder Tipp auf Bild und Text zur Seite der Leistung, der Mauszeiger zeigt dort "Ansehen". Der Kippschalter selbst schaltet wie bisher, auch mit der Tastatur. Am Handy schließt er die Zeile.

## Karte des Einzugsgebiets

Die Karte auf Startseite, "Über uns" und Kontakt ist eine eigene Karte. Sie lädt nichts von fremden Servern: keine Kacheln, keine Schrift, kein Kartendienst. Eine eingegebene Adresse verlässt den Browser nicht, gerechnet wird auf dem Gerät.

Mit einem Schlüssel für Google Maps steht an derselben Stelle die Karte von Google (nächster Abschnitt). Die eigene Karte bleibt im Code: Sie zeigt sich ohne Schlüssel und springt ein, wenn Google Maps nicht lädt.

| Teil | Wo |
|---|---|
| Kartendaten (Straßennetz, Gelände, Straßenverzeichnis) | `public/karte/`, gebaut aus OpenStreetMap |
| Lesen des Netzes und Berechnen der schnellsten Strecke | `lib/kartennetz.ts` |
| Adresssuche im Straßenverzeichnis | `lib/kartensuche.ts` |
| Kartenbild mit MapLibre GL (BSD-Lizenz): Stil, Beschriftung, Marker, Strecke | `lib/kartenbild.ts` |
| Bedienung: Suchfeld, Ortswahl, Ergebnis | `bausteine/Gebietskarte.tsx`, `stil/karte.css` |
| Standbild, bis die Karte geladen ist, und ohne Skript | `bilder/karte-einzugsgebiet.webp` |

- **Laden:** Karte und Daten (zusammen rund 600 KB) laden erst, wenn der Abschnitt in die Nähe des Bildschirms kommt.
- **Hilfsdateien:** `npm install` kopiert den Hintergrund-Rechner von MapLibre und die Kartenschrift nach `public/kartenhelfer/` (`werkzeuge/karte-einrichten.mjs`, Ordner steht in `.gitignore`).
- **Daten erneuern:** `npm run karte:holen strassen orte grenzen flaechen siedlung linien` holt die Rohdaten neu nach `_aufnahme/osm/`, `npm run karte:bauen` schreibt `public/karte/` und `daten/karte.ts`. Den Ausschnitt legt `AUSSCHNITT` in `werkzeuge/kartendaten-holen.mjs` fest.
- **Standbild erneuern:** nach Änderungen am Kartenstil die Karte in der Übersicht in doppelter Auflösung aufnehmen (ohne Knöpfe und Quellenangabe) und als WebP ablegen.
- **Fahrzeit:** Je Straßenstück zählt das erlaubte Tempo mal einem Anteil je Straßenart (Autobahn 0,9, Wohnstraße 0,6), dazu 6 Sekunden je Kreuzung mit einer gleich wichtigen oder wichtigeren Straße. Abgeglichen am 26.11.2026 für alle 14 Orte mit einem Routenplaner auf OSM-Daten: Die Entfernungen stimmen auf 1 bis 2 Prozent, die Zeiten liegen im Mittel 16 Prozent darüber. Das ist gewollt, weil der Routenplaner ohne Verkehr eher zu kurz rechnet. Die Seite nennt die Zeit als "etwa" und als reine Fahrzeit ohne Verkehr, nicht als Zusage.
- **Grenzen:** Das Verzeichnis kennt Straßen, keine Hausnummern. Ziel ist die Mitte der Straße im gewählten Ort. Adressen außerhalb des Ausschnitts findet die Suche nicht.
- **Quellenangabe:** "© OpenStreetMap" auf der Karte ist Pflicht (Lizenz ODbL) und bleibt stehen.
- **Abweichung von `Design.md`, 8.8:** Dort ist die Karte schematisch. Am 26.11.2026 wollte der Auftraggeber eine echte, bedienbare Karte mit Adresseingabe und Fahrzeit. Die Leitung läuft weiter von Germering zu den Orten, jetzt entlang der wirklichen Strecke.

## Karte von Google Maps

Am 03.12.2026 wollte der Auftraggeber an der Stelle der eigenen Karte das echte Google Maps: Adresse eingeben, Weg vom Betrieb dorthin sehen, Fahrzeit mit dem Verkehr von jetzt, Staus sichtbar, dazu die Einschätzung "normaler Arbeitsbereich" oder "bitte anrufen". Das hebt die Entscheidung vom 26.11.2026 für eine Karte ohne Google auf.

| Teil | Wo |
|---|---|
| Schlüssel, Laden der Bibliothek, Umkreis, Kartenstil hell und dunkel | `lib/googlekarte.ts` |
| Zustimmung, Karte, Adresssuche, Strecke, Ergebnis | `bausteine/GoogleKarte.tsx`, `stil/karte.css` (Abschnitt "Karte von Google Maps") |
| Umschalten zwischen Google-Karte und eigener Karte | `Gebiet()` in `bausteine/Abschnitte.tsx` |
| Grenze für den normalen Arbeitsbereich | `einsatzgebiet` in `daten/firma.ts` |

- **An und aus:** Die Karte von Google gibt es nur, wenn beim Bau `NEXT_PUBLIC_GOOGLE_MAPS_KEY` gesetzt ist: in Vercel unter Settings, Environment Variables (Production), danach neu veröffentlichen, lokal in `.env.local`. Ohne Schlüssel bleibt alles wie bisher: eigene Karte, kein Abschnitt in der Datenschutzerklärung.
- **Erst nach Klick:** Zuerst steht das Standbild der eigenen Karte mit der Frage "Karte von Google Maps" da. Erst der Klick auf "Karte laden" holt das Skript von Google. Vorher geht nichts an Google. Die Zustimmung liegt im Sitzungsspeicher des Browsers (`mat-google-karte`) und gilt, bis der Tab zu ist. "Google Maps wieder ausschalten" nimmt sie zurück. Auch mit Zustimmung lädt die Karte erst, wenn der Abschnitt in die Nähe des Bildschirms kommt.
- **Dienste von Google:** Maps JavaScript API (Karte, Verkehrsebene, Kreis), Places UI Kit (Suchfeld "Basic Place Autocomplete") und Routes API (Strecke mit Verkehr). Alle drei müssen im Google-Cloud-Projekt eingeschaltet sein. Die klassische Places API braucht es nicht.
- **Regeln für Europa:** Für Rechnungsadressen im Europäischen Wirtschaftsraum gelten eigene Bedingungen (in der Cloud Console annehmen). Inhalte der Places API dürfen dort nicht neben einer Karte stehen. Deshalb kommt die Adresssuche aus dem Places UI Kit, und die gewählte Adresse wird nicht noch einmal als Text angezeigt: Das Suchfeld liefert nur eine Kennung und leert sich nach der Auswahl. Aus der Routes API nutzen wir nur Strecke, Fahrzeit und Entfernung, keine Wegbeschreibung.
- **Fahrzeit und Staus:** `Route.computeRoutes` mit `routingPreference: "TRAFFIC_AWARE"` und `extraComputations: ["TRAFFIC_ON_POLYLINE"]`. Google färbt die Strecke nach dem Verkehr (`route.createPolylines()`). Die Verkehrsebene der Karte zeigt Staus auf allen Straßen und lässt sich mit dem Schalter "Verkehr" oben links ausblenden. Liegt die Fahrzeit mindestens 2 Minuten über der bei freier Fahrt, nennt das Ergebnis beide.
- **Kreis:** Der rote Kreis ist aus der Ortsliste abgeleitet (`umkreisMeter`): so groß, dass alle genannten Orte hineinpassen, aufgerundet auf volle Kilometer. Derzeit 11 km. Er ist keine eigene Angabe des Betriebs.
- **Einschätzung:** Bis `einsatzgebiet.hoechstensMinuten` Fahrzeit heißt es "Das liegt in unserem normalen Arbeitsbereich", darüber "Rufen Sie uns bitte an". Die Zahl steht nicht auf der Seite. Die 60 Minuten sind vorläufig (Maximilian am 03.12.2026: "wird erst nach Absprache geklärt"). Solange `einsatzgebiet.bestaetigt` auf `false` steht, nennt der sichtbare Platzhalter unter den Ortslisten die Grenze als offenen Punkt.
- **Kein Wegführen zu Google Maps:** Schilder von Geschäften und Haltestellen sind ausgeblendet und nicht anklickbar, Bedienelemente von Google sind aus, es gibt keine Infofenster. Das Google-Logo und "Nutzungsbedingungen" am unteren Rand der Karte müssen bleiben und sind Verweise zu Google. Das verlangen die Bedingungen von Google.
- **Licht aus:** Die Karte wechselt mit dem Lichtschalter der Seite in einen dunklen Stil (`kartenstil` in `lib/googlekarte.ts`), ohne neu zu laden. Das Suchfeld folgt über `color-scheme`.
- **Wenn Google nicht lädt:** Schlüssel abgelehnt (`gm_authFailure`), Skript blockiert oder keine Antwort nach 15 Sekunden: Die eigene Karte übernimmt, mit einem Hinweis und "Noch einmal versuchen". Antwortet nur die Strecken-Schnittstelle nicht, steht im Ergebnis die Telefonnummer.
- **Kosten** (Preisliste von Google, gelesen am 03.12.2026, je Monat und Abrechnungskonto): Karte laden 10.000 mal frei, danach 7 Dollar je 1.000. Adresssuche 10.000 Sitzungen frei, danach 10 Dollar je 1.000. Strecke mit Verkehr auf der Linie zählt als "Compute Routes Enterprise": 1.000 frei, danach 15 Dollar je 1.000. Strecken zu den Orten der Liste merkt sich die Seite 5 Minuten, damit Hin- und Herklicken nicht jedes Mal zählt. Ohne `TRAFFIC_ON_POLYLINE` wäre es die Stufe "Pro" mit 5.000 freien Abfragen, dann aber mit einfarbiger Strecke.
- **Schutz des Schlüssels in der Cloud Console:** Anwendungsbeschränkung "Websites" mit den eigenen Adressen (`https://matelektrotechnik.vercel.app/*`, `https://www.mat-elektrotechnik.de/*`, `https://mat-elektrotechnik.de/*`, für die Entwicklung `http://localhost:4190/*`), API-Beschränkung auf die drei Dienste, dazu Tageskontingente und eine Budgetwarnung.
- **Prüfen:** Ohne echten Schlüssel lassen sich nur die Frage vor dem Laden und der Rückfall auf die eigene Karte prüfen (irgendein Wert als Schlüssel in `.env.local`). Karte, Suche und Strecke brauchen einen echten Schlüssel.

## Schauhaus auf der Smart-Home-Seite

Im Kopf von `/leistungen/smart-home` steht ein gezeichnetes Haus mit drei Schaltern darunter: Licht, Jalousien, Garage. Das Haus steht frei auf dem Grund der Seite, ohne Rahmen und ohne eigenen Hintergrund. Unter dem Grundstück liegt nur ein weicher Schatten.

| Teil | Wo |
|---|---|
| Modell des Hauses und Ausgabe als SVG | `bausteine/Schauhaus.tsx` |
| Farben für Tag und Abend, alles Schalten, Größe im Seitenkopf | `stil/schauhaus.css` |

- **Zeichnung:** Das Haus ist ein Modell mit Maßen in Metern. `baueSzene()` rechnet jede Fläche in die schräge Ansicht um und gibt ein SVG aus. Es gibt keine Bilddatei. Wer ein Maß ändert, ändert die Zahl im Modell, der Bildausschnitt rechnet sich neu.
- **Schalten ohne Skript:** Die Schalter sind Kontrollkästchen. Das Stylesheet liest ihren Zustand über `:has`. Deshalb geht das Haus auch ohne JavaScript und kostet keine Ladezeit.
- **Tag und Abend:** Jede Farbe der Zeichnung ist eine Variable am Anfang von `stil/schauhaus.css` und steht dort zweimal: für den Tag und für den Abend. Der Abend gilt bei "Licht aus" (Lichtschalter in der Fußzeile), weil die Seite dann dunkel ist. Einen eigenen Schalter für den Abend gibt es nicht mehr. Die Abendwerte von Grundstück und Haus sind die Tagwerte, je Farbkanal mal 0,241 / 0,282 / 0,437. Wer eine Tagfarbe ändert, rechnet ihren Abendwert so nach.
- **Zwei Schichten:** unten Grundstück, Haus und Garten, darüber alles, was leuchtet oder sich bewegt (Fensterlicht, Jalousien, Garagentor mit Auto und Wallbox).
- **Größe:** Am Rechner ragt das Haus rechts ein Stück in den Seitenrand. Auf niedrigen Bildschirmen wird es kleiner, damit die Schalter ohne Scrollen zu sehen sind. Am Rechner ist die Schalterleiste flach, am Handy und Tablet stehen Schalter und Name untereinander.
- **Neues Fenster:** ein Aufruf `fenster({ ... })` mit Wand, Lage und Höhe. Licht und Jalousie kommen von selbst dazu.
- **Foto:** Das frühere Schaubild über dem Foto des Wohnraums ist entfernt. Das Foto steht jetzt im Abschnitt "Was Ihr Smart Home kann".
- **Abweichung von `Design.md`, 8.8:** Dort schaltet ein Bedienfeld ein Foto. Am 27.11.2026 wollte der Auftraggeber stattdessen ein gezeichnetes 3D-Haus mit Schaltern für Licht, Jalousien und Garage. Am 28.11.2026 wollte er das Haus ohne Kasten direkt auf der Seite und ohne den Schalter für den Abend.

## Schalter in `daten/firma.ts`

| Schalter | Wirkung |
|---|---|
| `erreichbarkeit.bestaetigt` | `true` zeigt die Uhrzeiten auf der Seite, in der Meta-Beschreibung der Kontaktseite und in den strukturierten Daten |
| `eCheckBerechtigt` | `true` benennt die Prüfleistung "E-Check & Anlagenprüfung". Nur setzen, wenn Mat Innungsbetrieb mit E-CHECK-Berechtigung ist |
| `video` | Pfad zum Firmenvideo. Solange `null`, steht auf "Über uns" ein Platzhalter |
| `einsatzgebiet.hoechstensMinuten`, `einsatzgebiet.bestaetigt` | Grenze der Fahrzeit für den normalen Arbeitsbereich auf der Karte von Google Maps. Vorläufig 60. Nach Absprache mit Mat die Zahl anpassen und `bestaetigt` auf `true` setzen |

## Vorschaubilder

Die Vorschaubilder für soziale Netzwerke entstehen beim Bau (`lib/vorschaubild.tsx`). Schriften und Logo dafür stehen als Daten in `lib/vorschau-daten.ts`. Ändert sich das Logo oder eine Schrift unter `schriften/vorschau/`, die Datei neu erzeugen: die drei Dateien als Base64 einlesen und die drei Konstanten ersetzen.

## 3D-Haus

Die Seite `/haus` zeigt alle neun Leistungen an einem Haus in 3D (Informationsarchitektur.md, Abschnitt 9; Design.md, Abschnitt 11). Das Haus lässt sich drehen, kippen und zoomen. Wer nah heranfährt, geht durch die Türen hinein.

| Teil | Wo |
|---|---|
| Bühne, Auswahl, Tafel, Laden, Handy-Ansicht | `bausteine/Haus3D.tsx`, `stil/haus3d.css` |
| Szene: Bild, Licht, Takt, Auswahl, Türen, Raumlicht | `lib/haus3d/szene.ts` |
| Hausmodell in Metern: Grundstück, drei Geschosse, Räume, Möbel | `lib/haus3d/haus.ts`, Baukasten in `lib/haus3d/bau.ts` |
| Die neun Geräte mit ihrer Bewegung | `lib/haus3d/dinge.ts` |
| Orte der neun Punkte, Blickwinkel, Verlauf der Leitung, Wegpunkte | `lib/haus3d/orte.ts` |
| Kamera (Drehen, Zoomen, Gehen, Flüge abspielen) | `lib/haus3d/kamera.ts` |
| Planung der Flüge: Weg, Tempo, Blick | `lib/haus3d/wege.ts` |
| Rote Leitung vom Zählerschrank zum Punkt | `lib/haus3d/leitung.ts` |
| Türen, Garagentor, Jalousien | `lib/haus3d/teile.ts` |
| Werkstoffe und Raumlicht | `lib/haus3d/stoffe.ts` |
| Standbild | `bilder/haus-3d-standbild.webp` |

- **Technik:** Three.js (MIT-Lizenz), vom eigenen Server. Es gibt keine Modell- und keine Texturdateien: Das Haus entsteht beim Start aus Maßen im Code. Die Szene lädt als eigene Datei (rund 165 KB) und nur auf `/haus`.
- **Laden:** Am Rechner lädt die Szene, sobald die Bühne im Bild ist. Am Handy erst nach dem Knopf "3D-Haus öffnen", dann bildschirmfüllend (SEO-Optimierung.md, 11.3). Bis dahin, ohne Skript und ohne 3D-Unterstützung steht das Standbild. Alle Texte und Links stehen zusätzlich als Liste unter der Bühne.
- **Bedienung:** Ziehen dreht, Mausrad oder zwei Finger zoomen auf die Stelle unter dem Zeiger, rechte Maustaste oder Umschalt und Ziehen verschiebt. Auf der Zeichenfläche drehen die Pfeiltasten, Plus und Minus zoomen, W, A, S und D gehen. Ist das Haus ganz zu sehen, scrollt das Mausrad die Seite weiter.
- **Draußen und drinnen:** Draußen dreht sich die Kamera um das Haus. Je näher sie ist, desto mehr dreht sie sich um den eigenen Standort: Im Raum sieht man sich um, ohne durch Wände zu schwenken. Beim Hineinzoomen pendelt sie sich auf Augenhöhe ein und blickt geradeaus, beim Herauszoomen steigt sie zurück in die Übersicht. Alle Bewegungen laufen über Federn ohne Überschwingen (`feder` in `kamera.ts`).
- **Leistung wählen:** über die Knöpfe unter dem Haus, die roten Punkte oder ein Klick auf das Gerät. Die Kamera fliegt hin, die Leitung leuchtet vom Zählerschrank bis zum Punkt, das Licht im Raum geht an. Die Vorführung des Geräts beginnt, wenn die Kamera angekommen ist. Ein zweiter Klick auf dasselbe Gerät oder der Link der Tafel führt zur Leistungsseite.
- **Flüge (`wege.ts`):** Sieht die Kamera ihr Ziel, fliegt sie geradewegs hin (wer schon vor dem Gerät steht, wird nur noch zurechtgerückt). Von draußen geht sie durch Haustür oder Terrassentür hinein, über die Wegpunkte aus `orte.ts`, und lässt jeden Wegpunkt aus, an dem sie nicht abbiegen muss. Hinaus fährt sie rückwärts durch die Tür. Im Haus von Raum zu Raum und zwischen den Geschossen blendet die Szene über und fährt nur das letzte Stück: Ein Gang durch Flur und Türen zeigte vor allem Wände. Jeder Flug fährt weich an und bremst weich ab, der Blick schwenkt auf dem kürzesten Weg und nie ruckartig.
- **Bildqualität:** Die Szene rechnet etwas feiner als der Bildschirm (1,75-fach auf einfachen Bildschirmen, bis 2,25-fach auf hochauflösenden, höchstens 6,5 Millionen Bildpunkte). Kommt die Grafikkarte in der Bewegung nicht nach, sinkt die Auflösung, bis das Bild wieder flüssig läuft, im Stand kommt sie zurück. Gesenkt wird nur, wenn wirklich die Grafikkarte bremst: Vorher misst die Szene, wie lange ein Bild tatsächlich braucht (`regle` in `szene.ts`). Safari zeigt im Stromsparmodus von sich aus nur 30 Bilder je Sekunde, am iPhone wie am Mac. Bis zum 29.11.2026 hielt die Regelung das für eine überlastete Grafikkarte, und das Haus war dort in jeder Bewegung unscharf. Die Schatten sind am Rechner 4096 Punkte fein.
- **Gegen Flimmern:** Keine zwei Flächen liegen an derselben Stelle (die Raumdecke im Dachgeschoss und die Unterseite des Dachs taten das früher, ebenso Rasen und Fußböden). Was auf einer Fläche liegt, sitzt mindestens 3 mm davor. Die nahe Grenze der Tiefe wandert mit dem Abstand der Kamera zum Haus (`richte` in `kamera.ts`), so trennt die Grafikkarte auch aus der Ferne dicht hintereinander liegende Flächen. Auch die Vorführungen ändern das Licht nie schlagartig über das ganze Bild: Das Raumlicht folgt gedämpft (`szene.ts`), und der Blitzschlag lässt die Szene steil aufleuchten und weich ausklingen, statt sie zweimal hart an- und auszuschalten. Hart blinken dürfen nur kleine Dinge wie Lämpchen, Anzeigen und der Blitz selbst.
- **Neuer Ort für eine Leistung:** Eintrag in `lib/haus3d/orte.ts` ändern (Punkt, Standort der Kamera, Blickpunkt, Verlauf der Leitung). Das Gerät selbst steht in `lib/haus3d/dinge.ts`.
- **Standbild erneuern:** nach Änderungen am Modell die Szene im Entwicklungsmodus öffnen und `window.__haus3d.foto(2600, 1700)` aufrufen. Das liefert das Haus auf durchsichtigem Grund als PNG-Daten. Rand abschneiden, auf 1400 Pixel Breite bringen, als WebP mit Durchsicht ablegen.
- **"Weniger Bewegung":** kein Flug (harter Schnitt), kein Drehen von selbst, die Geräte stehen im fertigen Zustand.
- **Prüfen:** Im Entwicklungsmodus gibt es `window.__haus3d` mit `stelle` (Kamera setzen), `lage` (Standort, Blick, Öffnungswinkel), `imBild` (wo liegt ein Punkt im Bild) und `zahlen` (Zeichenaufrufe, Dreiecke, Bildpunktdichte, Stand der Regelung der Auflösung). In Safari-Technik (WebKit 27.2 über Playwright, am Rechner und mit iPhone-Profil) ist die Seite zuletzt am 29.11.2026 geprüft, gegen die Live-Adresse.
- **Abweichungen von `Design.md`, Abschnitt 11:** Flüge dauern je nach Weg zwischen einer und gut sechs Sekunden statt 1200 ms, weil der Auftraggeber am 27.11.2026 wollte, dass man wirklich zu den Leistungen hingeht, und am 29.11.2026 ruhigere Bewegungen. Der Zählerschrank steht im Hausanschlussraum im Erdgeschoss, das Haus hat keinen Keller.
- **Nicht verwendet:** der Ordner `elektrotechnik-haus/` (ein früherer 3D-Rundgang mit zehn allgemeinen Stationen, 7 MB Texturen und Schriften von Google). Er ist nicht Teil der Seite und nicht im Repo.
