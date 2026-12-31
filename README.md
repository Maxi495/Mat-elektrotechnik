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
| `RESEND_API_KEY` | ja | Schlüssel von Resend mit der Berechtigung "Sending access" |
| `CONTACT_FROM` | ja | Absenderadresse, zum Beispiel `onboarding@resend.dev`. Damit liefert Resend nur an die Adresse des Resend-Kontos |
| `CONTACT_TO` | ja | Empfänger der Anfragen und Bewerbungen |
| `INDEXIERUNG` | nein | `an` gibt die Seite für Suchmaschinen frei, `aus` sperrt sie. Ohne Angabe: frei nur auf der echten Domain |
| `ANFRAGE_TESTMODUS` | nein | `1` verschickt nichts und schreibt die Nachricht ins Protokoll. Nur zum Testen |
| `ANTHROPIC_API_KEY` | nein | Schlüssel der Claude Console für den KI-Assistenten. Ohne ihn gibt es den Assistenten nicht (Abschnitt "KI-Assistent") |
| `ASSISTENT` | nein | `aus` schaltet den KI-Assistenten ab, auch wenn ein Schlüssel da ist |
| `ASSISTENT_TESTMODUS` | nein | `1` zeigt den Assistenten ohne Schlüssel mit fester Probe-Antwort. Nur lokal, nie auf der veröffentlichten Seite |

Zugangsdaten stehen nie im Code.

## Wo was liegt

| Ordner | Inhalt |
|---|---|
| `daten/` | Alle Inhalte an je einer Stelle: Firma, Leistungen, Referenzen, Bewertungen, Stellen, Team, Orte, Weiterleitungen |
| `app/` | Die Seiten. Jede Seite gibt ihren Inhalt im Baustein `Seite` zurück |
| `bausteine/` | Bausteine nach `Design.md`, Abschnitt 9 |
| `stil/` | Gestaltung. `werte.css` enthält die zentralen Variablen aus `Design.md`, Abschnitt 12 |
| `lib/` | Bewegung, Bedienung, SEO, Umgebung, Karte. `lib/assistent/`: Auftrag, Wissen und Schutz des KI-Assistenten |
| `karriere-seite/` | Eigene Next.js-App für die Karriere-Seite mit eigener Domain und eigenem Vercel-Projekt (Abschnitt "Karriere-Seite") |
| `werkzeuge/` | Skripte, die Daten für die Seite bauen (Karte) |
| `public/karte/` | Kartendaten, gebaut aus OpenStreetMap |
| `bilder/` | Fotos der Seite, Herkunft siehe "Fotos". `bilder/bewertungen/`: Profilbilder zu den Google-Bewertungen |
| `schriften/` | Bricolage Grotesque und Figtree als variable Dateien, mit Lizenz |

## Inhalte pflegen

