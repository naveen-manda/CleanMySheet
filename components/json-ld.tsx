export function JsonLd({ data }: { data: unknown | unknown[] }) {
  const payload = Array.isArray(data)
    ? {
        "@context": "https://schema.org",
        "@graph": data.map(withoutContext),
      }
    : data;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(payload) }}
    />
  );
}

function withoutContext(value: unknown): unknown {
  if (!value || typeof value !== "object") return value;
  const record = value as Record<string, unknown>;
  if (!("@context" in record)) return value;
  const { ["@context"]: _ctx, ...rest } = record;
  return rest;
}
