import Link from "next/link";
import { MarketingShell } from "@/components/marketing-shell";
import { JsonLd } from "@/components/json-ld";
import { TOPICS } from "@/lib/seo/topics";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { SITE_NAME } from "@/lib/seo/config";

export const metadata = pageMetadata({
  title: "Spreadsheet cleaning guides",
  description:
    "Guides for cleaning CSV and Excel files: duplicates, dates, names, phones, CRM, finance, surveys. Private, in-browser.",
  path: "/guides",
  keywords: ["spreadsheet cleaning guides", "csv cleaning tutorials", "excel cleanup how to"],
});

export default async function GuidesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = (q ?? "").trim().toLowerCase();
  const topics = query
    ? TOPICS.filter(
        (t) =>
          t.title.toLowerCase().includes(query) ||
          t.h1.toLowerCase().includes(query) ||
          t.keywords.some((k) => k.toLowerCase().includes(query)) ||
          t.answer.toLowerCase().includes(query),
      )
    : TOPICS;

  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Guides", path: "/guides" },
        ])}
      />
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-12">
        <h1 className="text-3xl font-semibold tracking-tight">Guides</h1>
        <p className="mt-2 text-muted-foreground">
          How to clean CSV and Excel files with {SITE_NAME}. Every guide is a real workflow in the
          browser — not a keyword dump.
        </p>
        {query ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Showing {topics.length} result{topics.length === 1 ? "" : "s"} for “{q}”.
          </p>
        ) : null}
        <ul className="mt-8 space-y-5">
          {topics.map((t) => (
            <li key={t.slug}>
              <Link href={`/use/${t.slug}`} className="font-medium underline-offset-4 hover:underline">
                {t.h1}
              </Link>
              <p className="mt-1 text-sm text-muted-foreground">{t.description}</p>
            </li>
          ))}
        </ul>
        {topics.length === 0 ? (
          <p className="mt-8 text-sm text-muted-foreground">
            No matching guide.{" "}
            <Link href="/" className="underline">
              Open the cleaner
            </Link>{" "}
            and search presets instead.
          </p>
        ) : null}
      </div>
    </MarketingShell>
  );
}
