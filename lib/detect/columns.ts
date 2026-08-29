import {
  CLASSIFY_CONFIDENCE_THRESHOLD,
  EMPTY_UNIFIERS,
  FUZZY_PAIR_CAP,
  FUZZY_SIMILARITY_THRESHOLD,
} from "@/lib/constants";
import { cellToString, cloneGrid, isBlank, rowPreview } from "@/lib/grid";
import {
  inferDateOrder,
  isAddressHeader,
  isAmbiguousSlashDate,
  isDateHeader,
  isEmailHeader,
  isIdHeader,
  isNameHeader,
  isNationalIdHeader,
  isPhoneHeader,
  isYesNoHeader,
  looksLikeCurrency,
  looksLikeDate,
  looksLikeEmail,
  looksLikeName,
  looksLikePhone,
  parseNumber,
  splitAddress,
  splitName,
  trimCell,
} from "@/lib/clean/values";
import { findExactDupes, findFuzzyPairs } from "@/lib/clean/dedup";
import { domainPresetForScan } from "@/lib/clean/recommend";
import type {
  ColumnDetection,
  ColumnKind,
  Grid,
  ScanBucket,
  ScanConfidence,
  ScanIssue,
  ScanResult,
} from "@/lib/types";

const SAMPLE_SIZE = 40;

function samplesFor(grid: Grid, columnId: string): string[] {
  const out: string[] = [];
  for (const row of grid.rows) {
    const v = row.values[columnId];
    if (isBlank(v)) continue;
    out.push(cellToString(v));
    if (out.length >= SAMPLE_SIZE) break;
  }
  return out;
}

function classifyColumn(grid: Grid, columnId: string, header: string): ColumnDetection {
  const samples = samplesFor(grid, columnId);
  const nonEmpty = samples.length || 1;
  const counts: Record<ColumnKind, number> = {
    date: 0,
    name: 0,
    number: 0,
    currency: 0,
    text: 0,
    email: 0,
    phone: 0,
  };

  for (const s of samples) {
    if (looksLikeEmail(s)) counts.email += 1;
    else if (!isNationalIdHeader(header) && looksLikePhone(s)) counts.phone += 1;
    else if (looksLikeDate(s)) counts.date += 1;
    else if (looksLikeCurrency(s) && parseNumber(s) !== null) counts.currency += 1;
    else if (parseNumber(s) !== null) counts.number += 1;
    else if (looksLikeName(s)) counts.name += 1;
    else counts.text += 1;
  }

  if (isEmailHeader(header)) counts.email += Math.ceil(nonEmpty * 0.3);
  if (isPhoneHeader(header)) counts.phone += Math.ceil(nonEmpty * 0.3);
  if (isDateHeader(header)) counts.date += Math.ceil(nonEmpty * 0.3);
  if (isNameHeader(header)) counts.name += Math.ceil(nonEmpty * 0.3);
  if (isNationalIdHeader(header)) counts.phone = 0;

  let type: ColumnKind = "text";
  let best = counts.text;
  (Object.keys(counts) as ColumnKind[]).forEach((k) => {
    if (k === "text") return;
    if (counts[k] > best) {
      best = counts[k];
      type = k;
    }
  });

  const confidence = samples.length === 0 ? 0.4 : Math.min(1, best / nonEmpty);
  return { columnId, type, confidence, samples: samples.slice(0, 15) };
}

export function detectColumns(grid: Grid): ColumnDetection[] {
  return grid.columns.map((c) => classifyColumn(grid, c.id, c.name));
}

function takeExamples(list: string[], n = 3): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    const key = item.trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(key.length > 80 ? `${key.slice(0, 77)}…` : key);
    if (out.length >= n) break;
  }
  return out;
}

function issue(
  partial: Omit<ScanIssue, "bucket" | "confidence" | "examples"> & {
    bucket: ScanBucket;
    confidence?: ScanConfidence;
    examples?: string[];
  },
): ScanIssue {
  return {
    confidence: "high",
    examples: [],
    ...partial,
  };
}

