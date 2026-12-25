import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LandingHero } from "@/components/landing-hero";
import { FileDropzone } from "@/components/file-dropzone";
import { JsonLd } from "@/components/json-ld";
import { FAQS } from "@/lib/seo/faqs";
import { FREE_EXPORT_ROW_CAP, PRO_PRICE_LABEL } from "@/lib/constants";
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

const HOME_FAQ_QUESTIONS = [
  "Do you store my spreadsheet on a server?",
  "Is it safe to upload customer data to an online CSV cleaner?",
  "What is the best free way to clean a CSV file online?",
  "Can I clean Excel XLSX in a browser?",
  "How do I remove duplicate rows in Excel without losing similar contacts?",
  "How do I fix mixed date formats in a spreadsheet?",
  "How many rows can I export for free?",
  "Can I reuse the same cleaning steps next month?",
];

const HOME_FAQS = HOME_FAQ_QUESTIONS.map((q) => {
  const item = FAQS.find((f) => f.q === q);
  if (!item) throw new Error(`Missing homepage FAQ: ${q}`);
  return item;
});

const POPULAR_CLEANUPS = [
  {
    slug: "remove-duplicate-rows",
    label: "Remove duplicate rows",
    blurb: "Exact copies gone; near-matches wait for your review.",
  },
  {
    slug: "fuzzy-duplicate-finder",
    label: "Fuzzy duplicate finder",
    blurb: "John Smith vs Jon Smith — you decide, nothing auto-deletes.",
  },
  {
    slug: "standardize-dates",
    label: "Standardize dates",
    blurb: "14/03/2022, March 14, and Excel serials → one format.",
  },
  {
    slug: "split-names",
    label: "Split full names",
    blurb: "First / last from Last, First or First Last. Cities stay put.",
  },
  {
    slug: "format-phone-numbers",
    label: "Format phone numbers",
    blurb: "International form from the country codes already in the column.",
  },
  {
    slug: "crm-contact-cleanup",
    label: "Clean CRM contacts",
    blurb: "Names, phones, emails, and dupes from a HubSpot or Salesforce export.",
  },
] as const;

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
      <section className="mx-auto grid w-full max-w-4xl gap-4 px-4 pb-8 sm:grid-cols-3 sm:items-stretch">
        <Proof
          title="100% private"
          body="Everything runs in your browser. Strict mode (on by default) never sends column samples."
        />
        <Proof
          title="Scan → Review → Apply"
          body="See exactly what will change before anything is modified. Undo any step."
        />
        <Proof
          title="Reusable recipes"
          body="Download a recipe JSON. Drop it with next month’s file to replay the same steps."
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
          <li>Export CSV (free: {FREE_EXPORT_ROW_CAP.toLocaleString("en-US")} rows), a recipe, and a quality report.</li>
        </ol>
      </section>

      <section className="mx-auto w-full max-w-3xl px-4 pb-8 sm:pb-12">
        <h2 className="text-xl font-semibold tracking-tight">Popular cleanups</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {POPULAR_CLEANUPS.map((item) => (
            <li key={item.slug} className="h-full">
              <Link
                href={`/use/${item.slug}`}
                className="flex h-full flex-col rounded-xl border bg-card p-4 transition-colors hover:bg-muted/40"
              >
                <span className="text-sm font-medium">{item.label}</span>
                <p className="mt-1 flex-1 text-xs text-muted-foreground">{item.blurb}</p>
              </Link>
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

      <section className="mx-auto w-full max-w-xl px-4 pb-8 text-center sm:pb-12">
        <h2 className="text-xl font-semibold tracking-tight">Ready to clean your spreadsheet?</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Free export {FREE_EXPORT_ROW_CAP} rows. No account needed.
        </p>
        <div className="mt-5">
          <FileDropzone />
        </div>
      </section>

      <p className="mx-auto max-w-3xl px-4 pb-6 text-center text-xs text-muted-foreground">
        Free export is {FREE_EXPORT_ROW_CAP} rows. Pro ({PRO_PRICE_LABEL}) launching soon.
      </p>
      <SiteFooter />
    </div>
  );
}

function Proof({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex h-full flex-col rounded-xl border bg-card p-4 text-left">
      <h2 className="text-sm font-medium">{title}</h2>
      <p className="mt-1 flex-1 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
