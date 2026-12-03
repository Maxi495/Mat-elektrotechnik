/**
 * KI-Assistent: an oder aus.
 *
 * Der Assistent erscheint nur, wenn der Server einen Schlüssel der Claude Console hat
 * (Umgebungsvariable ANTHROPIC_API_KEY, in Vercel und lokal in .env.local). Ohne Schlüssel gibt es
 * weder den Knopf noch die Schnittstelle. Der Schlüssel steht nie im Code.
 *
 * ASSISTENT=aus schaltet ihn ab, auch wenn ein Schlüssel da ist.
 * ASSISTENT_TESTMODUS=1 zeigt ihn ohne Schlüssel mit einer festen Probe-Antwort, um die Oberfläche
 * zu prüfen. Auf der veröffentlichten Seite gilt der Testmodus nie.
 *
 * Gelesen wird beim Bau der Seite: Nach einer Änderung in Vercel neu veröffentlichen.
 */
export const assistentTestmodus =
  process.env.ASSISTENT_TESTMODUS === "1" && process.env.VERCEL_ENV !== "production";

export const assistentAktiv =
  process.env.ASSISTENT !== "aus" && (Boolean(process.env.ANTHROPIC_API_KEY) || assistentTestmodus);
