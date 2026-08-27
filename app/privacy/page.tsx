import { MarketingShell } from "@/components/marketing-shell";
import { JsonLd } from "@/components/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { SITE_NAME, SITE_URL } from "@/lib/seo/config";

export const metadata = pageMetadata({
  title: "Privacy",
  description:
    "CleanMySheet processes CSV and Excel files in your browser. Strict mode (default) does not send column samples or rows to a server.",
  path: "/privacy",
  keywords: ["private csv cleaner", "spreadsheet privacy", "data never uploaded"],
});

export default function PrivacyPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Privacy", path: "/privacy" },
        ])}
      />
      <article className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-12">
        <h1 className="text-3xl font-semibold tracking-tight">Privacy</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          {SITE_NAME} ({SITE_URL}) is built so spreadsheet cleaning can happen without uploading the
          file. Parsing, scanning, recipes, preview, and export run in JavaScript on your device.
        </p>
        <h2 className="mt-8 text-lg font-medium">Strict mode (default on)</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Column samples are not sent to a language model. Optional Haiku classification is opt-in
          by turning Strict mode off. Even then, full rows are not posted — only short samples from
          columns the local detector is unsure about.
        </p>
        <h2 className="mt-8 text-lg font-medium">Accounts and payments</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          If the operator enables Supabase, email is collected at sign-in for download gating and
          saved recipes. Stripe processes Pro payments. Spreadsheet files are not stored as a product
          feature.
        </p>
        <h2 className="mt-8 text-lg font-medium">Cookies and ads</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Free accounts may see a first-party upgrade promo. There is no third-party ad network in
          this product. Theme preference may be stored locally.
        </p>
        <h2 className="mt-8 text-lg font-medium">Jurisdiction</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          The product is offered from India at cleanmysheet.in and is usable worldwide. Because
          cleaning is client-side, the sheet itself does not travel to our origin in Strict mode.
        </p>
      </article>
    </MarketingShell>
  );
}
