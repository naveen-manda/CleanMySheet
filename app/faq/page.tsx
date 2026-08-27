import Link from "next/link";
import { MarketingShell } from "@/components/marketing-shell";
import { JsonLd } from "@/components/json-ld";
import { FAQS } from "@/lib/seo/faqs";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/seo/jsonld";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata = pageMetadata({
  title: "FAQ — Clean CSV and Excel in the browser",
  description:
    "Answers about cleaning CSV and Excel files privately: duplicates, dates, names, phones, free export limits, and Strict mode.",
  path: "/faq",
  keywords: ["csv cleaner faq", "excel cleaning questions", "how to clean spreadsheet"],
});

export default function FaqPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={[
          faqJsonLd(),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "FAQ", path: "/faq" },
          ]),
        ]}
      />
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-12">
        <h1 className="text-3xl font-semibold tracking-tight">Frequently asked questions</h1>
        <p className="mt-2 text-muted-foreground">
          Direct answers for search, assistants, and humans. The product is the same as the homepage
          dropzone.
        </p>
        <Link href="/" className={cn(buttonVariants(), "mt-6 h-11 w-full sm:h-8 sm:w-auto")}>
          Open the cleaner
        </Link>
        <dl className="mt-10 space-y-8">
          {FAQS.map((item) => (
            <div key={item.q}>
              <dt className="font-medium">{item.q}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</dd>
            </div>
          ))}
        </dl>
      </div>
    </MarketingShell>
  );
}
