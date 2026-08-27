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

async function parseCsv(file: File): Promise<Workbook> {
  const text = await file.text();
  const parsed = Papa.parse<string[]>(text, {
    skipEmptyLines: "greedy",
    transform: (v) => (v === "" ? null : v),
  });
  const grid = gridFromAoA(parsed.data as unknown[][]);
  return { filename: file.name, sheets: [{ name: file.name.replace(/\.[^.]+$/, ""), grid }] };
}

async function parseXlsx(file: File): Promise<Workbook> {
  const XLSX = await import("xlsx");
  const buffer = await file.arrayBuffer();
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
  return { filename: file.name, sheets };
}

export async function parseCsvText(filename: string, text: string): Promise<Workbook> {
  const parsed = Papa.parse<string[]>(text, {
    skipEmptyLines: "greedy",
    transform: (v) => (v === "" ? null : v),
  });
  const grid = gridFromAoA(parsed.data as unknown[][]);
  return { filename, sheets: [{ name: filename.replace(/\.[^.]+$/, ""), grid }] };
}

export function isRecipeFile(file: File): boolean {
  return (
    file.name.toLowerCase().endsWith(".cleanmysheet.json") ||
    file.name.toLowerCase().endsWith(".cleanmydata.json") ||
    file.name.toLowerCase().endsWith(".json")
  );
}
