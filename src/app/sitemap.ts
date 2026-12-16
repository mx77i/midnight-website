import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/about", "/club", "/events", "/gallery", "/apply", "/rules", "/privacy"];
  return pages.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: p === "/events" ? "weekly" : "monthly", priority: p === "" ? 1 : 0.7 }));
}
