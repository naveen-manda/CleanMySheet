import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/seo/config";
import { FAQS } from "@/lib/seo/faqs";
import { TOPICS } from "@/lib/seo/topics";
import type { FaqItem } from "@/lib/seo/faqs";
import { FREE_EXPORT_ROW_CAP } from "@/lib/constants";

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/brand/icon.svg`,
    description: SITE_DESCRIPTION,
    areaServed: ["IN", "US", "GB", "EU", "Worldwide"],
    sameAs: [] as string[],
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_TAGLINE,
    inLanguage: ["en", "en-IN"],
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/guides?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function softwareJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "Data cleaning, spreadsheet, CSV, Excel",
    operatingSystem: "Web browser",
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    offers: [
      {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        description: `Free: full preview, ${FREE_EXPORT_ROW_CAP.toLocaleString("en-US")}-row CSV export`,
      },
      {
        "@type": "Offer",
        price: "9",
        priceCurrency: "USD",
        description: "Pro: unlimited export, saved recipes",
      },
    ],
    featureList: [
      "Client-side CSV and Excel parsing",
      "Remove duplicate rows",
      "Fuzzy duplicate review",
      "Standardize dates including Excel serials",
      "Split names and addresses",
      "Format phones and emails",
      "Replayable cleaning recipes",
      "Strict privacy mode",
    ],
    browserRequirements: "Requires JavaScript",
    countriesSupported: "IN,US,GB,AU,CA,SG,AE,Worldwide",
  };
}

export function faqJsonLd(items: FaqItem[] = FAQS) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function howToJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: "How to clean a CSV or Excel file in the browser",
    description: SITE_TAGLINE,
    totalTime: "PT2M",
    step: [
      {
        "@type": "HowToStep",
        name: "Upload",
        text: "Drop a CSV or Excel file. Parsing runs locally.",
      },
      {
        "@type": "HowToStep",
        name: "Scan",
        text: "Review detected duplicates, dates, phones, empties, and names.",
      },
      {
        "@type": "HowToStep",
        name: "Apply presets",
        text: "Apply recommended fixes or search the catalog (CRM, finance, survey).",
      },
      {
        "@type": "HowToStep",
        name: "Export",
        text: "Download cleaned CSV, a replayable recipe, and a quality report.",
      },
    ],
  };
}

export function breadcrumbJsonLd(parts: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: parts.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: p.name,
      item: `${SITE_URL}${p.path}`,
    })),
  };
}

export function articleJsonLd(topic: (typeof TOPICS)[number]) {
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: topic.h1,
    description: topic.description,
    url: `${SITE_URL}/use/${topic.slug}`,
    author: { "@type": "Organization", name: SITE_NAME },
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    mainEntityOfPage: `${SITE_URL}/use/${topic.slug}`,
    inLanguage: "en-IN",
    keywords: topic.keywords.join(", "),
    about: topic.keywords.map((k) => ({ "@type": "Thing", name: k })),
  };
}

export function speakableJsonLd(cssSelectors: string[]) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: cssSelectors,
    },
  };
}
