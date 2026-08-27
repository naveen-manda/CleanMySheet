import type { Metadata } from "next";
import { DEFAULT_KEYWORDS, SITE_NAME, SITE_URL } from "@/lib/seo/config";

export function absoluteUrl(path: string) {
  if (!path || path === "/") return SITE_URL;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function pageMetadata({
  title,
  description,
  path,
  keywords = [],
  type = "website",
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  type?: "website" | "article";
}): Metadata {
  const url = absoluteUrl(path);
  const ogTitle = title.includes(SITE_NAME) ? title : `${title} — ${SITE_NAME}`;
  return {
    title,
    description,
    keywords: [...keywords, ...DEFAULT_KEYWORDS].slice(0, 40),
    alternates: {
      canonical: url,
      languages: {
        en: url,
        "en-IN": url,
        "x-default": url,
      },
    },
    openGraph: {
      title: ogTitle,
      description,
      url,
      siteName: SITE_NAME,
      locale: "en_IN",
      alternateLocale: ["en_US", "en_GB"],
      type,
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  };
}
