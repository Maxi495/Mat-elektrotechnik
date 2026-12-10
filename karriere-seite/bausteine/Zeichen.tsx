import type { CSSProperties, ReactNode } from "react";

/**
 * Bildzeichen im Linienstil der Hauptseite (bausteine/Zeichen.tsx dort):
 * Feld 24 × 24, Linie 1,75 px, runde Enden, keine gefüllten Flächen, Farbe vom Text.
 * Hier steht nur, was die Karriere-Seite braucht.
 */
const L = (d: string, key?: string) => <path key={key ?? d} d={d} pathLength={1} />;

const zeichen = {
  telefon: [
    L(
      "M5.2 3.5h3.6l1.9 4.7-2.3 1.5a11.5 11.5 0 0 0 5.9 5.9l1.5-2.3 4.7 1.9v3.6a1.7 1.7 0 0 1-1.7 1.7C10.6 20.5 3.5 13.4 3.5 5.2a1.7 1.7 0 0 1 1.7-1.7z",
    ),
  ],
  brief: [L("M3 6h18v12H3z"), L("M3.5 6.8L12 13l8.5-6.2")],
  pfeil: [L("M4 12h16"), L("M14 6l6 6-6 6")],
  haken: [L("M5 12.5l4.5 4.5L19 7.5")],
  kreuz: [L("M6 6l12 12"), L("M18 6L6 18")],
  warnung: [
    <circle key="k" cx="12" cy="12" r="8.5" pathLength={1} />,
    L("M12 7.5V13"),
    L("M12 16.3v.2"),
  ],
  stecker: [L("M9 3v5"), L("M15 3v5"), L("M6.5 8h11v3.5a5.5 5.5 0 0 1-11 0z"), L("M12 17v4")],
  extern: [L("M10 5H5v14h14v-5"), L("M14 5h5v5"), L("M19 5l-8 8")],
  siegel: [
    <circle key="k" cx="12" cy="9" r="5.5" pathLength={1} />,
    L("M8.6 13.4L7 21l5-2.6 5 2.6-1.6-7.6"),
  ],
  pokal: [
    L("M8 4h8v5a4 4 0 0 1-8 0z"),
    L("M8 6H5a3 3 0 0 0 3 3"),
    L("M16 6h3a3 3 0 0 1-3 3"),
    L("M12 13v4"),
    L("M8.5 20h7"),
  ],
  // Bildfolge anhalten und weiterlaufen lassen, Film abspielen
  pause: [L("M9 6v12"), L("M15 6v12")],
  abspielen: [L("M8.5 5.5v13l10-6.5z")],
} satisfies Record<string, ReactNode[]>;

export type ZeichenName = keyof typeof zeichen;

export function Zeichen({
  name,
  groesse,
  className = "",
  style,
}: {
  name: ZeichenName;
  groesse?: "gross" | "klein";
  className?: string;
  style?: CSSProperties;
}) {
  const klassen = ["zeichen", groesse ? `zeichen--${groesse}` : "", className].filter(Boolean).join(" ");
  return (
    <svg className={klassen} viewBox="0 0 24 24" aria-hidden="true" focusable="false" style={style}>
      {zeichen[name]}
    </svg>
  );
}