- **Neue Leistung, neues Projekt:** Eintrag in der passenden Datei unter `daten/`. Menü, Kacheln, Formular, Sitemap und Seiten übernehmen ihn.
- **Neue Stelle:** Eintrag in `karriere-seite/daten/stellen.ts` für die Bewerbungsseite und in `daten/stellen.ts` für das Wissen des KI-Assistenten.
- **Erster Bildschirm der Startseite** (seit 10.12.2026 abends, Wunsch des Auftraggebers: wie auf der Bewerbungsseite): stummes Video hinter mattem Glas (`bausteine/Hintergrundvideo.tsx`, Dateien `public/videos/start-*`, dieselben wie auf der Bewerbungsseite; seit 24.12.2026 neu geschnitten: beginnt mit Firmensitz und Fahrzeugen, ohne die Szene mit der Frau im blauen Blazer. Bei einem neuen Schnitt neue Dateinamen vergeben, weil Browser Videos einen Tag und länger behalten), Slogan (`zeilen` in `app/page.tsx`), und ein Knopf. Einen Knopf zum Anhalten des Videos gibt es seit 30.12.2026 nicht mehr (Wunsch des Auftraggebers). Die Kopfzeile ist dort durchsichtig, bis man rollt (`stil/kopf-fuss.css`). Die Google-Bewertungen stehen gleich unter den Leistungen.
- **Referenzen auf der Startseite** (seit 12.12.2026, Wunsch des Auftraggebers: weniger Text, schöner gestaltet): Bildmosaik mit fünf eigenen Fotos, je Leistung eines (`Referenzmosaik` in `bausteine/Karten.tsx`, Auswahl und Reihenfolge über `start: 1` bis `5` in `daten/referenzen.ts`, Nummer 1 wird groß). Auf dem Bild steht nur der Name der Leistung, keine Beschreibung des Fotos. Der Abschnitt hat den grauen Grund wie die übrigen. Am Rechner ein großes Bild links und vier kleine rechts, am Handy eine Reihe zum Wischen. Leistungsseiten und `/referenzen` zeigen weiter die Karten mit Text.
- **News:** Seite `/news`, Meldungen in `daten/news.ts`, die neueste zuerst. Vorerst nur der ELMAR 2023 von der alten Webseite: Foto groß ganz oben, darunter Text und "Weitere News folgen in Kürze".
- **Häufige Fragen:** Unter jedem Block verlinkt ein Knopf auf den KI-Assistenten, solange es ihn gibt (`Fragen` in `bausteine/Abschnitte.tsx`).
- **Team:** Seit 10.12.2026 ohne Namen (Wunsch von Mat wegen Headhuntern). Nur der Geschäftsführer hat in `daten/team.ts` einen Namen. Neue Fotos nach der Funktion benennen, nie nach der Person. Die Teamgröße steht in `daten/firma.ts` (`mitarbeiter`, `lehrlinge`).
- **Photovoltaik in Grün** (seit 10.12.2026): Auf `/leistungen/photovoltaik` und `/anfrage/photovoltaik` steht in der Kopfzeile das Logo „mat PV-Systems“ (`bausteine/PvLogo.tsx`), und die Hauptfarbe der ganzen Seite ist Hellgrün (`--pv-gruen` in `stil/werte.css`, Umstellung in `stil/pv.css`). Auslöser ist `marke: "pv-systems"` in `daten/leistungen.ts`. Auf grünen Flächen ist die Schrift dunkel, weil Weiß darauf kaum zu lesen wäre. Die Referenzen stehen dort als Galerie oben (`bausteine/Bildergalerie.tsx`). Der Farbton ist vorläufig, bis die Vorlage aus Salzburg da ist.
- **Fotos** (seit 11.12.2026): Die Referenzen zeigen nur echte Arbeiten, aus den Originalen der bisherigen Webseite und vom Instagram-Profil des Betriebs. Symbolfotos von Unsplash heißen `bilder/symbol-*` und stehen nur bei Leistungen ohne gutes eigenes Foto: Anlagenprüfung (Unsplash-Kennung `PkHf7BUWbtk`), Netzwerk (`40XgDxBfYXM`, `_MauPmUJJ08`), Blitzschutz (`QoL8K2kmXG4`), SAT (`78tlEITrQ3Q`). Seit 12.12.2026 auch die drei Karten "Für Eigenheim, Betrieb und Wohnanlage" (`daten/zielgruppen.ts`): Eigenheim `photo-1777196312196-779c0d62e571`, Bürogebäude `photo-1669548163746-e4c4d780e3fb`, Wohnanlage `photo-1612637968894-660373e23b03` (Kennungen auf images.unsplash.com). Sie gehören nie in `daten/referenzen.ts`. Firmensitz und Schulung sind Einzelbilder aus dem Firmenfilm. Alle Originale liegen nur lokal in `bildmaterial/` (nicht im Git). Neue Fotos als WebP, lange Seite höchstens 2000 Pixel.
- **Google-Bewertungen:** stehen in `daten/bewertungen.ts` in der Liste `googleBewertungen`, im Wortlaut aus dem Google-Profil (Stand in `daten/firma.ts`, `google.stand`). Die Seite holt nichts von Google nach. Eine neue Bewertung kommt von Hand dazu: Name und Text unverändert übernehmen, Leistung zuordnen, das Profilbild als WebP mit 96 × 96 px nach `bilder/bewertungen/` legen. Ohne eigenes Bild `bild: null` und bei `farbe` den Farbton des Buchstaben-Bilds eintragen. Danach `google.anzahl`, `google.note` und `google.stand` anpassen.

## Anfrage

Die Anfrage steht auf einer eigenen Seite, `/anfrage`, und auf `/kontakt`. Überall ist es dasselbe Formular. Am Ende von Startseite, Leistungsübersicht, Leistungsseiten und Referenzen steht seit 05.12.2026 kein Formular mehr, sondern ein großer Aufruf in der Mitte ("Sie haben eine Anfrage?", ein Satz, Knopf "Hier anfragen", darunter die Telefonnummer; `Anfrage` in `bausteine/Abschnitte.tsx`, Stil `.aufruf` in `stil/seiten.css`, Wunsch des Auftraggebers). Der Knopf führt zu `/anfrage`, von einer Leistungsseite aus mit gewählter Leistung. Seit 03.12.2026 stehen alle Angaben von Anfang an da (gewählt aus drei Entwürfen: "Alles auf einen Blick"). Vom 29.11. bis 03.12.2026 wählte man zuerst die Leistung, und der Rest erschien erst danach.

