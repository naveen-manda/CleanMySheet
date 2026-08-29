import Papa from "papaparse";
import { format } from "date-fns";
import type { CellValue, Grid, Workbook } from "@/lib/types";
import { makeGrid } from "@/lib/grid";
import { DATE_OUTPUT_FORMAT } from "@/lib/constants";

function coerceCell(value: unknown): CellValue {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "boolean" || typeof value === "number") return value;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return format(value, DATE_OUTPUT_FORMAT);
  }
  return String(value);
}

function matrixFromAoA(aoa: unknown[][]): { headers: string[]; records: CellValue[][] } {
  const rows = aoa
    .map((r) => (Array.isArray(r) ? r : []))
    .filter((r) => r.some((c) => c !== null && c !== undefined && String(c).trim() !== ""));
  if (rows.length === 0) return { headers: [], records: [] };

  const width = Math.max(...rows.map((r) => r.length));
  const padded = rows.map((r) => {
    const next = [...r];
    while (next.length < width) next.push(null);
    return next.map(coerceCell);
  });

  const headerIdx = detectHeaderRow(padded);
  const headerRow = padded[headerIdx];
  const headers = headerRow.map((c, i) => {
    const s = c === null ? "" : String(c).trim();
    return s || `Column ${i + 1}`;
  });
  const records = padded.slice(headerIdx + 1);
  return { headers, records };
}

function detectHeaderRow(rows: CellValue[][]): number {
  const limit = Math.min(5, rows.length);
  let best = 0;
  let bestScore = -1;
  for (let i = 0; i < limit; i++) {
    const row = rows[i];
    const nonEmpty = row.filter((c) => c !== null && String(c).trim() !== "");
    const unique = new Set(nonEmpty.map((c) => String(c).trim().toLowerCase()));
    const textish = nonEmpty.filter((c) => typeof c === "string" && /[a-z]/i.test(c)).length;
    const score = unique.size * 2 + textish - (i === 0 ? 0 : 1);
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}

function gridFromAoA(aoa: unknown[][]): Grid {
  const { headers, records } = matrixFromAoA(aoa);
  if (!headers.length) return { columns: [], rows: [] };
  return makeGrid(headers, records);
}

export async function parseFile(file: File): Promise<Workbook> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".csv") || name.endsWith(".txt") || file.type.includes("csv")) {
    return parseCsv(file);
  }
  return parseXlsx(file);
}

function parseFailure(kind: "csv" | "xlsx", extra?: string): Error {
  const hint =
    kind === "csv"
      ? "Couldn’t read this file. Try saving as CSV UTF-8 (not UTF-16), or check the delimiter."
      : "Couldn’t read this file. Password-protected Excel, HTML-saved .xls, and empty workbooks won’t open. Export CSV UTF-8 from Excel instead.";
  return new Error(extra ? `${hint} ${extra}` : hint);
}

function assertGrid(grid: Grid, kind: "csv" | "xlsx") {
  if (!grid.columns.length) throw parseFailure(kind);
}

async function parseCsv(file: File): Promise<Workbook> {
  const buffer = await file.arrayBuffer();
  const utf8 = new TextDecoder("utf-8", { fatal: false }).decode(buffer);
  if (utf8.includes("\uFFFD") && buffer.byteLength > 0) {
    throw parseFailure("csv", "The encoding looks wrong (replacement characters).");
  }
  const text = utf8.replace(/^\uFEFF/, "");
  const parsed = Papa.parse<string[]>(text, {
    skipEmptyLines: "greedy",
    transform: (v) => (v === "" ? null : v),
  });
  const grid = gridFromAoA(parsed.data as unknown[][]);
  assertGrid(grid, "csv");
  return { filename: file.name, sheets: [{ name: file.name.replace(/\.[^.]+$/, ""), grid }] };
}

async function parseXlsx(file: File): Promise<Workbook> {
  const buffer = await file.arrayBuffer();
  const head = new TextDecoder("utf-8", { fatal: false }).decode(buffer.slice(0, 512));
  if (/<html/i.test(head) || /<table/i.test(head)) {
    throw parseFailure("xlsx", "This looks like HTML saved as .xls.");
  }
  try {
    const XLSX = await import("xlsx");
    const wb = XLSX.read(buffer, { type: "array", cellDates: true });
    const sheets = wb.SheetNames.map((sheetName) => {
      const sheet = wb.Sheets[sheetName];
      const aoa = XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        raw: true,
        defval: null,
        blankrows: false,
      }) as unknown[][];
      return { name: sheetName, grid: gridFromAoA(aoa) };
    }).filter((s) => s.grid.columns.length > 0);
    if (!sheets.length) throw parseFailure("xlsx");
    return { filename: file.name, sheets };
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("Couldn’t")) throw e;
    throw parseFailure("xlsx");
  }
}

export async function parseCsvText(filename: string, text: string): Promise<Workbook> {
  const parsed = Papa.parse<string[]>(text, {
    skipEmptyLines: "greedy",
    transform: (v) => (v === "" ? null : v),
  });
  const grid = gridFromAoA(parsed.data as unknown[][]);
  assertGrid(grid, "csv");
  return { filename, sheets: [{ name: filename.replace(/\.[^.]+$/, ""), grid }] };
}

export function isRecipeFile(file: File): boolean {
  return (
    file.name.toLowerCase().endsWith(".cleanmysheet.json") ||
    file.name.toLowerCase().endsWith(".cleanmydata.json") ||
    file.name.toLowerCase().endsWith(".json")
  );
}
