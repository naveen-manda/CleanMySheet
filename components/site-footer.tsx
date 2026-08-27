import Link from "next/link";
import { BrandLogo } from "@/components/brand";
import { TOPICS } from "@/lib/seo/topics";

export function SiteFooter() {
  const clusters = [
    { href: "/use/clean-csv-online", label: "Clean CSV" },
    { href: "/use/clean-excel-file", label: "Clean Excel" },
    { href: "/use/remove-duplicate-rows", label: "Remove duplicates" },
    { href: "/use/standardize-dates", label: "Fix dates" },
    { href: "/use/crm-contact-cleanup", label: "CRM cleanup" },
    { href: "/faq", label: "FAQ" },
    { href: "/pricing", label: "Pricing" },
    { href: "/privacy", label: "Privacy" },
    { href: "/terms", label: "Terms" },
  ];

  return (
    <footer className="mt-auto border-t px-4 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] text-sm">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 sm:flex-row sm:justify-between">
        <div>
          <BrandLogo height={28} />
          <p className="mt-2 max-w-sm text-muted-foreground">
            Private spreadsheet cleaner for CSV and Excel. Runs in your browser in India and worldwide.
          </p>
        </div>
        <nav aria-label="Guides" className="grid grid-cols-2 gap-x-6 gap-y-2 text-muted-foreground">
          {clusters.map((l) => (
            <Link key={l.href} href={l.href} className="min-h-9 py-1 hover:text-primary">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
      <ul className="mx-auto mt-6 hidden max-w-5xl flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground md:flex">
        {TOPICS.map((t) => (
          <li key={t.slug}>
            <Link href={`/use/${t.slug}`} className="hover:text-foreground">
              {t.h1.replace(/\s+/g, " ").slice(0, 48)}
            </Link>
          </li>
        ))}
      </ul>
    </footer>
  );
}
