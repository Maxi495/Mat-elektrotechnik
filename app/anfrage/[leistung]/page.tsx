import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Anfrageseite } from "@/bausteine/Anfrageseite";
import { leistungen, leistungNachSlug } from "@/daten/leistungen";
import { seitenMeta } from "@/lib/seo";

/**
 * Der Inhalt hängt von der Adresse ab und liegt fertig erzeugt bereit.
 * Beim Seitenwechsel wartet der Browser kurz auf diese Seite, statt zuerst einen leeren Platzhalter zu zeigen.
 */
export const instant = false;

/** Für jede der neun Leistungen eine Anfrage-Seite, auf der die Leistung schon gewählt ist. */
export function generateStaticParams() {
  return leistungen.map((l) => ({ leistung: l.slug }));
}

/**
 * Dieselbe Seite wie /anfrage, nur mit gewählter Leistung: nicht in Suchmaschinen,
 * als Hauptadresse gilt /anfrage.
 */
export async function generateMetadata({ params }: PageProps<"/anfrage/[leistung]">): Promise<Metadata> {
  const { leistung: slug } = await params;
  const l = leistungNachSlug(slug);
  if (!l) return {};
  return seitenMeta({
    titel: `Anfrage zu ${l.name} | Mat-Elektrotechnik`,
    beschreibung: `Ihre Anfrage zu ${l.name} an Mat-Elektrotechnik in Germering. Wir melden uns bei Ihnen. Die Beratung ist kostenlos.`,
    pfad: "/anfrage",
    index: false,
  });
}

export default async function AnfrageZurLeistung({ params }: PageProps<"/anfrage/[leistung]">) {
  const { leistung: slug } = await params;
  const l = leistungNachSlug(slug);
  if (!l) notFound();
  return <Anfrageseite leistung={l} />;
}
