import type { CellValue, Column, Grid, Row } from "@/lib/types";

export function slugify(name: string, index: number): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 40);
  return `c${index}_${slug || "col"}`;
}

export function cellToString(value: CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "true" : "false";
  return String(value);
}

export function isBlank(value: CellValue): boolean {
  if (value === null) return true;
  if (typeof value === "string") return value.trim() === "";
  return false;
}

export function cloneGrid(grid: Grid): Grid {
  return {
    columns: grid.columns.map((c) => ({ ...c })),
    rows: grid.rows.map((r) => ({ id: r.id, values: { ...r.values } })),
  };
}

export function emptyStats() {
  return {
    rowsIn: 0,
    rowsOut: 0,
    byOp: {} as Record<string, number>,
  };
}

export function bumpOp(stats: { byOp: Record<string, number> }, op: string, n = 1) {
  stats.byOp[op] = (stats.byOp[op] ?? 0) + n;
}

export function makeColumns(headers: string[]): Column[] {
  const used = new Set<string>();
  return headers.map((name, index) => {
    let id = slugify(name || `column_${index + 1}`, index);
    if (used.has(id)) id = `${id}_${index}`;
    used.add(id);
    const label = name.trim() || `Column ${index + 1}`;
    return { id, name: label, originalName: label };
  });
}

export function makeGrid(headers: string[], records: CellValue[][]): Grid {
  const columns = makeColumns(headers);
  const rows: Row[] = records.map((record, i) => {
    const values: Record<string, CellValue> = {};
    columns.forEach((col, ci) => {
      values[col.id] = record[ci] ?? null;
    });
    return { id: `r${i}`, values };
  });
  return { columns, rows };
}

export function rowPreview(row: Row, columns: Column[], maxCols = 4): string {
  return columns
    .slice(0, maxCols)
    .map((c) => cellToString(row.values[c.id]))
    .filter(Boolean)
    .join(" · ");
}

export function changeKey(rowId: string, columnId: string): string {
  return `${rowId}::${columnId}`;
}
