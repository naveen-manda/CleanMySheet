import Link from "next/link";
import { MarketingShell } from "@/components/marketing-shell";
import { TOPICS } from "@/lib/seo/topics";

export default function NotFound() {
  return (
    <MarketingShell>
      <div className="mx-auto w-full max-w-3xl px-4 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
        <p className="mt-2 text-muted-foreground">
          That URL is not a CleanMySheet page. Open the cleaner or a guide instead.
        </p>
        <p className="mt-6">
          <Link href="/" className="underline">
            Clean a CSV or Excel file
          </Link>
        </p>
        <ul className="mt-8 space-y-2 text-sm">
          {TOPICS.slice(0, 8).map((t) => (
            <li key={t.slug}>
              <Link href={`/use/${t.slug}`} className="underline-offset-4 hover:underline">
                {t.h1}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </MarketingShell>
  );
}
