/**
 * Logo der Photovoltaik-Abteilung "mat PV-Systems" (Verbesserungsliste vom 07.12.2026): die Buchstaben "mat"
 * aus dem Original-Logo (public/logo-mat.svg), das "a" grün, darunter "PV-Systems" statt "Electric Smiling".
 * Schreibweise und Aufbau wie auf dem Bauschild im Foto bilder/photovoltaik-neubau-geruest.webp.
 *
 * Vorläufig: Das Grün und die Schrift der Unterzeile richten sich später nach der Vorlage einer Firma aus
 * Salzburg, deren Name noch fehlt. Bis dahin steht die Unterzeile in der Schrift der Seite (Figtree).
 * "m" und "t" nehmen die Schriftfarbe der Umgebung an, damit das Logo auch auf dunklem Grund lesbar ist.
 */
export function PvLogo({ className }: { className?: string }) {
  return (
    <svg
      className={["pv-logo", className].filter(Boolean).join(" ")}
      viewBox="0 0 1184 618.78"
      role="img"
      aria-label="mat PV-Systems"
    >
      <g transform="translate(-57 0)">
        <path fill="currentColor" d="M1125.76,0v102.5h82.76V177h-82.76V324.73q0,19.72,10.18,30.88t24.2,11.14q26.75,0,45.21-24.2L1241,409.4q-44.57,40.76-93.9,40.75t-83.42-32.45q-34.06-32.5-34.05-88.52V0" />
        <path fill="currentColor" d="M372,241.4V445.07H271.23V257.86c0-27.15-5.28-78.93-55.92-78.93-62.12,0-62.37,54.75-62.37,81.49V445.07H57.44V102.51h95.5v19.23c14-16.09,35.75-25,69.7-25,21.66,0,41.28,1.78,58.91,14.5s30.88,28.24,39.78,46.48a134.46,134.46,0,0,1,53.18-48.38c22.28-11.47,44.66-12.59,67.16-12.59,40.32,0,70.5,12,95.11,36s36.94,58.68,36.94,104.1V445.07H489.08V257.86c0-64.79-29.85-78.59-62.06-78.59-19.1,0-55,18.41-55,62.12" />
        <path fill="var(--pv-gruen)" d="M879,102.51v28.65q-38.21-34.37-89.77-34.38-66.25,0-116.53,47.75-42.82,40.63-49.14,104.61h84.07c10.18-33.27,39.64-57.33,74.39-57.33h37.92v27.25h56.88a2.38,2.38,0,0,1,2.38,2.38v19a2.39,2.39,0,0,1-2.38,2.38H819.94v64h56.88a2.38,2.38,0,0,1,2.38,2.38v19a2.37,2.37,0,0,1-2.38,2.35H819.94v27.27H782c-34.75,0-64.21-24.06-74.39-57.33H624.05q7.34,60.66,47.38,100.74,49,49,114.6,49,52.21,0,93-33.11v28h96.13V102.51H879Z" />
      </g>
      <text x="0" y="590" className="pv-logo__zeile">
        PV-Systems
      </text>
    </svg>
  );
}
