export type CellValue = string | number | boolean | null;

export type Column = {
  id: string;
  name: string;
  originalName: string;
};

export type Row = {
  id: string;
  values: Record<string, CellValue>;
};

export type Grid = {
  columns: Column[];
  rows: Row[];
};

export type SheetData = {
  name: string;
  grid: Grid;
};

export type Workbook = {
  filename: string;
  sheets: SheetData[];
};

export type OpType =
  | "trim"
  | "emptyUnify"
  | "textToNumber"
  | "dates"
  | "splitNames"
  | "splitAddress"
  | "splitDelim"
  | "mergeColumns"
  | "phone"
  | "email"
  | "extractDomain"
  | "case"
  | "dedupExact"
  | "dedupFuzzy"
  | "dedupKeys"
  | "fillDown"
  | "dropEmpty"
  | "stripSpecial"
  | "stripHtml"
  | "mapGender"
  | "mapYesNo"
  | "unicodeFold"
  | "fillUp"
  | "interpolate"
  | "extractAreaCode"
  | "padZeros"
  | "mergeDupes"
  | "transpose"
  | "unpivot"
  | "maskSsn"
  | "mapLikert";

export type RecipeStep = {
  id: string;
  type: OpType;
  params: Record<string, unknown>;
  enabled: boolean;
};

export type CellChange = {
  rowId: string;
  columnId: string;
  before: CellValue;
  after: CellValue;
  reason: string;
  op: OpType;
};

export type ColumnKind =
  | "date"
  | "name"
  | "number"
  | "currency"
  | "text"
  | "email"
  | "phone";

export type ColumnDetection = {
  columnId: string;
  type: ColumnKind;
  confidence: number;
  samples: string[];
};

export type ScanIssue = {
  id: string;
  type: OpType | "mixed";
  presetId?: string;
  columnId?: string;
  count: number;
  label: string;
};

export type ScanResult = {
  issues: ScanIssue[];
  columns: ColumnDetection[];
  suggestedPreset: string;
  exactDupeCount: number;
  fuzzyDupeCount: number;
};

export type PresetId = string;

export type FuzzyPair = {
  id: string;
  rowA: string;
  rowB: string;
  score: number;
  accepted: boolean;
  previewA: string;
  previewB: string;
};

export type PipelineStats = {
  rowsIn: number;
  rowsOut: number;
  byOp: Record<string, number>;
};

export type PipelineResult = {
  grid: Grid;
  changes: CellChange[];
  removedRowIds: string[];
  stats: PipelineStats;
  fuzzyPairs: FuzzyPair[];
};

export type SavedRecipe = {
  version: 1 | 2;
  name: string;
  steps: RecipeStep[];
  locks: string[];
  dateFormat: string;
  dedupKeyColumnIds: string[] | null;
  headerFingerprint: string;
};

export type PlanId = "free" | "pro";

export type CatalogCategory =
  | "normalization"
  | "dedup"
  | "missing"
  | "text"
  | "structural"
  | "domain"
  | "localization";

export type CatalogPreset = {
  id: string;
  name: string;
  category: CatalogCategory;
  blurb: string;
  keywords: string[];
  ops: { type: OpType; params?: Record<string, unknown> }[];
};
