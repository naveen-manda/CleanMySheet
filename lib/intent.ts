import type { IntentOp, IntentPack, ScanIssue } from "@/lib/types";

export const OP_TO_ISSUE: Record<IntentOp, string> = {
  dedupe: "dupes",
  fuzzy: "fuzzy",
  dates: "dates",
  phones: "phone",
  names: "names",
  emails: "email",
  trim: "trim",
};

export function isIntentPack(value: string | null | undefined): value is IntentPack {
  return value === "crm" || value === "finance" || value === "survey";
}

export function isIntentOp(value: string | null | undefined): value is IntentOp {
  return (
    value === "dedupe" ||
    value === "fuzzy" ||
    value === "dates" ||
    value === "phones" ||
    value === "names" ||
    value === "emails" ||
    value === "trim"
  );
}

export function defaultIssueSelected(
  issues: ScanIssue[],
  pack: IntentPack | null,
  op: IntentOp | null,
): Record<string, boolean> {
  const selected: Record<string, boolean> = {};
  for (const issue of issues) {
    selected[issue.id] = issue.bucket === "safe" && Boolean(issue.presetId);
  }
  if (pack === "crm") {
    for (const id of ["phone", "names", "fuzzy"] as const) {
      if (issues.some((issue) => issue.id === id && issue.presetId)) selected[id] = true;
    }
  }
  if (pack === "finance") {
    selected.fuzzy = false;
    selected.names = false;
  }
  if (pack === "survey") {
    selected.names = false;
    selected.fuzzy = false;
  }
  if (op) {
    const id = OP_TO_ISSUE[op];
    if (issues.some((issue) => issue.id === id && issue.presetId)) {
      selected[id] = true;
    }
  }
  return selected;
}

export function packLabel(pack: IntentPack): string {
  if (pack === "crm") return "CRM";
  if (pack === "finance") return "Finance";
  return "Survey";
}
