import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LandingHero } from "@/components/landing-hero";
import { JsonLd } from "@/components/json-ld";
import { FAQS } from "@/lib/seo/faqs";
import { TOPICS } from "@/lib/seo/topics";
import {
  faqJsonLd,
  howToJsonLd,
  organizationJsonLd,
  softwareJsonLd,
  websiteJsonLd,
} from "@/lib/seo/jsonld";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo/config";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "Clean CSV & Excel in the browser",
  description: SITE_DESCRIPTION,
  path: "/",
  keywords: [
    "clean csv online",
    "clean excel online",
    "spreadsheet cleaner",
    "remove duplicate rows csv",
  ],
});

const HOME_FAQS = FAQS.slice(0, 8);

export default function HomePage() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <JsonLd
        data={[
          organizationJsonLd(),
          websiteJsonLd(),
          softwareJsonLd(),
          howToJsonLd(),
          faqJsonLd(HOME_FAQS),
          {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: SITE_NAME,
            url: `${SITE_URL}/`,
            speakable: {
              "@type": "SpeakableSpecification",
              cssSelector: [".seo-answer", "h1"],
            },
          },
        ]}
      />
      <SiteHeader />
      <LandingHero />
      <section className="mx-auto grid w-full max-w-4xl gap-4 px-4 pb-8 sm:grid-cols-3">
        <Proof
          title="Private by default"
          body="Parsing and cleaning run on your machine. Strict mode never sends column samples anywhere."
        />
        <Proof
          title="Shows its work"
          body="Scan first, then apply. Toggle any step, undo the last change, hover a cell to see why it moved."
        />
        <Proof
          title="Replay next month"
          body="Download a recipe JSON with the CSV. Same columns later? Apply the same clean in one click."
        />
      </section>

      <section className="mx-auto w-full max-w-3xl px-4 pb-8 sm:pb-12">
        <h2 className="text-xl font-semibold tracking-tight">What is spreadsheet cleaning?</h2>
        <p className="seo-answer mt-3 text-sm leading-relaxed text-muted-foreground">
          Spreadsheet cleaning is turning a messy CSV or Excel export into a consistent table: one
          date format, blank cells instead of N/A, no accidental duplicate rows, parsed numbers, and
          split name or address fields. {SITE_NAME} does that in the browser with named, reversible
          steps — not by pasting the file into a chatbot.
        </p>
        <h2 className="mt-10 text-xl font-semibold tracking-tight">How to clean a CSV or Excel file</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
          <li>Drop a .csv, .xlsx, or .xls file. Nothing is uploaded in Strict mode.</li>
          <li>Read the scan for duplicates, dates, phones, empties, and names.</li>
          <li>Apply Recommended or search presets (CRM, finance, survey).</li>
          <li>Preview Original, Cleaned, and Diff. Undo any step.</li>
          <li>Export CSV (free: 500 rows), a recipe, and a quality report.</li>
        </ol>
      </section>

      <section className="mx-auto w-full max-w-3xl px-4 pb-8 sm:pb-12">
        <h2 className="text-xl font-semibold tracking-tight">Popular cleanups</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {TOPICS.slice(0, 10).map((t) => (
            <li key={t.slug}>
              <Link href={`/use/${t.slug}`} className="text-sm font-medium underline-offset-4 hover:underline">
                {t.h1}
              </Link>
              <p className="mt-1 text-xs text-muted-foreground">{t.keywords[0]}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm">
          <Link href="/guides" className="underline-offset-4 hover:underline">
            All guides
          </Link>
          {" · "}
          <Link href="/faq" className="underline-offset-4 hover:underline">
            FAQ
          </Link>
        </p>
      </section>

      <section className="mx-auto w-full max-w-3xl px-4 pb-8 sm:pb-12">
        <h2 className="text-xl font-semibold tracking-tight">Questions people ask</h2>
        <dl className="mt-4 space-y-6">
          {HOME_FAQS.map((item) => (
            <div key={item.q}>
              <dt className="text-sm font-medium">{item.q}</dt>
              <dd className="mt-1 text-sm text-muted-foreground">{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="mx-auto max-w-3xl px-4 pb-6 text-center text-xs text-muted-foreground">
        Free export is 500 rows. Pro removes the cap.
      </p>
      <SiteFooter />
    </div>
  );
}

function Proof({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl border bg-card p-4 text-left">
      <h2 className="text-sm font-medium">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
