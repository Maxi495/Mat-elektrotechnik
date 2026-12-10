import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Unterlagen und fremde Projekte, die nur lokal im Ordner liegen und nicht zur Webseite gehören:
    "elektrotechnik-haus/**",
    "mds/**",
    "_aufnahme/**",
    // Eigene App mit eigenem Vercel-Projekt:
    "karriere-seite/**",
    // Kopie des Hintergrund-Rechners der Kartenbibliothek (werkzeuge/karte-einrichten.mjs)
    "public/kartenhelfer/**",
  ]),
]);

export default eslintConfig;
