import type { CatalogPreset, OpType, RecipeStep } from "@/lib/types";
import { DATE_OUTPUT_FORMAT } from "@/lib/constants";

let stepSeq = 0;
export function makeStep(type: OpType, params: Record<string, unknown> = {}): RecipeStep {
  stepSeq += 1;
  return {
    id: `${type}_${stepSeq}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    params: { ...params },
    enabled: true,
  };
}

export function stepSignature(type: OpType, params: Record<string, unknown> = {}): string {
  return `${type}:${JSON.stringify(params)}`;
}

export const CATALOG: CatalogPreset[] = [
  {
    id: "trim",
    name: "Trim whitespace",
    category: "text",
    blurb: "Leading, trailing, and extra internal spaces",
    keywords: ["trim", "whitespace", "spaces"],
    ops: [{ type: "trim" }],
  },
  {
    id: "unify-empty",
    name: "Unify empty values",
    category: "missing",
    blurb: "N/A, NULL, -, empty → blank",
    keywords: ["empty", "null", "n/a", "missing"],
    ops: [{ type: "emptyUnify" }],
  },
  {
    id: "standardize-dates",
    name: "Standardize dates",
    category: "normalization",
    blurb: "Convert mixed dates to YYYY-MM-DD",
    keywords: ["date", "datetime", "format"],
    ops: [{ type: "dates", params: { format: DATE_OUTPUT_FORMAT } }],
  },
  {
    id: "uk-dates",
    name: "Dates as DD/MM/YYYY",
    category: "localization",
    blurb: "Output dates as DD/MM/YYYY",
    keywords: ["date", "dmy", "dd/mm"],
    ops: [{ type: "dates", params: { format: "dd/MM/yyyy" } }],
  },
  {
    id: "us-dates",
    name: "Dates as MM/DD/YYYY",
    category: "localization",
    blurb: "Output dates as MM/DD/YYYY",
    keywords: ["date", "mdy", "mm/dd"],
    ops: [{ type: "dates", params: { format: "MM/dd/yyyy" } }],
  },
  {
    id: "clean-numbers",
    name: "Clean numbers",
    category: "normalization",
    blurb: "Strip ₹ $ €, commas, and accounting negatives; auto-detect grouping",
    keywords: ["number", "currency", "accounting", "rupee", "inr"],
    ops: [{ type: "textToNumber", params: { locale: "auto" } }],
  },
  {
    id: "eu-numbers",
    name: "European number format",
    category: "localization",
    blurb: "1.234,56 → 1234.56",
    keywords: ["number", "europe", "comma"],
    ops: [{ type: "textToNumber", params: { locale: "eu" } }],
  },
  {
    id: "phone-international",
    name: "Format phone numbers",
    category: "normalization",
    blurb: "Normalize to +91 98765 43210 international form",
    keywords: ["phone", "mobile", "contact", "e164", "whatsapp"],
    ops: [{ type: "phone", params: { style: "international" } }],
  },
  {
    id: "phone-parens",
    name: "Format phones (US parens)",
    category: "normalization",
    blurb: "US/Canada numbers as (555) 123-4567",
    keywords: ["phone", "mobile", "nanp", "us"],
    ops: [{ type: "phone", params: { style: "parens" } }],
  },
  {
    id: "phone-dashed",
    name: "Format phones (US dashed)",
    category: "normalization",
    blurb: "US/Canada numbers as 555-123-4567",
    keywords: ["phone", "dash", "nanp", "us"],
    ops: [{ type: "phone", params: { style: "dashed" } }],
  },
  {
    id: "format-emails",
    name: "Format emails",
    category: "normalization",
    blurb: "Lowercase and trim emails",
    keywords: ["email", "mail"],
    ops: [{ type: "email" }],
  },
  {
    id: "extract-domain",
    name: "Extract domain from email",
    category: "text",
    blurb: "New column with the domain part",
    keywords: ["email", "domain", "segment"],
    ops: [{ type: "extractDomain" }],
  },
  {
    id: "title-case",
    name: "Title Case",
    category: "text",
    blurb: "Names and places in Title Case",
    keywords: ["capitalization", "case", "title"],
    ops: [{ type: "case", params: { style: "title" } }],
  },
  {
    id: "upper-case",
    name: "UPPERCASE",
    category: "text",
    blurb: "Convert text to uppercase",
    keywords: ["caps", "upper"],
    ops: [{ type: "case", params: { style: "upper" } }],
  },
  {
    id: "split-names",
    name: "Extract first/last name",
    category: "structural",
    blurb: "Last, First and First Last",
    keywords: ["name", "split", "first", "last"],
    ops: [{ type: "splitNames" }],
  },
  {
    id: "split-address",
    name: "Split address",
    category: "structural",
    blurb: "Street, city, state, zip",
    keywords: ["address", "zip", "mailing"],
    ops: [{ type: "splitAddress" }],
  },
  {
    id: "split-comma",
    name: "Text to columns (comma)",
    category: "structural",
    blurb: "Split a column on commas",
    keywords: ["split", "delimiter", "columns"],
    ops: [{ type: "splitDelim", params: { delimiter: "," } }],
  },
  {
    id: "merge-name",
    name: "Merge first + last name",
    category: "structural",
    blurb: "Combine First Name and Last Name",
    keywords: ["merge", "full name"],
    ops: [{ type: "mergeColumns", params: { separator: " " } }],
  },
  {
    id: "dedup-exact",
    name: "Remove exact duplicates",
    category: "dedup",
    blurb: "Drop rows that match on unlocked columns",
    keywords: ["duplicate", "dedup", "unique"],
    ops: [{ type: "dedupExact" }],
  },
  {
    id: "dedup-fuzzy",
    name: "Fuzzy duplicate detection",
    category: "dedup",
    blurb: "Flag near-duplicates for review",
    keywords: ["fuzzy", "similar", "jon smith"],
    ops: [{ type: "dedupFuzzy" }],
  },
  {
    id: "dedup-keys",
    name: "Identify duplicate keys",
    category: "dedup",
    blurb: "Extra rows sharing email or ID",
    keywords: ["email", "id", "key", "conflict"],
    ops: [{ type: "dedupKeys" }],
  },
  {
    id: "fill-down",
    name: "Fill missing down",
    category: "missing",
    blurb: "Copy the value from the row above",
    keywords: ["fill", "ffill", "blank"],
    ops: [{ type: "fillDown" }],
  },
  {
    id: "drop-empty",
    name: "Drop empty rows/columns",
    category: "missing",
    blurb: "Remove entirely blank rows and columns",
    keywords: ["empty", "blank", "drop"],
    ops: [{ type: "dropEmpty" }],
  },
  {
    id: "strip-html",
    name: "Remove HTML tags",
    category: "text",
    blurb: "Strip tags from pasted web content",
    keywords: ["html", "tags", "scrape"],
    ops: [{ type: "stripHtml" }],
  },
  {
    id: "strip-special",
    name: "Remove special characters",
    category: "text",
    blurb: "Keep letters, numbers, and ._- on SKU-like columns",
    keywords: ["sku", "special", "alphanumeric"],
    ops: [{ type: "stripSpecial" }],
  },
  {
    id: "map-gender",
    name: "Standardize gender",
    category: "structural",
    blurb: "M / Male / Man → Male",
    keywords: ["gender", "sex", "survey"],
    ops: [{ type: "mapGender" }],
  },
  {
    id: "map-yesno",
    name: "Standardize yes/no",
    category: "structural",
    blurb: "Y, 1, true → Yes",
    keywords: ["yes", "boolean", "true"],
    ops: [{ type: "mapYesNo" }],
  },
  {
    id: "unicode",
    name: "Unicode normalization",
    category: "localization",
    blurb: "é → e for matching names",
    keywords: ["accent", "unicode", "normalize"],
    ops: [{ type: "unicodeFold" }],
  },
  {
    id: "crm",
    name: "CRM Cleanup",
    category: "domain",
    blurb: "Names, phones, emails, duplicates",
    keywords: ["crm", "contacts", "leads"],
    ops: [
      { type: "trim" },
      { type: "emptyUnify" },
      { type: "splitNames" },
      { type: "phone", params: { style: "international" } },
      { type: "email" },
      { type: "dedupExact" },
    ],
  },
  {
    id: "finance",
    name: "Financial statements",
    category: "domain",
    blurb: "Accounting negatives, dates, numbers",
    keywords: ["finance", "quickbooks", "accounting"],
    ops: [
      { type: "trim" },
      { type: "emptyUnify" },
      { type: "textToNumber", params: { locale: "auto" } },
      { type: "dates", params: { format: DATE_OUTPUT_FORMAT } },
    ],
  },
  {
    id: "survey",
    name: "Survey responses",
    category: "domain",
    blurb: "Empties, trim, yes/no, dedup",
    keywords: ["survey", "forms", "likert"],
    ops: [{ type: "trim" }, { type: "emptyUnify" }, { type: "mapYesNo" }, { type: "mapLikert" }, { type: "dedupExact" }],
  },
  {
    id: "ecommerce",
    name: "E-commerce orders",
    category: "domain",
    blurb: "SKU, price, quantity, date, customer name",
    keywords: ["shopify", "amazon", "order", "sku"],
    ops: [
      { type: "trim" },
      { type: "emptyUnify" },
      { type: "stripSpecial" },
      { type: "textToNumber", params: { locale: "auto" } },
      { type: "dates", params: { format: DATE_OUTPUT_FORMAT } },
      { type: "splitNames" },
      { type: "dedupExact" },
    ],
  },
  {
    id: "hr",
    name: "HR employee data",
    category: "domain",
    blurb: "Names, phone, email, address. SSN-like columns stay locked.",
    keywords: ["hr", "employee", "people"],
    ops: [
      { type: "trim" },
      { type: "emptyUnify" },
      { type: "splitNames" },
      { type: "splitAddress" },
      { type: "phone", params: { style: "international" } },
      { type: "email" },
      { type: "case", params: { style: "title" } },
      { type: "maskSsn" },
    ],
  },
  {
    id: "real-estate",
    name: "Real estate listings",
    category: "domain",
    blurb: "Address, price, dates",
    keywords: ["mls", "listing", "property"],
    ops: [
      { type: "trim" },
      { type: "splitAddress" },
      { type: "textToNumber", params: { locale: "auto" } },
      { type: "dates", params: { format: DATE_OUTPUT_FORMAT } },
    ],
  },
  {
    id: "inventory",
    name: "Inventory data",
    category: "domain",
    blurb: "Part numbers, empties, duplicates",
    keywords: ["erp", "stock", "sku", "inventory"],
    ops: [
      { type: "trim" },
      { type: "emptyUnify" },
      { type: "stripSpecial" },
      { type: "textToNumber", params: { locale: "auto" } },
      { type: "dedupExact" },
    ],
  },
  {
    id: "phone-digits",
    name: "Format phones (digits only)",
    category: "normalization",
    blurb: "Keep digits, preserve a leading + (E.164)",
    keywords: ["phone", "digits", "e164"],
    ops: [{ type: "phone", params: { style: "digits" } }],
  },
  {
    id: "lower-case",
    name: "lowercase",
    category: "text",
    blurb: "Convert text to lowercase",
    keywords: ["caps", "lower", "case"],
    ops: [{ type: "case", params: { style: "lower" } }],
  },
  {
    id: "sentence-case",
    name: "Sentence case",
    category: "text",
    blurb: "Capitalize the first letter of the cell",
    keywords: ["caps", "sentence", "case"],
    ops: [{ type: "case", params: { style: "sentence" } }],
  },
  {
    id: "split-space",
    name: "Text to columns (space)",
    category: "structural",
    blurb: "Split a column on spaces",
    keywords: ["split", "delimiter", "space"],
    ops: [{ type: "splitDelim", params: { delimiter: " " } }],
  },
  {
    id: "split-tab",
    name: "Text to columns (tab)",
    category: "structural",
    blurb: "Split a column on tabs",
    keywords: ["split", "delimiter", "tab", "tsv"],
    ops: [{ type: "splitDelim", params: { delimiter: "\t" } }],
  },
  {
    id: "merge-city-state",
    name: "Merge city + state",
    category: "structural",
    blurb: "Combine City and State columns",
    keywords: ["merge", "city", "state"],
    ops: [{ type: "mergeColumns", params: { separator: ", " } }],
  },
  {
    id: "fill-up",
    name: "Fill missing up",
    category: "missing",
    blurb: "Copy the value from the row below",
    keywords: ["fill", "bfill", "blank"],
    ops: [{ type: "fillUp" }],
  },
  {
    id: "interpolate",
    name: "Interpolate missing numbers",
    category: "missing",
    blurb: "Linear fill between numeric neighbors",
    keywords: ["interpolate", "gap", "sensor", "series"],
    ops: [{ type: "interpolate" }],
  },
  {
    id: "extract-area-code",
    name: "Extract area code from phone",
    category: "text",
    blurb: "New column with the 3-digit US area code",
    keywords: ["phone", "area code", "region"],
    ops: [{ type: "extractAreaCode" }],
  },
  {
    id: "pad-zeros",
    name: "Pad with zeros",
    category: "text",
    blurb: "00123-style IDs, invoices, and ZIP codes",
    keywords: ["pad", "zeros", "invoice", "zip"],
    ops: [{ type: "padZeros" }],
  },
  {
    id: "merge-dupes",
    name: "Merge duplicate rows",
    category: "dedup",
    blurb: "Collapse key matches: sum numbers, keep first non-blank text",
    keywords: ["merge", "duplicate", "sum", "consolidate"],
    ops: [{ type: "mergeDupes" }],
  },
  {
    id: "transpose",
    name: "Transpose table",
    category: "structural",
    blurb: "Swap rows and columns (first column becomes headers)",
    keywords: ["transpose", "pivot", "swap"],
    ops: [{ type: "transpose" }],
  },
  {
    id: "unpivot",
    name: "Unpivot columns",
    category: "structural",
    blurb: "Wide → long. Locked (or first) columns stay; the rest become Field/Value",
    keywords: ["unpivot", "melt", "long", "wide"],
    ops: [{ type: "unpivot" }],
  },
  {
    id: "mask-ssn",
    name: "Mask SSN / national ID",
    category: "text",
    blurb: "Keep last four digits only",
    keywords: ["ssn", "sin", "mask", "privacy", "hr"],
    ops: [{ type: "maskSsn" }],
  },
  {
    id: "map-likert",
    name: "Standardize Likert scales",
    category: "structural",
    blurb: "Strongly agree → 5, Neutral → 3",
    keywords: ["likert", "survey", "agree", "rating"],
    ops: [{ type: "mapLikert" }],
  },
];

export function getCatalogPreset(id: string): CatalogPreset | undefined {
  return CATALOG.find((p) => p.id === id);
}

export function searchCatalog(query: string): CatalogPreset[] {
  const q = query.trim().toLowerCase();
  if (!q) return CATALOG;
  return CATALOG.filter((p) => {
    const hay = `${p.name} ${p.blurb} ${p.keywords.join(" ")} ${p.category}`.toLowerCase();
    return hay.includes(q) || q.split(/\s+/).every((w) => hay.includes(w));
  });
}

export function stepsFromPreset(preset: CatalogPreset): RecipeStep[] {
  return preset.ops.map((op) => makeStep(op.type, op.params ?? {}));
}

export function appendPreset(recipe: RecipeStep[], presetId: string): RecipeStep[] {
  const preset = getCatalogPreset(presetId);
  if (!preset) return recipe;
  const existing = new Set(recipe.filter((s) => s.enabled).map((s) => stepSignature(s.type, s.params)));
  const next = [...recipe];
  for (const op of preset.ops) {
    const sig = stepSignature(op.type, op.params ?? {});
    if (existing.has(sig)) continue;
    next.push(makeStep(op.type, op.params ?? {}));
    existing.add(sig);
  }
  return next;
}

export function recipeHasPreset(recipe: RecipeStep[], presetId: string): boolean {
  const preset = getCatalogPreset(presetId);
  if (!preset) return false;
  const existing = new Set(recipe.filter((s) => s.enabled).map((s) => stepSignature(s.type, s.params)));
  return preset.ops.every((op) => existing.has(stepSignature(op.type, op.params ?? {})));
}

export function pendingPresetIds(recipe: RecipeStep[], ids: string[]): string[] {
  return ids.filter((id) => !recipeHasPreset(recipe, id));
}

export function recipeFromPresetIds(ids: string[]): RecipeStep[] {
  let recipe: RecipeStep[] = [];
  for (const id of ids) recipe = appendPreset(recipe, id);
  return recipe;
}

export function normalizeImportedSteps(steps: RecipeStep[]): RecipeStep[] {
  return steps.map((s) => ({
    id: s.id && s.id !== s.type ? s.id : makeStep(s.type, s.params ?? {}).id,
    type: s.type,
    params: s.params ?? {},
    enabled: s.enabled !== false,
  }));
}