- **Ablauf:** Oben steht die Frage "Was haben Sie vor?" mit den neun Leistungen und "Etwas anderes" als Marken zum Antippen, mehrere möglich. Darunter folgen Name und PLZ oder Ort (freiwillig), die Frage "Wie erreichen wir Sie? Eines genügt." mit E-Mail und Telefon, die Frage "Wer fragt an?" (Privatkunde, Gewerbe, Hausverwaltung, freiwillig), die Nachricht, das Foto (freiwillig) und die Einwilligung. Zwei Zusatzfragen erscheinen nur, wenn sie passen: "Wann erreichen wir Sie am besten?", sobald eine Telefonnummer dasteht, und die Firma bei Gewerbe und Hausverwaltung. Die Auswahlen stehen in `daten/anfrage.ts`. Die Rückrufzeit ist eine Angabe des Kunden, keine Zusage des Betriebs.
- **In drei Schritten auf Kontakt und /anfrage (seit 04.12.2026, Wunsch des Auftraggebers):** Dort steht nicht alles auf einmal da. Schritt 1 "Über Sie": Name, PLZ oder Ort, E-Mail oder Telefon, "Wer fragt an?". Schritt 2 "Ihr Vorhaben": erst einer von vier Bereichen (Strom im Haus, Energie & Laden, Sicherheit & Prüfung, Netz & Empfang), dann klappen dessen Leistungen auf, dazu "Etwas anderes". Die Bereiche stehen in `daten/anfrage.ts` (`anfrageBereiche`), jede Leistung in genau einem. Schritt 3 "Details": Nachricht, Foto, Rückrufzeit, Einwilligung, Absenden. Oben zeigt eine dreiteilige Leitung den Fortschritt, fertige Schritte lassen sich dort wieder öffnen. "Weiter" prüft nur die Angaben des eigenen Schritts. Es bleibt ein einziges Formular mit denselben Feldern, der Versand ist unverändert. Ohne Skript stehen alle drei Schritte untereinander und alle Leistungen offen. Auf Startseite, Leistungsseiten, Leistungsübersicht und Referenzen steht weiter alles auf einmal (`schritte` am `Anfrageformular`).
- **Foto:** Man kann ein Foto auch mit der Maus auf das Dateifeld ziehen (seit 04.12.2026). Es läuft durch dieselbe Prüfung wie ein ausgewähltes Foto. Ein eigener Satz dazu steht nicht im Feld, es sieht aus wie vorher (Wunsch des Auftraggebers vom 04.12.2026). Bei der Bewerbung geht das ebenso für PDF, Word und Fotos.
- **Versand:** Die Mail an den Betrieb nennt alle gewählten Leistungen (auch im Betreff), die Kundengruppe mit Firma und die gewünschte Uhrzeit.
- **Hinweise:** Unter den Feldern der Anfrage stehen seit 04.12.2026 keine grauen Hinweise mehr, nur Fehlermeldungen (Wunsch des Auftraggebers). Damit ist auch der Satz je Leistung unter der Nachricht entfallen. `anfrageHinweis` in `daten/leistungen.ts` wird zurzeit nicht angezeigt. Das Bewerbungsformular behält seine beiden Hinweise.
- **Telefon und Kontaktseite:** Unter jedem Anfrageformular steht "Lieber gleich sprechen?" mit der Telefonnummer (`Telefonzeile` in `bausteine/Abschnitte.tsx`). Die rechte Spalte mit Telefon, Erreichbarkeit, E-Mail und Adresse neben dem Formular ist am 04.12.2026 entfallen, die Bewerbung hat sie noch. `/kontakt` beginnt seitdem direkt mit der Anfrage, ohne Seitenkopf und ohne sichtbare Brotkrumen. Die Hauptüberschrift ist dort "Ihre Anfrage an Mat-Elektrotechnik". Seit 05.12.2026 steht die Anfrage dort schmal und mittig wie auf `/anfrage`, mit derselben Überschriftgröße (`Anfrageblock` in `bausteine/Anfrageseite.tsx`, Wunsch des Auftraggebers vom 04.12.). Vorher stand sie links im breiten Raster und rechts blieb der halbe Bildschirm leer. Der Abschnitt "Drei Fragen zur Anfrage" ist dort ebenfalls entfallen, die Fragen in `daten/fragen.ts` nutzt weiter der KI-Assistent. Auch das rote Abschlussband fehlt dort, die Seite endet mit der Anfahrt.
- **Farben im Formular:** Der Fokusring ist dort schwarz (bei "Licht aus" weiß), nicht rot wie auf der übrigen Seite, denn Rot heißt im Formular "hier fehlt etwas". Feldränder nutzen `--f-feldrand` (mindestens 3:1 zum Grund), fehlerhafte Felder `--f-fehlerrand`, beide in `stil/werte.css`.
- **Fehler:** Nach dem Absenden mit Lücken steht über dem Knopf eine Sammelmeldung ("Es fehlen noch 3 Angaben"), die Zahl sinkt beim Nachtragen. Jede Meldung hängt per `aria-describedby` an ihrem Feld, die zu Telefon und E-Mail an beiden.
- **Ohne Skript:** Alle Felder stehen auch ohne Skript da. Das Erscheinen der beiden Zusatzfragen regelt allein das Stylesheet (`stil/formular.css`) mit `:has()`. Browser ohne `:has()` zeigen beide von Anfang an. Abgeschickt wird auch ohne Skript, die Server-Funktion in `app/aktionen.ts` prüft alles noch einmal, auch dass mindestens eine Leistung gewählt ist.
- **Vorgewählte Leistung:** `/anfrage/[leistung]`, eine fertige Seite je Leistung. Dorthin führen die Knöpfe auf den Leistungsseiten. Diese Seiten stehen weder in Suchmaschinen noch in der Sitemap, als Hauptadresse gilt `/anfrage`. Auch im Abschnitt am Ende einer Leistungsseite ist die Leistung schon gewählt.
- **Rahmen:** Die Anfrage-Seite hat denselben Rahmen wie jede Seite: Kopfzeile mit Menü und Knopf, Leitung, feste Leiste am Handy, Fußzeile. Ein Versuch, das dort auszublenden, wurde am 29.11.2026 auf Wunsch des Auftraggebers zurückgenommen.
- **Wege zur Anfrage:** Knopf in Kopfzeile und Handyleiste (`lib/anfrageziel.ts`) und die Knöpfe im Seitenkopf führen zur Anfrage-Seite. Auf der Anfrage-Seite und auf `/kontakt` springt der Knopf nur zum Formular derselben Seite, damit eine angefangene Anfrage nicht verloren geht. Der Aufruf am Seitenende der übrigen Seiten ist `Anfrage` in `bausteine/Abschnitte.tsx`.
- **Schutz (seit 04.12.2026, `app/aktionen.ts`):** Ein unsichtbares Feld fängt automatische Einsendungen ab. Je Absender gehen höchstens fünf Einsendungen in zehn Minuten durch, danach bittet das Formular um Geduld oder einen Anruf. Der Zähler liegt im Arbeitsspeicher der laufenden Funktion, er ist eine Bremse und keine harte Grenze. Anhänge werden an ihren ersten Bytes geprüft, nicht an der Angabe des Browsers: bei der Anfrage nur Bilder (JPEG, PNG, GIF, WebP, HEIC, AVIF), bei der Bewerbung zusätzlich PDF, Word und ODT.
- **Nach dem Absenden:** Die Danke-Seite ersetzt die Formularseite im Verlauf des Browsers (`router.replace`). Mit einem eigenen Eintrag landete man mit der Zurück-Taste auf der abgeschickten Formularseite und wurde sofort wieder zur Danke-Seite geschickt. Next.js behält verlassene Seiten samt ihrem Zustand und zeigt sie beim nächsten Besuch wieder, auch nach einem Klick auf einen Link (`node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`). Deshalb beginnt das Formular nach einer abgeschickten Anfrage neu, sobald die Seite verlassen wird (Hülle `Anfrageformular` in `bausteine/Anfrageformular.tsx`, neuer Schlüssel für das innere `Formular`): Wer danach wieder auf "Kontakt" oder "Anfrage stellen" geht, findet ein leeres Formular beim ersten Schritt und kann eine weitere Anfrage schicken. Ohne das stünde dort noch die Bestätigung mit gesperrtem Knopf. Eine angefangene Anfrage bleibt dagegen stehen. Zur Danke-Seite geht es je Antwort des Servers genau einmal, auch wenn im Verlauf noch ein älterer Eintrag derselben Seite liegt (nach einem Sprung zu `#anfrage`). Die Bewerbung bestätigt an Ort und Stelle, die grünen Haken der Felder verschwinden mit dem Leeren.
- **Prüfen:** lokal mit `ANFRAGE_TESTMODUS=1` in `.env.local`. Dann geht keine Mail hinaus, die Nachricht steht im Protokoll des Servers.
- **Abweichungen von den Vorgaben, alle vom 29.11.2026 auf Wunsch des Auftraggebers:**
  - `Informationsarchitektur.md` und `SEO-Optimierung.md` kennen keine eigene Anfrage-Seite. Sie ist dazugekommen. Das Formular steht außerdem auf `/kontakt`, am Ende von Startseite und Leistungsseiten steht seit 05.12.2026 nur noch der Aufruf mit Knopf dorthin.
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
- **Eigene Seite:** `/fragen`, im Menü "KI-Assistent" (`bausteine/Kopfzeile.tsx`, nur wenn es den Assistenten gibt). Schlicht wie ein Chat: leer steht die Frage mit Feld und Vorschlägen in der Mitte, darüber seit 04.12.2026 ein kleines Zeichen ("Strom-Ring": Blitz mit Lötpunkten, um den ein Ring wie Strom kreist) und ohne den Satz zu Preisen und Terminen, im Gespräch haftet das Feld am unteren Rand. Auf dieser Seite entfallen auf Wunsch des Auftraggebers vom 03.12.2026 die Fußzeile, die Leitung am Rand und der Hinweis unter dem Feld (Antworten können Fehler enthalten, Eingaben gehen an Anthropic, Link zum Datenschutz). Dass ein KI-Assistent antwortet, steht im Vorspann und im Menü. Die Seite folgt "Licht aus" und steht nicht in Suchmaschinen. Beim Warten läuft Strom durch eine kleine Leitung (`.assistent__strom`). Unter dem Feld stehen seit 31.12.2026 der Hinweis auf die KI und die Links zu Datenschutz und Impressum, weil die Fußzeile hier fehlt.
- **Getippte Beispielfragen:** Im leeren Feld der Seite tippt sich eine Beispielfrage nach der anderen, bleibt kurz stehen und wird wieder gelöscht (gewünscht am 03.12.2026, Ablauf und Zeiten wie auf der Startseite von webgipfel.com). Die Fragen stehen in `assistentTippfragen` in `lib/assistent/vorschlaege.ts`. Sie sind reiner Schmuck: Absenden lassen sie sich nicht, Vorleseprogramme überspringen sie. Sobald der Zeiger im Feld steht oder Text darin ist, steht dort der feste Hinweis "Ihre Frage eintippen …", ebenso bei "weniger Bewegung". Nach der ersten Frage heißt er "Weitere Frage eintippen …".
- **Prüfen ohne Schlüssel:** `ASSISTENT_TESTMODUS=1` in `.env.local` zeigt den Assistenten mit fester Probe-Antwort und ohne Kosten. Die Wörter "störung", "voll", "ablehnen" und "lang" in der Frage lösen die jeweiligen Zustände aus. Den Text, den der Assistent bei jeder Frage mitbekommt, zeigt im Testmodus `curl -X POST localhost:4190/api/assistent -H "Content-Type: application/json" --data '{"wissen":true}'`.
- **Kosten und Modell:** Der Auftraggeber hat sich am 03.12.2026 für `claude-haiku-5-5` entschieden, das günstige Modell. Geschätzt, nicht gemessen: Auftrag und Wissen sind rund 60.000 Zeichen, grob 20.000 bis 25.000 Token. Nach der Preisliste vom 03.12.2026 (Eingabe 0,10 US-Dollar je Million Token, in den Zwischenspeicher 0,125, aus dem Zwischenspeicher 0,01, Ausgabe 0,50) kostet die erste Frage nach einer Pause damit etwa 0,3 bis 0,4 US-Cent, jede weitere innerhalb von fünf Minuten unter 0,1 Cent. Die echten Zahlen stehen je Frage im Protokoll von Vercel (Zeilen mit `[assistent]`). Mit `claude-opus-5-5` wären es rund vierzigmal so viel. Die Fassung für Opus mit Ersatzmodell bei abgelehnten Fragen steht in Commit `3b73e20`.
- **Offen (Stand 03.12.2026):** Der Abschnitt in der Datenschutzerklärung ist noch nicht rechtlich geprüft. Dabei auch klären, ob am Eingabefeld ein Hinweis mit Link zum Datenschutz nötig ist: Er wurde auf Wunsch entfernt, und die Seite hat keine Fußzeile. Kommen Antworten zu langsam, in `route.ts` die Sorgfalt von `high` auf `medium` stellen. Echte Handys sind nicht geprüft.
- **Abweichung von den Vorgaben:** Die vier Grundlagen-Dateien kennen keinen Assistenten. Er ist auf Wunsch des Auftraggebers dazugekommen. Die Texte zu Geschichte und Werten (`daten/unternehmen.ts`), die drei Fragen zur Anfrage (`daten/fragen.ts`) und die Schritte der Bewerbung (`daten/stellen.ts`) standen vorher in den Seiten und liegen jetzt als Daten vor, im Wortlaut unverändert, damit Seite und Assistent dieselbe Quelle haben.

