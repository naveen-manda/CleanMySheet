import Link from "next/link";
import { notFound } from "next/navigation";
import { MarketingShell } from "@/components/marketing-shell";
import { JsonLd } from "@/components/json-ld";
import { buttonVariants } from "@/components/ui/button";
import { getTopic, TOPIC_SLUGS, TOPICS } from "@/lib/seo/topics";
import { pageMetadata } from "@/lib/seo/metadata";
import { articleJsonLd, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo/jsonld";
import { SITE_NAME } from "@/lib/seo/config";
import { cn } from "@/lib/utils";
import { FileDropzone } from "@/components/file-dropzone";
import { cleanHref, intentBadgeText, intentForSlug } from "@/lib/seo/intent";

export function generateStaticParams() {
  return TOPIC_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const topic = getTopic(slug);
  if (!topic) return {};
  return pageMetadata({
    title: topic.title,
    description: topic.description,
    path: `/use/${topic.slug}`,
    keywords: topic.keywords,
    type: "article",
  });
}

export default async function TopicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const topic = getTopic(slug);
  if (!topic) notFound();

  const intent = intentForSlug(slug);
  const badge = intentBadgeText(intent);

  const related = topic.related
    .map((s) => TOPICS.find((t) => t.slug === s))
    .filter(Boolean) as typeof TOPICS;

  const howTo = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: topic.h1,
    description: topic.answer,
    step: topic.steps.map((text, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      name: `Step ${i + 1}`,
      text,
    })),
  };

  return (
    <MarketingShell>
      <JsonLd
        data={[
          articleJsonLd(topic),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Guides", path: "/guides" },
            { name: topic.h1, path: `/use/${topic.slug}` },
          ]),
          howTo,
          faqJsonLd([{ q: topic.h1, a: topic.answer }]),
        ]}
      />
      <article className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-12">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
          {SITE_NAME} guide
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-balance">{topic.h1}</h1>
        <p className="seo-answer mt-4 text-base leading-relaxed text-pretty">{topic.answer}</p>
        {badge ? <p className="mt-4 text-sm text-muted-foreground">{badge}</p> : null}
        <div className="mt-6">
          <FileDropzone pack={intent.pack} op={intent.op} />
        </div>
        <Link
          href={cleanHref(intent)}
          className={cn(buttonVariants({ variant: "outline" }), "mt-3 h-11 w-full sm:h-8 sm:w-auto")}
        >
          Open the cleaner
        </Link>

        <h2 className="mt-12 text-lg font-medium">Steps</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
          {topic.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        {topic.sections.map((section) => (
          <section key={section.heading} className="mt-10">
            <h2 className="text-lg font-medium">{section.heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{section.body}</p>
          </section>
        ))}

        <section className="mt-10 rounded-xl border p-4">
          <h2 className="text-lg font-medium">Related searches this page answers</h2>
          <ul className="mt-2 flex flex-wrap gap-2 text-sm">
            {topic.keywords.map((k) => (
              <li key={k} className="rounded-md bg-muted px-2 py-1 text-muted-foreground">
                {k}
              </li>
            ))}
          </ul>
        </section>

        {related.length > 0 && (
          <nav className="mt-10" aria-label="Related guides">
            <h2 className="text-lg font-medium">Related guides</h2>
            <ul className="mt-3 space-y-2">
              {related.map((t) => (
                <li key={t.slug}>
                  <Link href={`/use/${t.slug}`} className="text-sm underline-offset-4 hover:underline">
                    {t.h1}
                  </Link>
                  <p className="text-xs text-muted-foreground">{t.description}</p>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </article>
    </MarketingShell>
  );
}
