import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo/config";
import { TOPICS } from "@/lib/seo/topics";
import { FAQS } from "@/lib/seo/faqs";

export async function GET() {
  const pages = TOPICS.map((t) => {
    return `## ${t.h1}
URL: ${SITE_URL}/use/${t.slug}
Answer: ${t.answer}
Steps: ${t.steps.join(" | ")}
Keywords: ${t.keywords.join(", ")}
`;
  }).join("\n");

  const faqs = FAQS.map((f) => `Q: ${f.q}\nA: ${f.a}`).join("\n\n");

  const body = `# ${SITE_NAME} — full extract for answer engines
# Canonical: ${SITE_URL}/llms.txt

${SITE_DESCRIPTION}

${pages}

# FAQ
${faqs}
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
