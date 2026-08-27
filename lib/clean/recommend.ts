import type { ScanResult } from "@/lib/types";

const ISSUE_TO_PRESET: Record<string, string> = {
  trim: "trim",
  emptyUnify: "unify-empty",
  dates: "standardize-dates",
  textToNumber: "clean-numbers",
  splitNames: "split-names",
  phone: "phone-parens",
  email: "format-emails",
  dedupExact: "dedup-exact",
  dedupFuzzy: "dedup-fuzzy",
  splitAddress: "split-address",
  fillDown: "fill-down",
  dropEmpty: "drop-empty",
  stripHtml: "strip-html",
  mapGender: "map-gender",
  mapYesNo: "map-yesno",
};

const ORDER = [
  "trim",
  "unify-empty",
  "standardize-dates",
  "clean-numbers",
  "phone-parens",
  "format-emails",
  "extract-domain",
  "extract-area-code",
  "title-case",
  "split-names",
  "split-address",
  "map-gender",
  "map-yesno",
  "map-likert",
  "strip-html",
  "fill-down",
  "fill-up",
  "interpolate",
  "pad-zeros",
  "drop-empty",
  "dedup-exact",
  "dedup-fuzzy",
  "dedup-keys",
  "merge-dupes",
];

export function recommendPresetIds(scan: ScanResult | null): string[] {
  if (!scan) return ["trim"];
  const ids = new Set<string>(["trim"]);
  for (const issue of scan.issues) {
    const mapped = issue.presetId ?? ISSUE_TO_PRESET[issue.type];
    if (mapped) ids.add(mapped);
  }
  return ORDER.filter((id) => ids.has(id));
}

export function domainPresetForScan(scan: ScanResult | null): string {
  if (!scan) return "survey";
  const types = new Set(scan.columns.filter((c) => c.confidence >= 0.5).map((c) => c.type));
  if (types.has("name") || types.has("email") || types.has("phone")) return "crm";
  if (types.has("currency") || types.has("number")) return "finance";
  return "survey";
}
