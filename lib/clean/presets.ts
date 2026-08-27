import { CATALOG, recipeFromPresetIds } from "@/lib/clean/catalog";
import { recommendPresetIds } from "@/lib/clean/recommend";
import type { RecipeStep, ScanResult } from "@/lib/types";

/** @deprecated use CATALOG — kept so older imports still resolve */
export const PRESET_META = CATALOG.filter((p) => p.category === "domain").map((p) => ({
  id: p.id,
  name: p.name,
  blurb: p.blurb,
}));

export function recipeFromPreset(preset: string, scan?: ScanResult | null): RecipeStep[] {
  if (preset === "suggested") return recipeFromPresetIds(recommendPresetIds(scan ?? null));
  return recipeFromPresetIds([preset]);
}
