#!/bin/bash
# Holt die beiden Filme vom YouTube-Kanal der Mat-Elektrotechnik GmbH und rechnet sie fürs Web um.
# Braucht yt-dlp und ffmpeg. Aufruf: bash karriere-seite/werkzeuge/videos-holen.sh
#
# Ergebnis in public/videos/:
#   kurzfilm-1080.mp4        Kurzversion (2:06), 1080p, für große Bildschirme, rund 33 MB
#   kurzfilm-720.mp4         Kurzversion, 720p, für Handys, rund 19 MB
#   firmenfilm-720.mp4       lange Fassung (6:25), 720p, auf knapp 49 MiB gerechnet.
#                            GitHub warnt ab 50 MiB je Datei, deshalb nicht größer.
#   start-1080.mp4           stumme Bildfolge für den Auftakt (20,5 s), rund 6 MB. Dieselben
#                            start-Dateien liegen auch in public/videos/ der Hauptseite.
#   start-720.mp4            dieselbe Bildfolge für Handys, rund 3 MB
#   start-standbild.webp     erstes Bild der Bildfolge
#
# Alle Videos: H.264 mit 30 Bildern je Sekunde, Kopfdaten vorn, damit der Film sofort startet
# und man springen kann. Der Ton der Filme bleibt unverändert (AAC).
#
# Die Standbilder in bilder/film/ stammen aus dem langen Film: werkstatt-nah, handgriff und besprechung
# aus der 4K-Fassung (rund 4:57, 5:00 und 5:37), elmar-preis aus Minute 2:29.
set -euo pipefail

KURZ_ID="_a6GA54wBp4" # Mat-Elektrotechnik GmbH "Kurzversion"
LANG_ID="5Y2JIY9enoQ" # Mat-Elektrotechnik GmbH

ORT="$(cd "$(dirname "$0")/.." && pwd)"
ZIEL="$ORT/public/videos"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$ZIEL"

hole() {
  yt-dlp --no-warnings --no-progress \
    -f "bv*[height<=1080][vcodec^=avc1]+ba[ext=m4a]/b[height<=1080]" \
    --merge-output-format mp4 -o "$TMP/$2.%(ext)s" "https://www.youtube.com/watch?v=$1"
}
hole "$KURZ_ID" kurz
hole "$LANG_ID" lang

BILD=(-profile:v high -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709)
LEISE=(-hide_banner -loglevel error -y)

# Kurzversion, 1080p: feste Qualität, Datenrate gedeckelt.
ffmpeg "${LEISE[@]}" -i "$TMP/kurz.mp4" -map 0:v:0 -map 0:a:0 -map_metadata -1 \
  -vf "fps=30000/1001" \
  -c:v libx264 -preset slow -crf 26 -maxrate 3000k -bufsize 6000k -level:v 4.0 "${BILD[@]}" \
  -c:a copy -movflags +faststart "$ZIEL/kurzfilm-1080.mp4"

# Kurzversion, 720p für Handys.
ffmpeg "${LEISE[@]}" -i "$TMP/kurz.mp4" -map 0:v:0 -map 0:a:0 -map_metadata -1 \
  -vf "fps=30000/1001,scale=1280:720:flags=lanczos" \
  -c:v libx264 -preset slow -crf 25 -maxrate 1600k -bufsize 3200k -level:v 3.1 "${BILD[@]}" \
  -c:a copy -movflags +faststart "$ZIEL/kurzfilm-720.mp4"

# Lange Fassung, 720p: zwei Durchgänge auf eine feste Dateigröße.
for durchgang in 1 2; do
  if [ "$durchgang" = 1 ]; then
    ton=(-an -f null /dev/null)
  else
    ton=(-map 0:a:0 -c:a copy -movflags +faststart "$ZIEL/firmenfilm-720.mp4")
  fi
  ffmpeg "${LEISE[@]}" -i "$TMP/lang.mp4" -map 0:v:0 -map_metadata -1 \
    -vf "fps=30000/1001,scale=1280:720:flags=lanczos" \
    -c:v libx264 -preset veryslow -b:v 930k -pass "$durchgang" -passlogfile "$TMP/lang-pass" \
    -level:v 3.1 "${BILD[@]}" "${ton[@]}"
done

# Bildfolge für den Auftakt: neun kurze Szenen aus beiden Filmen, ohne Überblendung und ohne
# eingeblendete Namen, stumm. Je Zeile: Film, Start (s), Dauer (s), Tempo (0.5 = halbe Geschwindigkeit).
SZENEN=(
  "kurz 16.4 1.9 1"     # Firmensitz mit Fuhrpark
  "kurz 48.5 2.2 1"     # Schulung in der Werkstatt, alle Kollegen
  "lang 129.25 2.2 1"   # drei Kollegen mit Bauteil
  "kurz 86.9 2.3 1"     # Fahrzeug unterwegs
  "lang 307.25 2.6 1"   # Treppenhaus mit Logo
  "lang 296.85 1.8 1"   # drei Kollegen an der Übungswand
  "lang 294.25 2.2 1"   # Hände an der Übungswand
  "kurz 100.25 3.0 1"   # Plan am Bildschirm, Besprechung
  "kurz 113.85 1.15 0.5" # Handschlag, halbe Geschwindigkeit
)
n=0
: >"$TMP/liste.txt"
for szene in "${SZENEN[@]}"; do
  read -r film start dauer tempo _ <<<"$szene"
  n=$((n + 1))
  teil="$TMP/teil-$(printf %02d "$n").mp4"
  ffmpeg "${LEISE[@]}" -ss "$start" -t "$dauer" -i "$TMP/$film.mp4" -an \
    -vf "setpts=PTS/$tempo,fps=30000/1001,scale=1920:1080:flags=lanczos,format=yuv420p" \
    -c:v libx264 -preset fast -crf 10 "$teil"
  echo "file '$teil'" >>"$TMP/liste.txt"
done
ffmpeg "${LEISE[@]}" -f concat -safe 0 -i "$TMP/liste.txt" -c copy "$TMP/vorschau-roh.mp4"

ffmpeg "${LEISE[@]}" -i "$TMP/vorschau-roh.mp4" -an -map_metadata -1 \
  -c:v libx264 -preset slow -crf 27 -maxrate 2600k -bufsize 5200k -level:v 4.0 "${BILD[@]}" \
  -movflags +faststart "$ZIEL/start-1080.mp4"
ffmpeg "${LEISE[@]}" -i "$TMP/vorschau-roh.mp4" -an -map_metadata -1 \
  -vf "scale=1280:720:flags=lanczos" \
  -c:v libx264 -preset slow -crf 27 -maxrate 1200k -bufsize 2400k -level:v 3.1 "${BILD[@]}" \
  -movflags +faststart "$ZIEL/start-720.mp4"
ffmpeg "${LEISE[@]}" -i "$TMP/vorschau-roh.mp4" -frames:v 1 -vf "scale=1600:-2:flags=lanczos" \
  -c:v libwebp -quality 80 "$ZIEL/start-standbild.webp"

ls -la "$ZIEL"
