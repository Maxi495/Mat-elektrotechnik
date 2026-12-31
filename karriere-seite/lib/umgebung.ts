/**
 * Adresse, unter der die Bewerbungsseite läuft, und die Frage, ob Suchmaschinen sie aufnehmen dürfen.
 * Vorbild: lib/umgebung.ts der Hauptseite.
 *
 * Auf der Vercel-Adresse bleibt sie gesperrt. Sobald am Vercel-Projekt eine eigene Domain hängt, schaltet sich die
 * Aufnahme mit der nächsten Veröffentlichung von selbst frei.
 * Umgebungsvariable INDEXIERUNG überschreibt das: "an" gibt frei, "aus" sperrt.
 */
const produktion = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "";
const eigeneDomain =
  process.env.VERCEL_ENV === "production" && produktion !== "" && !produktion.endsWith(".vercel.app");

export const indexierbar =
  process.env.INDEXIERUNG === "an" || (process.env.INDEXIERUNG !== "aus" && eigeneDomain);

export const basisUrl = produktion ? `https://${produktion}` : "http://localhost:4193";
