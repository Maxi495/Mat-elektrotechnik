import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { countdownAntwort, countdownZeigen } from "@/lib/neujahr";

/** Bis zum 1. Januar 2027, 0:00 Uhr steht auf der eigenen Domain der Countdown (lib/neujahr.ts). */
export function proxy(anfrage: NextRequest) {
  if (!countdownZeigen(anfrage.headers.get("host") ?? "", anfrage.nextUrl.pathname)) return NextResponse.next();
  return countdownAntwort({
    titel: "Mat-Elektrotechnik Karriere | Ab 1. Januar 2027",
    zeile: "Neues Jahr. Neue Karriereseite.",
  });
}

export const config = {
  // Alles außer Next.js-Dateien, Vercel-Diensten und Dateien mit Endung (Logo, Schrift, robots.txt).
  matcher: ["/((?!_next/|_vercel/|.*\\.[a-z0-9]+$).*)"],
};
