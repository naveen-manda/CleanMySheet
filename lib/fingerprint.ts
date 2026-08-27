import { LOCAL_RECIPE_KEY } from "@/lib/constants";
import type { SavedRecipe } from "@/lib/types";

export function headerFingerprint(columnNames: string[]): string {
  return columnNames
    .map((n) => n.trim().toLowerCase())
    .join("|");
}

type RecallMap = Record<string, { name: string; recipe: SavedRecipe; savedAt: string }>;

function readMap(): RecallMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(LOCAL_RECIPE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as RecallMap;
  } catch {
    return {};
  }
}

export function rememberRecipe(fingerprint: string, name: string, recipe: SavedRecipe) {
  if (typeof window === "undefined" || !fingerprint) return;
  const map = readMap();
  map[fingerprint] = { name, recipe, savedAt: new Date().toISOString() };
  localStorage.setItem(LOCAL_RECIPE_KEY, JSON.stringify(map));
}

export function recallRecipe(fingerprint: string) {
  const map = readMap();
  return map[fingerprint] ?? null;
}