## Leistungs-Kacheln auf der Startseite

Die neun Streifen ("Sicherungsreihe", `bausteine/Abschnitte.tsx`, Bedienung in `lib/bedienung.ts`) führen seit 03.12.2026 als Ganzes zur Leistung, nicht nur über den Link "Mehr zu ...". Eine geschlossene Kachel klappt beim Antippen erst auf. Bei einer offenen führt ein Klick oder Tipp auf Bild und Text zur Seite der Leistung, der Mauszeiger zeigt dort "Ansehen". Der Kippschalter selbst schaltet wie bisher, auch mit der Tastatur. Am Handy schließt er die Zeile.

## Karte des Einzugsgebiets

Die Karte auf Startseite, "Über uns" und Kontakt ist eine eigene Karte. Sie lädt nichts von fremden Servern: keine Kacheln, keine Schrift, kein Kartendienst. Eine eingegebene Adresse verlässt den Browser nicht, gerechnet wird auf dem Gerät.

| Teil | Wo |
|---|---|
| Kartendaten (Straßennetz, Gelände, Straßenverzeichnis) | `public/karte/`, gebaut aus OpenStreetMap |
| Lesen des Netzes und Berechnen der schnellsten Strecke | `lib/kartennetz.ts` |
| Adresssuche im Straßenverzeichnis | `lib/kartensuche.ts` |
| Kartenbild mit MapLibre GL (BSD-Lizenz): Stil, Beschriftung, Marker, Strecke | `lib/kartenbild.ts` |
| Bedienung: Suchfeld, Ortswahl, Ergebnis | `bausteine/Gebietskarte.tsx`, `stil/karte.css` |
| Standbild, bis die Karte geladen ist, und ohne Skript | `bilder/karte-einzugsgebiet.webp` |

