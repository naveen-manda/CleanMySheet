import { MarketingShell } from "@/components/marketing-shell";
import { JsonLd } from "@/components/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { SITE_NAME, SITE_URL } from "@/lib/seo/config";
import { FREE_EXPORT_ROW_CAP, PRO_PRICE_LABEL } from "@/lib/constants";

export const metadata = pageMetadata({
  title: "Terms",
  description: `Terms for using ${SITE_NAME}: client-side spreadsheet cleaning, free export limits, and the Pro waitlist.`,
  path: "/terms",
  keywords: ["cleanmysheet terms", "csv cleaner terms of use"],
});

export default function TermsPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Terms", path: "/terms" },
        ])}
      />
      <article className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-12">
        <h1 className="text-3xl font-semibold tracking-tight">Terms of use</h1>
        <p className="mt-2 text-xs text-muted-foreground">Last updated: 27 August 2026</p>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          These terms govern use of {SITE_NAME} at {SITE_URL}. By using the site you agree to them.
        </p>

        <h2 className="mt-8 text-lg font-medium">The service</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {SITE_NAME} is a browser tool for cleaning CSV and Excel files. Processing runs on your
          device. We do not provide legal, accounting, or data-protection advice. You are
          responsible for the files you open and for how you use the output.
        </p>

        <h2 className="mt-8 text-lg font-medium">Free use</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          You may clean and preview files without an account. Free CSV export is capped at{" "}
          {FREE_EXPORT_ROW_CAP} rows. Preview of the full file is unlimited. Recipe JSON and the
          quality report are not row-capped.
        </p>

        <h2 className="mt-8 text-lg font-medium">Pro waitlist</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Pro (intended {PRO_PRICE_LABEL} for unlimited export and related features) is not for
          sale yet. Joining the waitlist is not a purchase and does not create a paid subscription.
          We will email you when Google sign-in and Pro checkout are available. You can ignore that
          mail. Prices and features may change before launch.
        </p>

        <h2 className="mt-8 text-lg font-medium">Acceptable use</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Do not abuse the waitlist (fake or harvested emails, automated spam). Do not use the tool
          to break the law. We may drop waitlist entries that look automated.
        </p>

        <h2 className="mt-8 text-lg font-medium">No warranty</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          The site is provided as is. Cleaning heuristics can be wrong. Always review the diff
          before you rely on an export. We are not liable for lost data, missed duplicates, or
          business decisions made from cleaned files, to the extent Indian law allows.
        </p>

        <h2 className="mt-8 text-lg font-medium">Changes</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          We may update these terms when accounts or payments launch. Continued use after a posted
          change means you accept the new terms.
        </p>
      </article>
    </MarketingShell>
  );
}
