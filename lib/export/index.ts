import { cellToString } from "@/lib/grid";
import type { Grid, PipelineStats, PlanId, SavedRecipe, ScanResult } from "@/lib/types";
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
  downloadBlob(filename, blob);
}

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function downloadXlsx(filename: string, grid: Grid, maxRows?: number) {
  const XLSX = await import("xlsx");
  const rows = maxRows === undefined ? grid.rows : grid.rows.slice(0, maxRows);
  const aoa: (string | number | boolean | null)[][] = [
    grid.columns.map((c) => c.name),
    ...rows.map((row) =>
      grid.columns.map((c) => {
        const v = row.values[c.id];
        if (v === null || v === undefined) return "";
        return v;
      }),
    ),
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Cleaned");
  const raw = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayLike<number>;
  const bytes = raw instanceof Uint8Array ? raw : new Uint8Array(raw);
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  downloadBlob(
    filename,
    new Blob([copy], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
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

export type QualityReportInput = {
  filename: string;
  presetName: string;
  stats: PipelineStats;
  lockedColumns: string[];
  enabledOps: string[];
  plan: PlanId;
  rowCapApplied: number | null;
  scan?: ScanResult | null;
  appliedLabels?: string[];
  reviewLabels?: string[];
  leaveLabels?: string[];
};

function reportSections(input: QualityReportInput) {
  const s = input.stats;
  const applied = input.appliedLabels?.length
    ? input.appliedLabels
    : input.enabledOps.map((op) => OP_LABELS[op as OpType] ?? op);
  const review = input.reviewLabels ?? [];
  const leave = input.leaveLabels ?? [];
  const issueBlocks =
    input.scan?.issues.map((issue) => ({
      label: issue.label,
      count: issue.count,
      bucket: issue.bucket,
      examples: issue.examples.slice(0, 3),
    })) ?? [];
  return { s, applied, review, leave, issueBlocks };
}

export function qualityReportMarkdown(input: QualityReportInput): string {
  const { s, applied, review, leave, issueBlocks } = reportSections(input);
  const opRows = Object.entries(s.byOp).map(
    ([op, n]) => `| ${OP_LABELS[op as OpType] ?? op} | ${n} |`,
  );
  const lines = [
    `# ${BRAND} Quality Report`,
    ``,
    `**File:** ${input.filename}`,
    `**Recipe:** ${input.presetName}`,
    `**Generated:** ${new Date().toISOString()}`,
    ``,
    `## Before`,
    ``,
    `| Metric | Count |`,
    `|---|---|`,
    `| Rows in | ${s.rowsIn} |`,
    `| Rows out | ${s.rowsOut} |`,
    ...opRows,
    ``,
    `## Applied`,
    ``,
    ...(applied.length ? applied.map((op) => `- ${op}`) : ["- (none)"]),
    ``,
    `## Still in review`,
    ``,
    ...(review.length ? review.map((op) => `- ${op}`) : ["- (none)"]),
    ``,
    `## Left untouched`,
    ``,
    ...(leave.length ? leave.map((op) => `- ${op}`) : ["- (none)"]),
    ``,
    `## Examples`,
    ``,
  ];
  if (issueBlocks.length) {
    for (const block of issueBlocks) {
      lines.push(`### ${block.label} (${block.count})`);
      lines.push("");
      if (block.examples.length) {
        for (const ex of block.examples) lines.push(`- ${ex}`);
      } else {
        lines.push("- (no examples)");
      }
      lines.push("");
    }
  } else {
    lines.push("- (none)", "");
  }
  lines.push(`## Locked columns`, ``);
  lines.push(...(input.lockedColumns.length ? input.lockedColumns.map((c) => `- ${c}`) : ["- (none)"]), ``);
  if (input.rowCapApplied) {
    lines.push(`_Free export capped at ${input.rowCapApplied} rows. Upgrade to export the full file._`, ``);
  }
  if (input.plan !== "pro") {
    lines.push(`_Cleaned with ${BRAND}. Pro removes this note and unlocks full exports._`, ``);
  }
  return lines.join("\n");
}

export function qualityReportHtml(input: QualityReportInput): string {
  const md = qualityReportMarkdown(input);
  const escaped = md
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const { s, applied, review, leave, issueBlocks } = reportSections(input);
  const li = (items: string[]) =>
    items.length ? items.map((x) => `<li>${escapeHtml(x)}</li>`).join("") : "<li>(none)</li>";
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(BRAND)} quality report — ${escapeHtml(input.filename)}</title>
  <style>
    body { font-family: Georgia, "Times New Roman", serif; max-width: 42rem; margin: 2rem auto; padding: 0 1.25rem; color: #111; }
    h1 { font-size: 1.4rem; }
    h2 { font-size: 1.05rem; margin-top: 1.5rem; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #ccc; padding: 0.35rem 0.5rem; text-align: left; font-size: 0.9rem; }
    p, li { font-size: 0.95rem; }
    .meta { color: #555; font-size: 0.85rem; }
    @media print { body { margin: 0; } a { color: inherit; text-decoration: none; } }
  </style>
</head>
<body>
  <h1>${escapeHtml(BRAND)} quality report</h1>
  <p class="meta">${escapeHtml(input.filename)} · ${escapeHtml(input.presetName)} · ${escapeHtml(new Date().toISOString())}</p>
  <h2>Before</h2>
  <table>
    <tr><th>Metric</th><th>Count</th></tr>
    <tr><td>Rows in</td><td>${s.rowsIn}</td></tr>
    <tr><td>Rows out</td><td>${s.rowsOut}</td></tr>
    ${Object.entries(s.byOp).map(([op, n]) => `<tr><td>${escapeHtml(OP_LABELS[op as OpType] ?? op)}</td><td>${n}</td></tr>`).join("")}
  </table>
  <h2>Applied</h2>
  <ul>${li(applied)}</ul>
  <h2>Still in review</h2>
  <ul>${li(review)}</ul>
  <h2>Left untouched</h2>
  <ul>${li(leave)}</ul>
  <h2>Examples</h2>
  ${
    issueBlocks.length
      ? issueBlocks
          .map(
            (b) =>
              `<h3>${escapeHtml(b.label)} (${b.count})</h3><ul>${li(b.examples.length ? b.examples : ["(no examples)"])}</ul>`,
          )
          .join("")
      : "<p>(none)</p>"
  }
  <h2>Locked columns</h2>
  <ul>${li(input.lockedColumns)}</ul>
  ${input.rowCapApplied ? `<p>Free export capped at ${input.rowCapApplied} rows.</p>` : ""}
</body>
</html>
${"<!-- markdown copy\n" + escaped + "\n-->"}`;
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function stemFilename(filename: string): string {
  return filename.replace(/\.[^.]+$/, "") || "cleaned";
}
