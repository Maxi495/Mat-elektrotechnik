import type { MetadataRoute } from "next";
import { basisUrl, indexierbar } from "@/lib/umgebung";

export default function robots(): MetadataRoute.Robots {
  if (!indexierbar) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: "/danke" }, sitemap: `${basisUrl}/sitemap.xml` };
}
