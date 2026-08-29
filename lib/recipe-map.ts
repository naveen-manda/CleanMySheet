import { recipeHeaderNames } from "@/lib/fingerprint";
import { makeColumns } from "@/lib/grid";
import type { Column, SavedRecipe } from "@/lib/types";

export function matchRecipeHeaders(recipeNames: string[], currentNames: string[]) {
  const current = new Set(currentNames.map((n) => n.trim().toLowerCase()).filter(Boolean));
  const matchedNames = recipeNames.filter((n) => current.has(n.trim().toLowerCase()));
  const missing = recipeNames.filter((n) => !current.has(n.trim().toLowerCase()));
  const extra = currentNames.filter(
    (n) => !recipeNames.some((r) => r.trim().toLowerCase() === n.trim().toLowerCase()),
  );
  return { matched: matchedNames.length, total: recipeNames.length, missing, extra, matchedNames };
}

export function defaultColumnMap(recipeNames: string[], currentNames: string[]): Record<string, string> {
  const byLower = new Map(currentNames.map((n) => [n.trim().toLowerCase(), n]));
  const map: Record<string, string> = {};
  for (const name of recipeNames) {
    const hit = byLower.get(name.trim().toLowerCase());
    if (hit) map[name] = hit;
  }
  return map;
}

function mapOldId(
  oldId: string,
  oldNameById: Map<string, string>,
  newIdByName: Map<string, string>,
  columnMap: Record<string, string>,
): string | null {
  const oldName = oldNameById.get(oldId);
  if (!oldName) return null;
  const targetName = columnMap[oldName] ?? oldName;
  return newIdByName.get(targetName.trim().toLowerCase()) ?? null;
}

export function remapRecipe(
  recipe: SavedRecipe,
  currentColumns: Column[],
  columnMap: Record<string, string>,
): Pick<SavedRecipe, "locks" | "dedupKeyColumnIds" | "steps" | "dedupLatestColumnId"> {
  const oldNames = recipeHeaderNames(recipe);
  const oldCols = makeColumns(oldNames);
  const oldNameById = new Map(oldCols.map((c) => [c.id, c.name]));
  const newIdByName = new Map(currentColumns.map((c) => [c.name.trim().toLowerCase(), c.id]));
  const mapId = (id: string) => mapOldId(id, oldNameById, newIdByName, columnMap);

  const locks = recipe.locks.map(mapId).filter((id): id is string => Boolean(id));
  const dedupKeyColumnIds = recipe.dedupKeyColumnIds
    ? recipe.dedupKeyColumnIds.map(mapId).filter((id): id is string => Boolean(id))
    : null;
  const dedupLatestColumnId = recipe.dedupLatestColumnId
    ? mapId(recipe.dedupLatestColumnId)
    : null;
  const steps = recipe.steps.map((step) => {
    const ids = step.params?.columnIds;
    if (!Array.isArray(ids)) return step;
    const next = ids
      .map((id) => (typeof id === "string" ? mapId(id) : null))
      .filter((id): id is string => Boolean(id));
    return { ...step, params: { ...step.params, columnIds: next } };
  });

  return { locks, dedupKeyColumnIds, steps, dedupLatestColumnId };
}
