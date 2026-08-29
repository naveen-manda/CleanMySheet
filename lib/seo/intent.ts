import type { IntentOp, IntentPack } from "@/lib/types";
import { packLabel } from "@/lib/intent";

export type TopicIntent = {
  pack: IntentPack | null;
  op: IntentOp | null;
  badge: string | null;
};

const BY_SLUG: Record<string, TopicIntent> = {
  "crm-contact-cleanup": { pack: "crm", op: null, badge: "CRM pack will be suggested after scan." },
  "hubspot-csv-cleanup": { pack: "crm", op: null, badge: "CRM pack will be suggested after scan." },
  "salesforce-csv-cleanup": { pack: "crm", op: null, badge: "CRM pack will be suggested after scan." },
  "clean-finance-spreadsheet": { pack: "finance", op: null, badge: "Finance pack will be suggested after scan." },
  "european-number-format": { pack: "finance", op: null, badge: "Finance pack will be suggested after scan." },
  "clean-survey-data": { pack: "survey", op: null, badge: "Survey pack will be suggested after scan." },
  "map-yes-no": { pack: "survey", op: null, badge: "Survey pack will be suggested after scan." },
  "remove-duplicate-rows": { pack: null, op: "dedupe", badge: "Exact duplicates will be highlighted after scan." },
  "fuzzy-duplicate-finder": { pack: null, op: "fuzzy", badge: "Near-duplicates wait for your review." },
  "standardize-dates": { pack: null, op: "dates", badge: "Date issues will be highlighted after scan." },
  "format-phone-numbers": { pack: null, op: "phones", badge: "Phone numbers will be highlighted after scan." },
  "split-names": { pack: null, op: "names", badge: "Name split will be in Review after scan." },
  "format-emails": { pack: null, op: "emails", badge: "Email cleanup will be highlighted after scan." },
  "trim-whitespace-csv": { pack: null, op: "trim", badge: "Whitespace cleanup will be highlighted after scan." },
  "unify-empty-values": { pack: null, op: "trim", badge: "Empty placeholders will show after scan." },
  "drop-empty-rows": { pack: null, op: null, badge: "Empty rows and columns are Safe to apply." },
  "fill-missing-down": { pack: null, op: null, badge: "Fill-down waits in Review. Sparse blanks stay put." },
  "privacy-first-data-cleaning": { pack: null, op: null, badge: "Strict mode is on by default. Nothing is uploaded." },
  "spreadsheet-cleaner-vs-chatgpt": { pack: null, op: null, badge: "Named rules change rows. Chatbots do not." },
  "clean-csv-online": { pack: null, op: null, badge: null },
  "clean-excel-file": { pack: null, op: null, badge: null },
};

export function intentForSlug(slug: string): TopicIntent {
  return BY_SLUG[slug] ?? { pack: null, op: null, badge: null };
}

export function cleanHref(intent: TopicIntent): string {
  const params = new URLSearchParams();
  if (intent.pack) params.set("pack", intent.pack);
  if (intent.op) params.set("op", intent.op);
  const q = params.toString();
  return q ? `/clean?${q}` : "/clean";
}

export function intentBadgeText(intent: TopicIntent): string | null {
  if (intent.badge) return intent.badge;
  if (intent.pack) return `${packLabel(intent.pack)} pack will be suggested after scan.`;
  return null;
}
