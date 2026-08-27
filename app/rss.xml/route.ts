import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo/config";
import { TOPICS } from "@/lib/seo/topics";
import { FAQS } from "@/lib/seo/faqs";

export async function GET() {
  const items = TOPICS.map(
    (t) => `    <item>
      <title><![CDATA[${t.title}]]></title>
      <link>${SITE_URL}/use/${t.slug}</link>
      <guid>${SITE_URL}/use/${t.slug}</guid>
      <description><![CDATA[${t.description}]]></description>
    </item>`,
  ).join("\n");

  const faqItems = FAQS.map(
    (f) => `    <item>
      <title><![CDATA[${f.q}]]></title>
      <link>${SITE_URL}/faq</link>
      <description><![CDATA[${f.a}]]></description>
    </item>`,
  ).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
  <channel>
    <title>${SITE_NAME} guides</title>
    <link>${SITE_URL}</link>
    <description>${SITE_DESCRIPTION}</description>
    <language>en-in</language>
${items}
${faqItems}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
