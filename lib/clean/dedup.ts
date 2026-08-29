import { distance } from "fastest-levenshtein";
import { FUZZY_PAIR_CAP, FUZZY_SIMILARITY_THRESHOLD } from "@/lib/constants";
import { cellToString } from "@/lib/grid";
import type { DedupKeep, FuzzyPair, Grid } from "@/lib/types";
import { parseDate } from "@/lib/clean/values";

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

export function findExactDupes(
  grid: Grid,
  keyColumnIds: string[],
  opts?: { keep?: DedupKeep; latestColumnId?: string | null },
): string[] {
  const keep = opts?.keep ?? "first";
  const groups = new Map<string, string[]>();
  const order: string[] = [];
  for (const row of grid.rows) {
    const key = rowKey(grid, row.id, keyColumnIds);
    if (!key.replace(/\|/g, "").trim()) continue;
    const list = groups.get(key);
    if (list) list.push(row.id);
    else {
      groups.set(key, [row.id]);
      order.push(key);
    }
  }
  const dupes: string[] = [];
  for (const key of order) {
    const list = groups.get(key);
    if (!list || list.length < 2) continue;
    let survivor = list[0];
    if (keep === "last") survivor = list[list.length - 1];
    if (keep === "latest" && opts?.latestColumnId) {
      const col = opts.latestColumnId;
      let bestDate: Date | null = null;
      for (const id of list) {
        const row = grid.rows.find((r) => r.id === id);
        const d = row ? parseDate(row.values[col]) : null;
        if (d && (!bestDate || d > bestDate)) {
          bestDate = d;
          survivor = id;
        }
      }
    }
    for (const id of list) {
      if (id !== survivor) dupes.push(id);
    }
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
  skipExact: Set<string>,
  opts?: { threshold?: number },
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

  const threshold = opts?.threshold ?? FUZZY_SIMILARITY_THRESHOLD;
  const pairs: FuzzyPair[] = [];
  const used = new Set<string>();

  for (const list of buckets.values()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        if (a.key === b.key) continue;
        const score = similarity(a.key, b.key);
        if (score >= threshold && score < 1) {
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