- **Ausschnitt (seit 12.12.2026, Wunsch von Maximilian):** ganz München und die größeren Orte rundherum, von Fürstenfeldbruck bis Haar und von Starnberg bis Unterschleißheim (`AUSSCHNITT` in `werkzeuge/kartendaten-holen.mjs`). Vorher nur Germering, der Umkreis und der Münchner Westen. Die wählbaren Orte stehen in `daten/orte.ts` in drei Gruppen: Rund um Germering, München, Rund um München.
- **Handy und Rechner:** Unter dem Suchfeld stehen nur die größten Orte als kleine Knöpfe (`vorschlag` in `daten/orte.ts`): am Rechner sechs (München, Dachau, Fürstenfeldbruck, Olching, Unterschleißheim, Unterhaching), am Handy die ersten drei. Alle übrigen erst nach "Alle Orte zeigen", so ist die Spalte neben der Karte nicht länger als die Karte. Auch die Handykarte zeigt in der Übersicht nur die großen Orte, die übrigen erscheinen beim Hineinzoomen (`erstNah`, Grenze 899 px wie das Layout).
- **Laden:** Karte und Daten (zusammen rund 1,1 MB, vor dem größeren Ausschnitt rund 400 KB) laden erst, wenn der Abschnitt in die Nähe des Bildschirms kommt.
- **Hilfsdateien:** `npm install` kopiert den Hintergrund-Rechner von MapLibre und die Kartenschrift nach `public/kartenhelfer/` (`werkzeuge/karte-einrichten.mjs`, Ordner steht in `.gitignore`).
- **Daten erneuern:** Den Auszug für Oberbayern von Geofabrik laden (https://download.geofabrik.de/europe/germany/bayern/oberbayern.html, rund 260 MB, nach `_aufnahme/geofabrik/`), dann `npm run karte:auszug -- _aufnahme/geofabrik/oberbayern-<stand>.osm.pbf` (schreibt die Rohdaten nach `_aufnahme/osm/`, rund 20 Sekunden) und `npm run karte:bauen` (schreibt `public/karte/` und `daten/karte.ts`). Den Ausschnitt legt `AUSSCHNITT` in `werkzeuge/kartendaten-holen.mjs` fest. Der frühere Weg über die Overpass-Schnittstelle (`npm run karte:holen`) geht nicht mehr: overpass-api.de hat Abfragen von diesem Anschluss am 12.12.2026 dauerhaft gesperrt. Nicht über andere Server umgehen.
- **Standbild erneuern:** nach Änderungen am Kartenstil die Karte in der Übersicht in doppelter Auflösung aufnehmen (ohne Knöpfe und Quellenangabe) und als WebP ablegen.
- **Fahrzeit:** Je Straßenstück zählt das erlaubte Tempo mal einem Anteil je Straßenart (Autobahn 0,9, Wohnstraße 0,6), dazu 6 Sekunden je Kreuzung mit einer gleich wichtigen oder wichtigeren Straße. Abgeglichen am 26.11.2026 für alle 14 Orte mit einem Routenplaner auf OSM-Daten: Die Entfernungen stimmen auf 1 bis 2 Prozent, die Zeiten liegen im Mittel 16 Prozent darüber. Das ist gewollt, weil der Routenplaner ohne Verkehr eher zu kurz rechnet. Die Seite nennt die Zeit als "etwa" und als reine Fahrzeit ohne Verkehr, nicht als Zusage.
- **Grenzen:** Das Verzeichnis kennt Straßen, keine Hausnummern. Ziel ist die Mitte der Straße im gewählten Ort. Adressen außerhalb des Ausschnitts findet die Suche nicht. Fußgängerzonen (Marienplatz, Kaufingerstraße) stehen seit 12.12.2026 mit im Verzeichnis, die Strecke führt dort bis zur nächsten befahrbaren Kreuzung. Bei gleichem Straßennamen stehen Germering, die genannten Orte und München vorn.
- **Quellenangabe:** "© OpenStreetMap" auf der Karte ist Pflicht (Lizenz ODbL) und bleibt stehen.
- **Abweichung von `Design.md`, 8.8:** Dort ist die Karte schematisch. Am 26.11.2026 wollte der Auftraggeber eine echte, bedienbare Karte mit Adresseingabe und Fahrzeit. Die Leitung läuft weiter von Germering zu den Orten, jetzt entlang der wirklichen Strecke.
- **Fassung mit Google Maps:** Am 03.12.2026 gebaut (Adresssuche von Google, Fahrzeit mit dem Verkehr von jetzt, Staus auf der Strecke, Einschätzung „normaler Arbeitsbereich“), am 04.12.2026 auf Wunsch des Auftraggebers wegen möglicher Kosten zurückgenommen. Der Code liegt im Branch `google-karte` (Commit `67988bc`), die Anleitung zum Einschalten steht dort in der README unter „Karte von Google Maps“. Wieder einbauen: den Commit „Einzugsgebiet: Google-Karte zurückgenommen, die eigene Karte bleibt“ mit `git revert` zurücknehmen oder `git cherry-pick 67988bc` auf `main`. Den Branch zusammenzuführen (Merge) bringt nichts, weil der Commit schon in der Geschichte von `main` steckt.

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
| `video` | Firmenfilm unten auf "Über uns": Pfad und Dauer. Die Datei `public/videos/firmenfilm-720.mp4` ist dieselbe wie auf der Bewerbungsseite (`karriere-seite/werkzeuge/videos-holen.sh`) |
| `bewerbungsseite` | Adresse der eigenen Bewerbungsseite, auf die "Karriere" verlinkt. Sobald sie ihre Domain hat, hier ändern |

## Cookie-Banner, Messung und Rechtstexte

- **Banner** (seit 24.12.2026, beide Seiten): `bausteine/CookieBanner.tsx`, `lib/messung.ts`, `stil/cookies.css`. Dieselben drei Dateien liegen in `karriere-seite/`, Änderungen in beiden nachziehen. Google Analytics und Vercel Analytics laden erst nach "Zustimmen". Die Wahl gilt zwölf Monate und lässt sich über "Cookie-Einstellungen" in der Fußzeile und in der Datenschutzerklärung ändern. Beim Widerruf löscht die Seite die Cookies von Google und lädt neu.
- **Google Analytics einschalten:** Mess-ID ("G-...") bei `googleAnalytics` in `daten/firma.ts` und `karriere-seite/daten/firma.ts` eintragen. Solange das Feld leer ist, misst nur Vercel, und Banner und Datenschutzerklärung nennen Google nicht. Die alte Webseite nutzt `G-4FX6HS42SH` über den Tag Manager `GTM-TCK6JJX`; erst klären, wem das Konto gehört.
- **Vercel Analytics** ist in beiden Vercel-Projekten eingeschaltet.
- **Rechtstexte:** Hauptseite `app/impressum`, `app/datenschutz`, Bewerbungsseite dieselben Pfade unter `karriere-seite/` (Datenschutz dort mit "du" und Hinweisen für Bewerber). Firmenangaben am 24.12.2026 mit der alten Webseite abgeglichen. Kommt ein neuer Dienst dazu, beide Erklärungen ergänzen.
- **Offen:** rechtliche Prüfung. Im Impressum fehlen Berufsbezeichnung mit Handwerkskammer und die Angabe zur Verbraucherschlichtung (§ 36 VSBG), beides muss der Betrieb liefern. Aufbewahrungsfrist in Google Analytics auf höchstens 14 Monate stellen, so steht es in der Erklärung.

## Schutz gegen fremde Skripte

Beide Seiten schicken eine Content-Security-Policy mit (`next.config.ts` und `karriere-seite/next.config.ts`, seit 31.12.2026): Der Browser lädt Skripte, Bilder und Daten nur vom eigenen Server. Kommt ein fremder Dienst dazu, muss seine Adresse dort hinein, sonst blockiert ihn der Browser. Google Analytics wird mit der Mess-ID von selbst erlaubt.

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

## Karriere-Seite

Eigene Bewerbungsseite mit eigener Domain, als eigene Next.js-App im Ordner `karriere-seite/` (seit 10.12.2026). Sie hat ein eigenes Vercel-Projekt, `mat-elektrotechnik-karriere`. Dort muss das Root Directory `karriere-seite` eingestellt sein. Jeder Push auf `main` baut beide Projekte.

- **Auf der Hauptseite** zeigt `/karriere` seit 10.12.2026 nur noch den Link dorthin. Der Knopf „Zur Bewerbungsseite“ öffnet sie in einem neuen Tab. Die Fassung mit Teamfoto vom 30.12.2026 ist auf Wunsch von Aleksandar seit 31.12.2026 wieder zurückgenommen. Die drei Stellenseiten `/karriere/...` mit eigenem Bewerbungsformular gibt es seit 31.12.2026 nicht mehr, ihre Adressen leiten auf `/karriere` um (`daten/weiterleitungen.ts`).
- **Befehle:** im Ordner `karriere-seite`: `npm install`, `npm run dev` (Port 4192), `npm run build`, `npm run start` (Port 4193). Die App ist in `tsconfig.json` und `eslint.config.mjs` der Hauptseite ausgenommen.
- **Aufbau der Startseite** (Vorlage des Auftraggebers: komm-zu-kuhn.de, seit 10.12.2026 abends bewusst schlicht): Slogan über der Bildfolge, Auszeichnungen mit drei freien Plätzen für Zertifikate, "MAT Elektrotechnik" mit kurzem Text, zwei Bilder, "Komm zu MAT als" mit vier Stellen, Bewerbungsformular, der lange Film über die ganze Breite, Link zur Hauptseite und klein die Rechtstexte. Der Grund ist überall dasselbe Grau, angesprochen wird mit "du".
- **Kopfzeile:** nur Logo und "Bewerben". Über der Bildfolge durchsichtig mit hellem Logo (`public/logo-mat-hell.svg`), beim Rollen weiß.
- **Auftakt:** Hinter dem Slogan (`slogan` in `daten/firma.ts`) läuft stumm eine Bildfolge aus beiden Firmenfilmen (23 Sekunden, ohne eingeblendete Namen). Sie startet nur, wenn der Besucher Bewegung zulässt und nicht im Datensparmodus surft, sonst steht das Standbild (`bausteine/Auftakt.tsx`).
- **Videos:** liegen in `public/videos/` und stammen vom YouTube-Kanal des Betriebs. `werkzeuge/videos-holen.sh` lädt sie und erzeugt alle Dateien neu (braucht yt-dlp und ffmpeg). Keine Datei über 50 MiB, sonst warnt GitHub. Der lange Film ist deshalb in 720p.
- **Bewerbungsformular** (`bausteine/Bewerbungsformular.tsx`, Versand in `app/aktionen.ts`, Auswahl und Grenzen in `daten/bewerbung.ts`): Pflicht sind Stelle, Name, Telefon oder E-Mail und die Einwilligung. Freiwillig: Wohnort, Ausbildung, Berufserfahrung, Nachricht, Lebenslauf, Anschreiben und Zeugnisse (PDF, Word oder Foto, zusammen höchstens 4 MB, weil Vercel je Anfrage nur 4,5 MB annimmt). Eine Stellen-Kachel wählt ihre Stelle im Formular vor. Mit Skript erscheint die Bestätigung im Formular, ohne Skript folgt die Seite `/danke`. Falle gegen automatische Einsendungen und Bremse (fünf Einsendungen in zehn Minuten) sind von der Hauptseite übernommen.
- **Umgebungsvariablen für den Versand:** dieselben Namen wie im Hauptprojekt, im Vercel-Projekt der Karriere-Seite noch einmal eintragen: `RESEND_API_KEY`, `CONTACT_FROM`, `CONTACT_TO`. Ohne sie zeigt das Formular eine Fehlermeldung mit Telefonnummer und E-Mail-Adresse. `ANFRAGE_TESTMODUS=1` verschickt nichts und schreibt die Bewerbung ins Protokoll. Lokal steht das in `karriere-seite/.env.local` (nicht im Repo).
- **Gestaltung und Inhalte:** `stil/werte.css`, die Bausteine sowie `daten/firma.ts` und `daten/stellen.ts` sind von der Hauptseite übernommen. Ändert sich dort etwas, hier nachziehen.
- **Offen:** Zugangsdaten für den Mailversand in Vercel, Zertifikate vom Betrieb, Aufgaben und Anforderungen der Bürostelle, Untertitel des Films, Domain.
- **Stellen:** Unter jeder Kachel klappen Aufgaben, Anforderungen und Angebot auf (seit 31.12.2026, aus `daten/stellen.ts`). Stellen ohne Angaben zeigen nur die Kachel.
- **Suchmaschinen:** gesperrt, solange die Seite auf einer Vercel-Adresse läuft. Sobald im Vercel-Projekt eine eigene Domain die Hauptadresse ist, gibt sie sich mit der nächsten Veröffentlichung von selbst frei (`lib/umgebung.ts`, dazu `app/robots.ts` und `app/sitemap.ts`).
