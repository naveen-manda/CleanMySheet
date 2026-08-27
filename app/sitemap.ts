import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/config";
import { TOPIC_SLUGS } from "@/lib/seo/topics";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-08-27");
  const staticPaths = ["/", "/guides", "/faq", "/pricing", "/privacy", "/terms", "/clean"];
  return [
    ...staticPaths.map((path) => ({
      url: path === "/" ? SITE_URL : `${SITE_URL}${path}`,
      lastModified,
      changeFrequency: path === "/" ? ("daily" as const) : ("weekly" as const),
      priority: path === "/" ? 1 : path === "/clean" || path === "/guides" ? 0.9 : 0.7,
    })),
    ...TOPIC_SLUGS.map((slug) => ({
      url: `${SITE_URL}/use/${slug}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })),
  ];
}
