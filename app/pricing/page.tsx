import Link from "next/link";
import { MarketingShell } from "@/components/marketing-shell";
import { JsonLd } from "@/components/json-ld";
import { buttonVariants } from "@/components/ui/button";
import { FREE_EXPORT_ROW_CAP, PRO_PRICE_LABEL } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { PricingCta } from "@/components/pricing-cta";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { SITE_NAME } from "@/lib/seo/config";

export const metadata = pageMetadata({
  title: "Pricing",
  description: `${SITE_NAME} is free to scan and preview any CSV or Excel file. Free export is ${FREE_EXPORT_ROW_CAP} rows. Pro (${PRO_PRICE_LABEL}) for unlimited export is on the waitlist — we will email you when it is live.`,
  path: "/pricing",
  keywords: ["csv cleaner pricing", "excel cleaner free", "spreadsheet cleaning subscription"],
});

export default function PricingPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Pricing", path: "/pricing" },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "OfferCatalog",
            name: `${SITE_NAME} plans`,
            itemListElement: [
              { "@type": "Offer", name: "Free", price: "0", priceCurrency: "USD" },
              {
                "@type": "Offer",
                name: "Pro",
                price: "9",
                priceCurrency: "USD",
                availability: "https://schema.org/PreOrder",
              },
            ],
          },
        ]}
      />
      <div className="mx-auto grid w-full max-w-4xl flex-1 gap-6 px-4 py-10 sm:grid-cols-2 sm:py-16">
        <div className="rounded-xl border p-6">
          <h1 className="text-lg font-medium">Free</h1>
          <p className="mt-1 text-3xl font-semibold">$0</p>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li>Full-file scan and preview in your browser</li>
            <li>Export {FREE_EXPORT_ROW_CAP} rows</li>
            <li>Recipes & quality reports</li>
            <li>Strict mode (nothing leaves the device)</li>
          </ul>
          <Link href="/" className={cn(buttonVariants({ variant: "outline" }), "mt-6")}>
            Start cleaning
          </Link>
        </div>
        <div className="rounded-xl border border-primary p-6">
          <h2 className="text-lg font-medium">Pro</h2>
          <p className="mt-1 text-xs font-medium uppercase tracking-wide text-primary">Coming next week</p>
          <p className="mt-1 text-3xl font-semibold">
            {PRO_PRICE_LABEL.replace("/mo", "")}
            <span className="text-base font-normal text-muted-foreground">/mo</span>
          </p>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li>Unlimited export</li>
            <li>Cloud saved recipes</li>
            <li>No branding on the quality report</li>
            <li>No house ads</li>
            <li>Google Sheets & batch on the roadmap</li>
          </ul>
          <PricingCta />
        </div>
      </div>
    </MarketingShell>
  );
}
