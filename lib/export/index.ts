import { cellToString } from "@/lib/grid";
import type { Grid, PipelineStats, PlanId, SavedRecipe } from "@/lib/types";
import { BRAND, OP_LABELS, RECIPE_VERSION } from "@/lib/constants";
import { normalizeImportedSteps } from "@/lib/clean/catalog";
import type { OpType } from "@/lib/types";

export function gridToCsv(grid: Grid, maxRows?: number): string {
  const rows = maxRows === undefined ? grid.rows : grid.rows.slice(0, maxRows);
  const header = grid.columns.map((c) => csvEscape(c.name)).join(",");
  const body = rows.map((row) =>
    grid.columns.map((c) => csvEscape(cellToString(row.values[c.id]))).join(",")
  );
  return [header, ...body].join("\n");
}

function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export function downloadText(filename: string, content: string, mime = "text/plain") {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function recipeToJson(recipe: SavedRecipe): string {
  return `${JSON.stringify({ ...recipe, version: RECIPE_VERSION }, null, 2)}\n`;
}

export function parseRecipeJson(text: string): SavedRecipe {
  const data = JSON.parse(text) as SavedRecipe;
  if (!data || !Array.isArray(data.steps)) {
    throw new Error(`Not a ${BRAND} recipe`);
  }
  return {
    ...data,
    version: 2,
    steps: normalizeImportedSteps(data.steps),
  };
}

export function qualityReportMarkdown(input: {
  filename: string;
  presetName: string;
  stats: PipelineStats;
  lockedColumns: string[];
  enabledOps: string[];
  plan: PlanId;
  rowCapApplied: number | null;
}): string {
  const s = input.stats;
  const opRows = Object.entries(s.byOp).map(
    ([op, n]) => `| ${OP_LABELS[op as OpType] ?? op} | ${n} |`
  );
  const lines = [
    `# ${BRAND} Quality Report`,
    ``,
    `**File:** ${input.filename}`,
    `**Recipe:** ${input.presetName}`,
    `**Generated:** ${new Date().toISOString()}`,
    ``,
    `## Summary`,
    ``,
    `| Metric | Count |`,
    `|---|---|`,
    `| Rows in | ${s.rowsIn} |`,
    `| Rows out | ${s.rowsOut} |`,
    ...opRows,
    ``,
    `## Operations applied`,
    ``,
    ...(input.enabledOps.length ? input.enabledOps.map((op) => `- ${op}`) : ["- (none)"]),
    ``,
    `## Locked columns`,
    ``,
    ...(input.lockedColumns.length ? input.lockedColumns.map((c) => `- ${c}`) : ["- (none)"]),
    ``,
  ];
  if (input.rowCapApplied) {
    lines.push(`_Free export capped at ${input.rowCapApplied} rows. Upgrade to export the full file._`, ``);
  }
  if (input.plan !== "pro") {
    lines.push(`_Cleaned with ${BRAND}. Pro removes this note and unlocks full exports._`, ``);
  }
  return lines.join("\n");
}

export function stemFilename(filename: string): string {
  return filename.replace(/\.[^.]+$/, "") || "cleaned";
}
