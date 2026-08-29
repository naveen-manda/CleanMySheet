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

export function recallClosestRecipe(currentNames: string[]) {
  const map = readMap();
  const current = new Set(currentNames.map((n) => n.trim().toLowerCase()).filter(Boolean));
  if (!current.size) return null;
  let best: { name: string; recipe: SavedRecipe; matched: number; total: number } | null = null;
  for (const entry of Object.values(map)) {
    const recipeNames = (entry.recipe.headerFingerprint || "")
      .split("|")
      .map((n) => n.trim().toLowerCase())
      .filter(Boolean);
    if (!recipeNames.length) continue;
    const matched = recipeNames.filter((n) => current.has(n)).length;
    if (matched === 0) continue;
    if (!best || matched > best.matched) {
      best = { name: entry.name, recipe: entry.recipe, matched, total: recipeNames.length };
    }
  }
  return best;
}

export function recipeHeaderNames(recipe: SavedRecipe): string[] {
  return (recipe.headerFingerprint || "")
    .split("|")
    .map((n) => n.trim())
    .filter(Boolean);
}
