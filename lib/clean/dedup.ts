import { distance } from "fastest-levenshtein";
import { FUZZY_PAIR_CAP, FUZZY_SIMILARITY_THRESHOLD } from "@/lib/constants";
import { cellToString } from "@/lib/grid";
import type { FuzzyPair, Grid } from "@/lib/types";

function rowKey(grid: Grid, rowId: string, keyIds: string[]): string {
  const row = grid.rows.find((r) => r.id === rowId);
  if (!row) return "";
  return keyIds
    .map((id) => cellToString(row.values[id]).trim().toLowerCase())
    .join("|");
}

function normalizeKey(value: string): string {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

export function findExactDupes(grid: Grid, keyColumnIds: string[]): string[] {
  const seen = new Map<string, string>();
  const dupes: string[] = [];
  for (const row of grid.rows) {
    const key = rowKey(grid, row.id, keyColumnIds);
    if (!key.replace(/\|/g, "").trim()) continue;
    const first = seen.get(key);
    if (first) dupes.push(row.id);
    else seen.set(key, row.id);
  }
  return dupes;
}

export function similarity(a: string, b: string): number {
  const na = normalizeKey(a);
  const nb = normalizeKey(b);
  if (!na && !nb) return 1;
  if (!na || !nb) return 0;
  const d = distance(na, nb);
  return 1 - d / Math.max(na.length, nb.length);
}

export function findFuzzyPairs(
  grid: Grid,
  keyColumnIds: string[],
  skipExact: Set<string>
): FuzzyPair[] {
  const keys = grid.rows.map((row) => ({
    id: row.id,
    key: normalizeKey(rowKey(grid, row.id, keyColumnIds)),
    preview: keyColumnIds
      .slice(0, 3)
      .map((id) => cellToString(row.values[id]))
      .filter(Boolean)
      .join(" · "),
  }));

  const buckets = new Map<string, typeof keys>();
  for (const item of keys) {
    if (!item.key || skipExact.has(item.id)) continue;
    const bucket = item.key.slice(0, 3) || "_";
    const list = buckets.get(bucket) ?? [];
    list.push(item);
    buckets.set(bucket, list);
  }

  const pairs: FuzzyPair[] = [];
  const used = new Set<string>();

  for (const list of buckets.values()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        if (a.key === b.key) continue;
        const score = similarity(a.key, b.key);
        if (score >= FUZZY_SIMILARITY_THRESHOLD && score < 1) {
          const id = `${a.id}~${b.id}`;
          if (used.has(a.id) || used.has(b.id)) continue;
          used.add(a.id);
          used.add(b.id);
          pairs.push({
            id,
            rowA: a.id,
            rowB: b.id,
            score,
            accepted: false,
            previewA: a.preview,
            previewB: b.preview,
          });
          if (pairs.length >= FUZZY_PAIR_CAP) return pairs;
        }
      }
    }
  }

  return pairs;
}