export function scanGrid(
  grid: Grid,
  opts?: { fuzzyThreshold?: number; fuzzyKeyIds?: string[] | null },
): ScanResult {
  const columns = detectColumns(grid);
  const issues: ScanIssue[] = [];
  const trimEx: string[] = [];
  const emptyEx: string[] = [];
  const numberEx: string[] = [];
  const dateEx: string[] = [];
  const dateAmbEx: string[] = [];
  const nameEx: string[] = [];
  const phoneEx: string[] = [];
  const emailEx: string[] = [];
  const addressEx: string[] = [];
  const yesNoEx: string[] = [];
  const fillEx: string[] = [];
  let trimCount = 0;
  let emptyCount = 0;
  let numberCount = 0;
  let dateCount = 0;
  let nameCount = 0;
  let phoneCount = 0;
  let emailCount = 0;
  let addressCount = 0;
  let yesNoCount = 0;
  let fillDownCount = 0;
  let emptyRows = 0;
  let emptyCols = 0;
  let notesCount = 0;
  let sparseMissing = 0;

  const colType = new Map(columns.map((c) => [c.columnId, c]));
  const phoneCountries = new Set<string>();

  for (const col of grid.columns) {
    const kind = colType.get(col.id);
    let prevFilled: string | null = null;
    for (const row of grid.rows) {
      const v = row.values[col.id];
      if (typeof v === "string" && (v !== v.trim() || v.includes("  "))) {
        trimCount += 1;
        if (trimEx.length < 8) trimEx.push(v);
      }
      if (typeof v === "string" && EMPTY_UNIFIERS.has(v.trim().toLowerCase()) && v.trim() !== "") {
        emptyCount += 1;
        if (emptyEx.length < 8) emptyEx.push(v);
      }
      if (kind?.type === "number" || kind?.type === "currency") {
        if (typeof v === "string" && parseNumber(v) !== null) {
          numberCount += 1;
          if (numberEx.length < 8) numberEx.push(v);
        }
      }
      if (kind?.type === "date" && typeof v === "string" && looksLikeDate(v)) {
        dateCount += 1;
        if (isAmbiguousSlashDate(v)) {
          if (dateAmbEx.length < 8) dateAmbEx.push(v);
        } else if (dateEx.length < 8) {
          dateEx.push(v);
        }
      }
      if (isNameHeader(col.name) && splitName(v)) {
        nameCount += 1;
        if (nameEx.length < 8) nameEx.push(cellToString(v));
      }
      if (kind?.type === "phone" && looksLikePhone(v)) {
        phoneCount += 1;
        const s = cellToString(v);
        if (phoneEx.length < 8) phoneEx.push(s);
        const m = s.match(/^\s*(?:\+|00)\s*(\d{1,3})/);
        if (m) phoneCountries.add(m[1]);
      }
      if (kind?.type === "email" && looksLikeEmail(v)) {
        emailCount += 1;
        if (emailEx.length < 8) emailEx.push(cellToString(v));
      }
      if (isAddressHeader(col.name) && splitAddress(v)) {
        addressCount += 1;
        if (addressEx.length < 8) addressEx.push(cellToString(v));
      }
      if (isYesNoHeader(col.name) && !isBlank(v)) {
        yesNoCount += 1;
        if (yesNoEx.length < 8) yesNoEx.push(cellToString(v));
      }
      if (kind?.type === "text" && cellToString(v).length > 48) notesCount += 1;
      if (isBlank(v) && prevFilled) {
        fillDownCount += 1;
        if (fillEx.length < 8) fillEx.push(`${prevFilled} → (blank)`);
      }
      if (isBlank(v)) sparseMissing += 1;
      if (!isBlank(v)) prevFilled = cellToString(v);
    }
  }

  for (const row of grid.rows) {
    if (grid.columns.every((c) => isBlank(row.values[c.id]))) emptyRows += 1;
  }
  for (const col of grid.columns) {
    if (grid.rows.length > 0 && grid.rows.every((r) => isBlank(r.values[col.id]))) emptyCols += 1;
  }

  const trimmed = cloneGrid(grid);
  for (const col of trimmed.columns) {
    for (const row of trimmed.rows) {
      row.values[col.id] = trimCell(row.values[col.id]);
    }
  }
  const keyIds = opts?.fuzzyKeyIds?.length
    ? opts.fuzzyKeyIds
    : trimmed.columns.filter((c) => !isIdHeader(c.name)).map((c) => c.id);
  const exact = findExactDupes(trimmed, keyIds.length ? keyIds : trimmed.columns.map((c) => c.id));
  const fuzzy = findFuzzyPairs(
    trimmed,
    keyIds.length ? keyIds : trimmed.columns.map((c) => c.id),
    new Set(exact),
    { threshold: opts?.fuzzyThreshold ?? FUZZY_SIMILARITY_THRESHOLD },
  ).slice(0, FUZZY_PAIR_CAP);

  if (trimCount) {
    issues.push(
      issue({
        id: "trim",
        type: "trim",
        presetId: "trim",
        count: trimCount,
        label: "Whitespace to trim",
        bucket: "safe",
        examples: takeExamples(trimEx),
      }),
    );
  }
  if (emptyCount) {
    issues.push(
      issue({
        id: "empty",
        type: "emptyUnify",
        presetId: "unify-empty",
        count: emptyCount,
        label: "N/A · NULL · - placeholders",
        bucket: "safe",
        examples: takeExamples(emptyEx),
      }),
    );
  }
  if (emailCount) {
    issues.push(
      issue({
        id: "email",
        type: "email",
        presetId: "format-emails",
        count: emailCount,
        label: "Emails to lowercase",
        bucket: "safe",
        examples: takeExamples(emailEx),
      }),
    );
  }
  if (emptyRows || emptyCols) {
    issues.push(
      issue({
        id: "dropEmpty",
        type: "dropEmpty",
        presetId: "drop-empty",
        count: emptyRows + emptyCols,
        label: "Fully empty rows / columns",
        bucket: "safe",
        examples: [
          emptyRows ? `${emptyRows} empty row${emptyRows === 1 ? "" : "s"}` : "",
          emptyCols ? `${emptyCols} empty column${emptyCols === 1 ? "" : "s"}` : "",
        ].filter(Boolean),
      }),
    );
  }
  if (exact.length) {
    issues.push(
      issue({
        id: "dupes",
        type: "dedupExact",
        presetId: "dedup-exact",
        count: exact.length,
        label: "Exact duplicate rows",
        bucket: "safe",
        examples: takeExamples(
          exact.slice(0, 3).map((id) => {
            const row = trimmed.rows.find((r) => r.id === id);
            return row ? rowPreview(row, trimmed.columns) : id;
          }),
        ),
      }),
    );
  }
  if (numberCount) {
    issues.push(
      issue({
        id: "numbers",
        type: "textToNumber",
        presetId: "clean-numbers",
        count: numberCount,
        label: "Numbers stored as text",
        bucket: "safe",
        examples: takeExamples(numberEx),
      }),
    );
  }
  if (dateCount) {
    const dateValues = grid.columns.flatMap((col) =>
      colType.get(col.id)?.type === "date" ? grid.rows.map((r) => r.values[col.id]) : [],
    );
    const order = inferDateOrder(dateValues);
    const ambiguous = order === "ambiguous" && dateAmbEx.length > 0;
    issues.push(
      issue({
        id: "dates",
        type: "dates",
        presetId: "standardize-dates",
        count: dateCount,
        label: ambiguous ? "Dates that need a format choice" : "Dates in mixed formats",
        bucket: ambiguous ? "review" : "safe",
        confidence: ambiguous ? "needs_you" : "high",
        examples: takeExamples(ambiguous ? dateAmbEx : dateEx.length ? dateEx : dateAmbEx),
      }),
    );
  }
  if (nameCount) {
    issues.push(
      issue({
        id: "names",
        type: "splitNames",
        presetId: "split-names",
        count: nameCount,
        label: "Names that can be split",
        bucket: "review",
        confidence: "needs_you",
        examples: takeExamples(nameEx),
      }),
    );
  }
  if (phoneCount) {
    issues.push(
      issue({
        id: "phone",
        type: "phone",
        presetId: "phone-international",
        count: phoneCount,
        label: "Phone numbers to format",
        bucket: "review",
        confidence: phoneCountries.size > 1 ? "needs_you" : "high",
        examples: takeExamples(phoneEx),
      }),
    );
  }
  if (fuzzy.length) {
    issues.push(
      issue({
        id: "fuzzy",
        type: "dedupFuzzy",
        presetId: "dedup-fuzzy",
        count: fuzzy.length,
        label: "Near-duplicate pairs",
        bucket: "review",
        confidence: "needs_you",
        examples: takeExamples(fuzzy.slice(0, 3).map((p) => `${p.previewA} ~ ${p.previewB}`)),
      }),
    );
  }
  if (fillDownCount >= Math.max(3, Math.floor(grid.rows.length * 0.05))) {
    issues.push(
      issue({
        id: "fillDown",
        type: "fillDown",
        presetId: "fill-down",
        count: fillDownCount,
        label: "Blanks that could fill down",
        bucket: "review",
        confidence: "needs_you",
        examples: takeExamples(fillEx),
      }),
    );
  }
  if (addressCount >= Math.max(3, grid.rows.length * 0.3)) {
    issues.push(
      issue({
        id: "address",
        type: "splitAddress",
        presetId: "split-address",
        count: addressCount,
        label: "Addresses that can be split",
        bucket: "review",
        confidence: "needs_you",
        examples: takeExamples(addressEx),
      }),
    );
  }
  if (yesNoCount >= Math.max(3, grid.rows.length * 0.2)) {
    issues.push(
      issue({
        id: "yesno",
        type: "mapYesNo",
        presetId: "map-yesno",
        count: yesNoCount,
        label: "Yes/no values to standardize",
        bucket: "safe",
        examples: takeExamples(yesNoEx),
      }),
    );
  }

  const idCols = grid.columns.filter((c) => isIdHeader(c.name));
  if (idCols.length) {
    issues.push(
      issue({
        id: "ids",
        type: "mixed",
        count: idCols.length,
        label: "ID columns (left locked)",
        bucket: "leave",
        examples: takeExamples(idCols.map((c) => c.name)),
      }),
    );
  }
  if (notesCount >= Math.max(8, grid.rows.length * 0.15)) {
    issues.push(
      issue({
        id: "notes",
        type: "mixed",
        count: notesCount,
        label: "Free-text notes",
        bucket: "leave",
        examples: ["Long text columns are not rewritten"],
      }),
    );
  }
  const fillQualified = fillDownCount >= Math.max(3, Math.floor(grid.rows.length * 0.05));
  if (sparseMissing && !fillQualified) {
    issues.push(
      issue({
        id: "sparse",
        type: "mixed",
        count: sparseMissing,
        label: "Sparse missing values",
        bucket: "leave",
        examples: ["Scattered blanks are left as-is"],
      }),
    );
  }

  return {
    issues,
    columns,
    suggestedPreset: domainPresetForScan({
      issues,
      columns,
      suggestedPreset: "survey",
      exactDupeCount: exact.length,
      fuzzyDupeCount: fuzzy.length,
    }),
    exactDupeCount: exact.length,
    fuzzyDupeCount: fuzzy.length,
  };
}

export function lowConfidenceColumns(columns: ColumnDetection[]) {
  return columns.filter(
    (c) => c.type === "text" || c.confidence < CLASSIFY_CONFIDENCE_THRESHOLD,
  );
}
