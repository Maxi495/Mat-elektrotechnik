import type { MetadataRoute } from "next";
import { basisUrl } from "@/lib/umgebung";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/impressum", "/datenschutz"].map((pfad) => ({ url: new URL(pfad, basisUrl).toString() }));
}
