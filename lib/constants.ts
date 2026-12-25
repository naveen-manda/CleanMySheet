import type { OpType, RecipeStep } from "@/lib/types";

export const FREE_EXPORT_ROW_CAP = 5000;
export const WORKER_ROW_THRESHOLD = 5000;
export const FUZZY_SIMILARITY_THRESHOLD = 0.85;
export const FUZZY_PAIR_CAP = 200;
export const CLASSIFY_CONFIDENCE_THRESHOLD = 0.9;
export const SAMPLE_PATH = "/samples/messy-crm.csv";
export const RECIPE_VERSION = 2 as const;
export const DATE_OUTPUT_FORMAT = "yyyy-MM-dd";
export const LOCAL_RECIPE_KEY = "cleanmysheet:last-recipes";
export const STRICT_STORAGE_KEY = "cleanmysheet:strict-mode";
export const PRO_PRICE_LABEL = "$9/mo";
export const BRAND = "CleanMySheet";

export const OP_LABELS: Record<OpType, string> = {
  trim: "Trim whitespace",
  emptyUnify: "Unify empty values",
  textToNumber: "Convert text to numbers",
  dates: "Standardize dates",
  splitNames: "Split names",
  splitAddress: "Split address",
  splitDelim: "Split text to columns",
  mergeColumns: "Merge columns",
  phone: "Format phone numbers",
  email: "Format emails",
  extractDomain: "Extract email domain",
  case: "Fix capitalization",
  dedupExact: "Remove exact duplicates",
  dedupFuzzy: "Review fuzzy duplicates",
  dedupKeys: "Duplicate keys",
  fillDown: "Fill missing down",
  dropEmpty: "Drop empty rows/columns",
  stripSpecial: "Remove special characters",
  stripHtml: "Remove HTML tags",
  mapGender: "Standardize gender",
  mapYesNo: "Standardize yes/no",
  unicodeFold: "Unicode normalize",
  fillUp: "Fill missing up",
  interpolate: "Interpolate missing numbers",
  extractAreaCode: "Extract area code",
  padZeros: "Pad with zeros",
  mergeDupes: "Merge duplicate rows",
  transpose: "Transpose table",
  unpivot: "Unpivot columns",
  maskSsn: "Mask SSN / national ID",
  mapLikert: "Standardize Likert scales",
};

export const DEFAULT_RECIPE: RecipeStep[] = [];

export const EMPTY_UNIFIERS = new Set([
  "",
  "-",
  "--",
  "—",
  "n/a",
  "na",
  "n.a.",
  "n.a",
  "null",
  "none",
  "nil",
  "#n/a",
  "#na",
  "undefined",
  ".",
  "empty",
]);

export const ID_LOCK_PATTERN =
  /^(id|uuid|guid|pk|rowid)|(_id|Id|ID|UUID)$/;
