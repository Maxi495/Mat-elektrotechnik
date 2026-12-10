/** Auswahl und Grenzen des Bewerbungsformulars. Formular (Browser) und Versand (Server) lesen beide von hier. */

export const erfahrungen = [
  { id: "keine", name: "Noch keine" },
  { id: "bis-2", name: "Bis 2 Jahre" },
  { id: "2-bis-5", name: "2 bis 5 Jahre" },
  { id: "ueber-5", name: "Mehr als 5 Jahre" },
] as const;

export const unterlagen = [
  { id: "lebenslauf", name: "Lebenslauf", mehrere: false },
  { id: "anschreiben", name: "Anschreiben", mehrere: false },
  { id: "zeugnisse", name: "Zeugnisse", mehrere: true },
] as const;

export type UnterlageId = (typeof unterlagen)[number]["id"];

/**
 * Alle Dateien zusammen. Vercel nimmt höchstens 4,5 MB je Anfrage an, darin stecken auch die übrigen Angaben.
 * Gehört zu bodySizeLimit in next.config.ts.
 */
export const MAX_GESAMT = 4 * 1024 * 1024;
export const MAX_GESAMT_TEXT = "4 MB";
/** Höchstens so viele Dateien insgesamt. */
export const MAX_DATEIEN = 10;

export const istEmail = (wert: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(wert);
export const istTelefon = (wert: string): boolean => wert.replace(/[^\d]/g, "").length >= 6;
