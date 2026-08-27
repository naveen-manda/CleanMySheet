import {
  CLASSIFY_CONFIDENCE_THRESHOLD,
  FUZZY_PAIR_CAP,
} from "@/lib/constants";
import { cellToString, cloneGrid, isBlank } from "@/lib/grid";
import {
  isAddressHeader,
  isDateHeader,
  isEmailHeader,
  isIdHeader,
  isNameHeader,
  isNationalIdHeader,
  isPhoneHeader,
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

export function scanGrid(grid: Grid): ScanResult {
  const columns = detectColumns(grid);
  const issues: ScanIssue[] = [];
  let trimCount = 0;
  let numberCount = 0;
  let dateCount = 0;
  let nameCount = 0;
  let phoneCount = 0;
  let emailCount = 0;

  let addressCount = 0;

  const colType = new Map(columns.map((c) => [c.columnId, c]));

  for (const col of grid.columns) {
    const kind = colType.get(col.id);
    for (const row of grid.rows) {
      const v = row.values[col.id];
      if (typeof v === "string" && (v !== v.trim() || v.includes("  "))) trimCount += 1;
      if (kind?.type === "number" || kind?.type === "currency") {
        if (typeof v === "string" && parseNumber(v) !== null) numberCount += 1;
      }
      if (kind?.type === "date" && typeof v === "string" && looksLikeDate(v)) dateCount += 1;
      if (isNameHeader(col.name) && splitName(v)) nameCount += 1;
      if (kind?.type === "phone" && looksLikePhone(v)) phoneCount += 1;
      if (kind?.type === "email" && looksLikeEmail(v)) emailCount += 1;
      if (isAddressHeader(col.name) && splitAddress(v)) addressCount += 1;
    }
  }

  const trimmed = cloneGrid(grid);
  for (const col of trimmed.columns) {
    for (const row of trimmed.rows) {
      row.values[col.id] = trimCell(row.values[col.id]);
    }
  }
  const keyIds = trimmed.columns.filter((c) => !isIdHeader(c.name)).map((c) => c.id);
  const exact = findExactDupes(trimmed, keyIds.length ? keyIds : trimmed.columns.map((c) => c.id));
  const fuzzy = findFuzzyPairs(
    trimmed,
    keyIds.length ? keyIds : trimmed.columns.map((c) => c.id),
    new Set(exact)
  ).slice(0, FUZZY_PAIR_CAP);

  if (trimCount) issues.push({ id: "trim", type: "trim", presetId: "trim", count: trimCount, label: "cells with extra whitespace" });
  if (dateCount) issues.push({ id: "dates", type: "dates", presetId: "standardize-dates", count: dateCount, label: "dates in mixed formats" });
  if (numberCount) issues.push({ id: "numbers", type: "textToNumber", presetId: "clean-numbers", count: numberCount, label: "numeric values stored as text" });
  if (nameCount) issues.push({ id: "names", type: "splitNames", presetId: "split-names", count: nameCount, label: "names that can be split" });
  if (phoneCount) issues.push({ id: "phone", type: "phone", presetId: "phone-international", count: phoneCount, label: "phone numbers to standardize" });
  if (emailCount) issues.push({ id: "email", type: "email", presetId: "format-emails", count: emailCount, label: "emails to normalize" });
  if (addressCount >= Math.max(3, grid.rows.length * 0.3)) {
    issues.push({
      id: "address",
      type: "splitAddress",
      presetId: "split-address",
      count: addressCount,
      label: "US-style addresses that can be split",
    });
  }
  if (exact.length) issues.push({ id: "dupes", type: "dedupExact", presetId: "dedup-exact", count: exact.length, label: "exact duplicate rows" });
  if (fuzzy.length) issues.push({ id: "fuzzy", type: "dedupFuzzy", presetId: "dedup-fuzzy", count: fuzzy.length, label: "possible fuzzy duplicates" });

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
    (c) => c.type === "text" || c.confidence < CLASSIFY_CONFIDENCE_THRESHOLD
  );
}
