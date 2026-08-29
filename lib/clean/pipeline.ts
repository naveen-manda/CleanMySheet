import { DATE_OUTPUT_FORMAT, EMPTY_UNIFIERS, FUZZY_SIMILARITY_THRESHOLD } from "@/lib/constants";
import { bumpOp, cellToString, cloneGrid, emptyStats, isBlank, slugify } from "@/lib/grid";
import { findExactDupes, findFuzzyPairs } from "@/lib/clean/dedup";
import { detectColumns } from "@/lib/detect/columns";
import {
  applyCaseStyle,
  extractAreaCode,
  extractEmailDomain,
  formatDate,
  formatPhone,
  inferDateOrder,
  inferNumberLocale,
  inferPhoneHint,
  isAddressHeader,
  isEmailHeader,
  isFirstNameHeader,
  isGenderHeader,
  isIdHeader,
  isLastNameHeader,
  isLikertHeader,
  isNameHeader,
  isNationalIdHeader,
  isPadHeader,
  isPhoneHeader,
  isSkuHeader,
  isSsnHeader,
  isYesNoHeader,
  looksLikeDate,
  looksLikeEmail,
  looksLikeHtml,
  looksLikePhone,
  mapGender,
  mapLikert,
  mapYesNo,
  maskSsn,
  normalizeEmail,
  padZeros,
  parseNumber,
  splitAddress,
  splitName,
  stripHtml,
  stripSpecial,
  trimCell,
  unicodeFold,
  unifyEmptyCell,
} from "@/lib/clean/values";
import type {
  CellChange,
  CellValue,
  Column,
  ColumnDetection,
  DedupKeep,
  FuzzyPair,
  Grid,
  OpType,
  PipelineResult,
  RecipeStep,
} from "@/lib/types";

type Ctx = {
  grid: Grid;
  changes: CellChange[];
  locks: Set<string>;
  detections: ColumnDetection[];
  stats: PipelineResult["stats"];
  fuzzyPairs: FuzzyPair[];
  removedRowIds: string[];
  dateFormat: string;
  emptyTokens: Set<string>;
  fuzzyThreshold: number;
  dedupKeep: DedupKeep;
  dedupLatestColumnId: string | null;
};

function record(
  ctx: Ctx,
  rowId: string,
  columnId: string,
  before: CellValue,
  after: CellValue,
  reason: string,
  op: OpType
) {
  if (before === after) return;
  ctx.changes.push({ rowId, columnId, before, after, reason, op });
  bumpOp(ctx.stats, op);
}

function unlocked(ctx: Ctx): Column[] {
  return ctx.grid.columns.filter((c) => !ctx.locks.has(c.id));
}

function paramColumns(ctx: Ctx, params: Record<string, unknown>): Column[] | null {
  const ids = params.columnIds;
  if (!Array.isArray(ids) || !ids.length) return null;
  const set = new Set(ids.map(String));
  return unlocked(ctx).filter((c) => set.has(c.id));
}

function columnsOfType(ctx: Ctx, types: ColumnDetection["type"][], headerFn?: (n: string) => boolean) {
  const cols = unlocked(ctx);
  const byType = cols.filter((c) => {
    const d = ctx.detections.find((x) => x.columnId === c.id);
    return d && types.includes(d.type) && (d.confidence >= 0.55 || (headerFn?.(c.name) ?? false));
  });
  if (byType.length) return byType;
  if (headerFn) return cols.filter((c) => headerFn(c.name));
  return [];
}

function applyEach(ctx: Ctx, cols: Column[], op: OpType, reason: string, fn: (v: CellValue) => CellValue) {
  for (const col of cols) {
    for (const row of ctx.grid.rows) {
      const before = row.values[col.id];
      const after = fn(before);
      if (after !== before) {
        row.values[col.id] = after;
        record(ctx, row.id, col.id, before, after, reason, op);
      }
    }
  }
}

function applyTrim(ctx: Ctx) {
  applyEach(ctx, unlocked(ctx), "trim", "Trimmed whitespace", trimCell);
}

function applyEmpty(ctx: Ctx) {
  applyEach(ctx, unlocked(ctx), "emptyUnify", "Unified empty value", (value) => {
    if (typeof value === "string" && ctx.emptyTokens.has(value.trim().toLowerCase())) return null;
    return unifyEmptyCell(value);
  });
}

function numberLocaleParam(params: Record<string, unknown>): "us" | "eu" | "in" | "auto" {
  if (params.locale === "eu" || params.locale === "in" || params.locale === "us") return params.locale;
  return "auto";
}

function applyNumbers(ctx: Ctx, params: Record<string, unknown>) {
  const locale = numberLocaleParam(params);
  const cols = paramColumns(ctx, params) ?? columnsOfType(ctx, ["number", "currency"]);
  const target =
    cols.length > 0
      ? cols
      : unlocked(ctx).filter((c) =>
          ctx.grid.rows.some((r) => {
            const v = r.values[c.id];
            return typeof v !== "number" && parseNumber(v, locale) !== null;
          })
        );
  for (const col of target) {
    const hint =
      locale === "auto" ? inferNumberLocale(ctx.grid.rows.map((r) => r.values[col.id])) : locale;
    for (const row of ctx.grid.rows) {
      const before = row.values[col.id];
      if (typeof before === "number" || isBlank(before)) continue;
      const n = parseNumber(before, locale, hint);
      if (n === null) continue;
      row.values[col.id] = n;
      record(ctx, row.id, col.id, before, n, "Converted text to number", "textToNumber");
    }
  }
}

function applyDates(ctx: Ctx, params: Record<string, unknown>) {
  const fmt = String(params.format ?? ctx.dateFormat ?? DATE_OUTPUT_FORMAT);
  const cols = paramColumns(ctx, params) ?? columnsOfType(ctx, ["date"]);
  const target =
    cols.length > 0
      ? cols
      : unlocked(ctx).filter((c) => {
          let hits = 0;
          for (const row of ctx.grid.rows.slice(0, 30)) {
            if (looksLikeDate(row.values[c.id])) hits += 1;
          }
          return hits >= 3;
        });
  for (const col of target) {
    const order = inferDateOrder(ctx.grid.rows.map((r) => r.values[col.id]));
    for (const row of ctx.grid.rows) {
      const before = row.values[col.id];
      if (isBlank(before)) continue;
      const formatted = formatDate(before, fmt, order);
      if (!formatted || formatted === cellToString(before)) continue;
      row.values[col.id] = formatted;
      record(ctx, row.id, col.id, before, formatted, `Standardized date → ${formatted}`, "dates");
    }
  }
}

function applySplitNames(ctx: Ctx) {
  const cols = unlocked(ctx).filter((c) => {
    if (isNameHeader(c.name)) return true;
    const d = ctx.detections.find((x) => x.columnId === c.id);
    return (
      d?.type === "name" &&
      d.confidence >= 0.7 &&
      !/city|town|address|location|state|country|product|company|org/i.test(c.name)
    );
  });
  for (const col of cols) {
    const firstId = `${col.id}__first`;
    const lastId = `${col.id}__last`;
    if (!ctx.grid.columns.some((c) => c.id === firstId)) {
      const idx = ctx.grid.columns.findIndex((c) => c.id === col.id);
      ctx.grid.columns.splice(
        idx + 1,
        0,
        { id: firstId, name: "First Name", originalName: "First Name" },
        { id: lastId, name: "Last Name", originalName: "Last Name" }
      );
    }
    for (const row of ctx.grid.rows) {
      const split = splitName(row.values[col.id]);
      if (!split) {
        row.values[firstId] = row.values[firstId] ?? null;
        row.values[lastId] = row.values[lastId] ?? null;
        continue;
      }
      row.values[firstId] = split.first;
      row.values[lastId] = split.last;
      record(ctx, row.id, firstId, null, split.first, `Split name from ${col.name}`, "splitNames");
      record(ctx, row.id, lastId, null, split.last, `Split name from ${col.name}`, "splitNames");
    }
  }
}

function applySplitAddress(ctx: Ctx) {
  const cols = unlocked(ctx).filter((c) => isAddressHeader(c.name));
  for (const col of cols) {
    const ids = {
      street: `${col.id}__street`,
      city: `${col.id}__city`,
      state: `${col.id}__state`,
      zip: `${col.id}__zip`,
    };
    if (!ctx.grid.columns.some((c) => c.id === ids.street)) {
      const idx = ctx.grid.columns.findIndex((c) => c.id === col.id);
      ctx.grid.columns.splice(idx + 1, 0, { id: ids.street, name: "Street", originalName: "Street" }, { id: ids.city, name: "City", originalName: "City" }, { id: ids.state, name: "State", originalName: "State" }, { id: ids.zip, name: "Zip", originalName: "Zip" });
    }
    let parsed = 0;
    for (const row of ctx.grid.rows) {
      const parts = splitAddress(row.values[col.id]);
      if (!parts) continue;
      parsed += 1;
      (Object.keys(ids) as (keyof typeof ids)[]).forEach((k) => {
        row.values[ids[k]] = parts[k];
        record(ctx, row.id, ids[k], null, parts[k], `Split address from ${col.name}`, "splitAddress");
      });
    }
    if (parsed < Math.max(3, ctx.grid.rows.length * 0.3)) {
      ctx.grid.columns = ctx.grid.columns.filter((c) => !Object.values(ids).includes(c.id));
      for (const row of ctx.grid.rows) {
        Object.values(ids).forEach((id) => {
          delete row.values[id];
        });
      }
      ctx.changes = ctx.changes.filter((ch) => ch.op !== "splitAddress");
    }
  }
}

function applySplitDelim(ctx: Ctx, params: Record<string, unknown>) {
  const delimiter = String(params.delimiter ?? ",");
  const cols =
    paramColumns(ctx, params) ??
    unlocked(ctx).filter((c) => /full[_\s-]?name|address|tags|list/i.test(c.name));
  for (const col of cols) {
    const maxParts = Math.max(
      ...ctx.grid.rows.map((r) => cellToString(r.values[col.id]).split(delimiter).length),
      0
    );
    if (maxParts < 2) continue;
    const newCols: Column[] = [];
    for (let i = 0; i < Math.min(maxParts, 6); i++) {
      const id = `${col.id}__p${i}`;
      if (!ctx.grid.columns.some((c) => c.id === id)) {
        newCols.push({ id, name: `${col.name} ${i + 1}`, originalName: `${col.name} ${i + 1}` });
      }
    }
    const idx = ctx.grid.columns.findIndex((c) => c.id === col.id);
    ctx.grid.columns.splice(idx + 1, 0, ...newCols);
    for (const row of ctx.grid.rows) {
      const parts = cellToString(row.values[col.id]).split(delimiter);
      newCols.forEach((nc, i) => {
        const v = (parts[i] ?? "").trim() || null;
        row.values[nc.id] = v;
        if (v) record(ctx, row.id, nc.id, null, v, `Split on "${delimiter}"`, "splitDelim");
      });
    }
  }
}

function applyMerge(ctx: Ctx, params: Record<string, unknown>) {
  const sep = String(params.separator ?? " ");
  const pairs: [Column, Column, string][] = [];
  const first = unlocked(ctx).find((c) => isFirstNameHeader(c.name));
  const last = unlocked(ctx).find((c) => isLastNameHeader(c.name));
  if (first && last) pairs.push([first, last, "Full Name"]);
  const city = unlocked(ctx).find((c) => /^city$/i.test(c.name));
  const state = unlocked(ctx).find((c) => /^(state|province|region)$/i.test(c.name));
  if (city && state) pairs.push([city, state, "City State"]);
  for (const [a, b, name] of pairs) {
    const id = slugify(name, ctx.grid.columns.length);
    if (!ctx.grid.columns.some((c) => c.id === id)) {
      const idx = Math.max(
        ctx.grid.columns.findIndex((c) => c.id === a.id),
        ctx.grid.columns.findIndex((c) => c.id === b.id)
      );
      ctx.grid.columns.splice(idx + 1, 0, { id, name, originalName: name });
    }
    for (const row of ctx.grid.rows) {
      const left = cellToString(row.values[a.id]).trim();
      const right = cellToString(row.values[b.id]).trim();
      if (!left && !right) continue;
      const merged = [left, right].filter(Boolean).join(sep);
      row.values[id] = merged;
      record(ctx, row.id, id, null, merged, `Merged ${a.name} + ${b.name}`, "mergeColumns");
    }
  }
}

function applyPhone(ctx: Ctx, params: Record<string, unknown>) {
  const style = (params.style as "international" | "digits" | "dashed" | "parens") ?? "international";
  const cols = paramColumns(ctx, params) ?? columnsOfType(ctx, ["phone"], isPhoneHeader);
  const target = (
    cols.length > 0
      ? cols
      : unlocked(ctx).filter((c) => ctx.grid.rows.slice(0, 20).some((r) => looksLikePhone(r.values[c.id])))
  ).filter((c) => !isNationalIdHeader(c.name) && !isIdHeader(c.name));
  for (const col of target) {
    const hint = inferPhoneHint(ctx.grid.rows.map((r) => r.values[col.id]));
    for (const row of ctx.grid.rows) {
      const before = row.values[col.id];
      if (isBlank(before)) continue;
      const after = formatPhone(before, style, hint);
      if (!after || after === cellToString(before)) continue;
      row.values[col.id] = after;
      record(ctx, row.id, col.id, before, after, "Formatted phone number", "phone");
    }
  }
}

function applyEmail(ctx: Ctx) {
  const cols = columnsOfType(ctx, ["email"], isEmailHeader);
  const target =
    cols.length > 0
      ? cols
      : unlocked(ctx).filter((c) => ctx.grid.rows.slice(0, 20).some((r) => looksLikeEmail(r.values[c.id])));
  for (const col of target) {
    for (const row of ctx.grid.rows) {
      const before = row.values[col.id];
      if (isBlank(before)) continue;
      const after = normalizeEmail(before);
      if (!after || after === cellToString(before)) continue;
      row.values[col.id] = after;
      record(ctx, row.id, col.id, before, after, "Normalized email", "email");
    }
  }
}

function applyExtractDomain(ctx: Ctx) {
  const cols = columnsOfType(ctx, ["email"], isEmailHeader);
  for (const col of cols) {
    const id = `${col.id}__domain`;
    if (!ctx.grid.columns.some((c) => c.id === id)) {
      const idx = ctx.grid.columns.findIndex((c) => c.id === col.id);
      ctx.grid.columns.splice(idx + 1, 0, { id, name: "Domain", originalName: "Domain" });
    }
    for (const row of ctx.grid.rows) {
      const domain = extractEmailDomain(row.values[col.id]);
      if (!domain) continue;
      row.values[id] = domain;
      record(ctx, row.id, id, null, domain, "Extracted email domain", "extractDomain");
    }
  }
}

function applyCase(ctx: Ctx, params: Record<string, unknown>) {
  const style = (params.style as "title" | "upper" | "lower" | "sentence") ?? "title";
  const cols =
    paramColumns(ctx, params) ??
    unlocked(ctx).filter((c) => isNameHeader(c.name) || isAddressHeader(c.name) || /city|state|status/i.test(c.name));
  applyEach(ctx, cols, "case", `Applied ${style} case`, (v) => applyCaseStyle(v, style));
}

function applyFillDown(ctx: Ctx) {
  for (const col of unlocked(ctx)) {
    let last: CellValue = null;
    for (const row of ctx.grid.rows) {
      const before = row.values[col.id];
      if (!isBlank(before)) {
        last = before;
        continue;
      }
      if (last === null) continue;
      row.values[col.id] = last;
      record(ctx, row.id, col.id, before, last, "Filled from row above", "fillDown");
    }
  }
}

function applyFillUp(ctx: Ctx) {
  for (const col of unlocked(ctx)) {
    let last: CellValue = null;
    for (let i = ctx.grid.rows.length - 1; i >= 0; i--) {
      const row = ctx.grid.rows[i];
      const before = row.values[col.id];
      if (!isBlank(before)) {
        last = before;
        continue;
      }
      if (last === null) continue;
      row.values[col.id] = last;
      record(ctx, row.id, col.id, before, last, "Filled from row below", "fillUp");
    }
  }
}

function applyInterpolate(ctx: Ctx, params: Record<string, unknown>) {
  const cols = paramColumns(ctx, params) ?? columnsOfType(ctx, ["number", "currency"]);
  const target =
    cols.length > 0
      ? cols
      : unlocked(ctx).filter((c) => ctx.grid.rows.some((r) => parseNumber(r.values[c.id]) !== null));
  for (const col of target) {
    const nums = ctx.grid.rows.map((r) => parseNumber(r.values[col.id]));
    const known: { i: number; n: number }[] = [];
    nums.forEach((n, i) => {
      if (n !== null) known.push({ i, n });
    });
    for (let k = 0; k < known.length - 1; k++) {
      const a = known[k];
      const b = known[k + 1];
      const gap = b.i - a.i;
      if (gap <= 1) continue;
      for (let j = a.i + 1; j < b.i; j++) {
        if (nums[j] !== null) continue;
        const row = ctx.grid.rows[j];
        const before = row.values[col.id];
        if (!isBlank(before) && typeof before === "number") continue;
        const t = (j - a.i) / gap;
        const raw = a.n + (b.n - a.n) * t;
        const val = Number.isInteger(a.n) && Number.isInteger(b.n) ? Math.round(raw) : Math.round(raw * 10000) / 10000;
        row.values[col.id] = val;
        record(ctx, row.id, col.id, before, val, "Interpolated missing number", "interpolate");
      }
    }
  }
}

function applyExtractAreaCode(ctx: Ctx) {
  const cols = columnsOfType(ctx, ["phone"], isPhoneHeader);
  const target =
    cols.length > 0
      ? cols
      : unlocked(ctx).filter((c) => ctx.grid.rows.slice(0, 20).some((r) => looksLikePhone(r.values[c.id])));
  for (const col of target) {
    const id = `${col.id}__areacode`;
    if (!ctx.grid.columns.some((c) => c.id === id)) {
      const idx = ctx.grid.columns.findIndex((c) => c.id === col.id);
      ctx.grid.columns.splice(idx + 1, 0, { id, name: "Area Code", originalName: "Area Code" });
    }
    for (const row of ctx.grid.rows) {
      const code = extractAreaCode(row.values[col.id]);
      if (!code) continue;
      row.values[id] = code;
      record(ctx, row.id, id, null, code, "Extracted area code", "extractAreaCode");
    }
  }
}

function applyPadZeros(ctx: Ctx, params: Record<string, unknown>) {
  const cols =
    paramColumns(ctx, params) ??
    unlocked(ctx).filter((c) => isPadHeader(c.name) || isIdHeader(c.name) || isSkuHeader(c.name));
  for (const col of cols) {
    const width =
      Number(params.width) ||
      Math.max(
        5,
        ...ctx.grid.rows.map((r) => cellToString(r.values[col.id]).replace(/\D/g, "").length),
      );
    for (const row of ctx.grid.rows) {
      const before = row.values[col.id];
      if (isBlank(before)) continue;
      const after = padZeros(before, width);
      if (after === before || after === cellToString(before)) continue;
      row.values[col.id] = after;
      record(ctx, row.id, col.id, before, after, `Padded to ${width} digits`, "padZeros");
    }
  }
}

function applyMergeDupes(ctx: Ctx, keyIds: string[]) {
  const keyCols = keyIds.length
    ? ctx.grid.columns.filter((c) => keyIds.includes(c.id))
    : ctx.grid.columns.filter((c) => !ctx.locks.has(c.id) && (isEmailHeader(c.name) || isIdHeader(c.name)));
  const groupIds = (keyCols.length ? keyCols : unlocked(ctx)).map((c) => c.id);
  if (!groupIds.length) return;
  const numeric = new Set(
    ctx.grid.columns
      .filter((c) => {
        const d = ctx.detections.find((x) => x.columnId === c.id);
        return d?.type === "number" || d?.type === "currency";
      })
      .map((c) => c.id),
  );
  const groups = new Map<string, typeof ctx.grid.rows>();
  for (const row of ctx.grid.rows) {
    const key = groupIds.map((id) => cellToString(row.values[id]).trim().toLowerCase()).join("|");
    if (!key.replace(/\|/g, "").trim()) {
      groups.set(`__uniq_${row.id}`, [row]);
      continue;
    }
    const list = groups.get(key) ?? [];
    list.push(row);
    groups.set(key, list);
  }
  const keep: typeof ctx.grid.rows = [];
  for (const [, list] of groups) {
    if (list.length === 1) {
      keep.push(list[0]);
      continue;
    }
    const first = { id: list[0].id, values: { ...list[0].values } };
    for (const extra of list.slice(1)) {
      for (const col of ctx.grid.columns) {
        if (ctx.locks.has(col.id) && groupIds.includes(col.id)) continue;
        const current = first.values[col.id];
        const incoming = extra.values[col.id];
        if (numeric.has(col.id)) {
          const a = parseNumber(current) ?? 0;
          const b = parseNumber(incoming) ?? 0;
          const sum = a + b;
          if (sum !== parseNumber(current)) {
            first.values[col.id] = sum;
            record(ctx, first.id, col.id, current, sum, "Merged duplicate: summed numbers", "mergeDupes");
          }
        } else if (isBlank(current) && !isBlank(incoming)) {
          first.values[col.id] = incoming;
          record(ctx, first.id, col.id, current, incoming, "Merged duplicate: filled blank", "mergeDupes");
        }
      }
      ctx.removedRowIds.push(extra.id);
    }
    keep.push(first);
    bumpOp(ctx.stats, "mergeDupes", list.length - 1);
  }
  ctx.grid.rows = keep;
}

function applyTranspose(ctx: Ctx) {
  const { columns, rows } = ctx.grid;
  if (!columns.length) return;
  const headerCol = columns[0];
  const rest = columns.slice(1);
  const used = new Set<string>();
  const newColumns: Column[] = [
    { id: "t_field", name: headerCol.name || "Field", originalName: headerCol.name || "Field" },
  ];
  rows.forEach((row, i) => {
    let name = cellToString(row.values[headerCol.id]).trim() || `Row ${i + 1}`;
    if (used.has(name.toLowerCase())) name = `${name} ${i + 1}`;
    used.add(name.toLowerCase());
    newColumns.push({ id: `t_${row.id}`, name, originalName: name });
  });
  const newRows = rest.map((col, i) => {
    const values: Record<string, CellValue> = { t_field: col.name };
    for (const row of rows) {
      values[`t_${row.id}`] = row.values[col.id] ?? null;
    }
    return { id: `tr${i}`, values };
  });
  ctx.grid.columns = newColumns;
  ctx.grid.rows = newRows;
  bumpOp(ctx.stats, "transpose", rest.length * Math.max(rows.length, 1));
}

function applyUnpivot(ctx: Ctx, params: Record<string, unknown>) {
  const idCols =
    paramColumns(ctx, params) ??
    (ctx.locks.size
      ? ctx.grid.columns.filter((c) => ctx.locks.has(c.id))
      : ctx.grid.columns.slice(0, 1));
  const idSet = new Set(idCols.map((c) => c.id));
  const valueCols = unlocked(ctx).filter((c) => !idSet.has(c.id));
  if (!valueCols.length) return;
  const fieldCol: Column = { id: "unpivot_field", name: "Field", originalName: "Field" };
  const valueCol: Column = { id: "unpivot_value", name: "Value", originalName: "Value" };
  const newRows: typeof ctx.grid.rows = [];
  let n = 0;
  for (const row of ctx.grid.rows) {
    for (const col of valueCols) {
      const values: Record<string, CellValue> = {};
      for (const idc of idCols) values[idc.id] = row.values[idc.id] ?? null;
      values.unpivot_field = col.name;
      values.unpivot_value = row.values[col.id] ?? null;
      newRows.push({ id: `u${n++}`, values });
    }
  }
  ctx.grid.columns = [...idCols.map((c) => ({ ...c })), fieldCol, valueCol];
  ctx.grid.rows = newRows;
  bumpOp(ctx.stats, "unpivot", newRows.length);
}

function applyMaskSsn(ctx: Ctx) {
  const cols = ctx.grid.columns.filter((c) => isSsnHeader(c.name));
  applyEach(ctx, cols, "maskSsn", "Masked SSN / national ID", maskSsn);
}

function applyLikert(ctx: Ctx) {
  const cols = unlocked(ctx).filter((c) => isLikertHeader(c.name));
  applyEach(ctx, cols, "mapLikert", "Standardized Likert scale", mapLikert);
}

function applyDropEmpty(ctx: Ctx) {
  const beforeRows = ctx.grid.rows.length;
  ctx.grid.rows = ctx.grid.rows.filter((row) =>
    ctx.grid.columns.some((c) => !isBlank(row.values[c.id]))
  );
  const droppedRows = beforeRows - ctx.grid.rows.length;
  if (droppedRows) bumpOp(ctx.stats, "dropEmpty", droppedRows);
  const keep = ctx.grid.columns.filter((col) =>
    ctx.grid.rows.some((row) => !isBlank(row.values[col.id]))
  );
  const droppedCols = ctx.grid.columns.length - keep.length;
  if (droppedCols) bumpOp(ctx.stats, "dropEmpty", droppedCols);
  ctx.grid.columns = keep;
}

function applyStripSpecial(ctx: Ctx) {
  const cols = unlocked(ctx).filter((c) => isSkuHeader(c.name));
  applyEach(ctx, cols, "stripSpecial", "Removed special characters", (v) => stripSpecial(v));
}

function applyStripHtml(ctx: Ctx) {
  const cols = unlocked(ctx).filter((c) =>
    ctx.grid.rows.slice(0, 30).some((r) => looksLikeHtml(r.values[c.id]))
  );
  applyEach(ctx, cols, "stripHtml", "Removed HTML tags", stripHtml);
}

function applyGender(ctx: Ctx) {
  const cols = unlocked(ctx).filter((c) => isGenderHeader(c.name));
  applyEach(ctx, cols, "mapGender", "Standardized gender", mapGender);
}

function applyYesNo(ctx: Ctx) {
  const cols = unlocked(ctx).filter((c) => isYesNoHeader(c.name));
  applyEach(ctx, cols, "mapYesNo", "Standardized yes/no", mapYesNo);
}

function applyUnicode(ctx: Ctx) {
  applyEach(ctx, unlocked(ctx), "unicodeFold", "Normalized unicode", unicodeFold);
}

function applyDedupExact(ctx: Ctx, keyIds: string[]) {
  const ids = findExactDupes(ctx.grid, keyIds, {
    keep: ctx.dedupKeep,
    latestColumnId: ctx.dedupLatestColumnId,
  });
  if (!ids.length) return;
  const drop = new Set(ids);
  ctx.grid.rows = ctx.grid.rows.filter((r) => !drop.has(r.id));
  ctx.removedRowIds.push(...ids);
  bumpOp(ctx.stats, "dedupExact", ids.length);
}

function applyDedupKeys(ctx: Ctx) {
  const keyCols = ctx.grid.columns.filter(
    (c) => !ctx.locks.has(c.id) && (isEmailHeader(c.name) || isIdHeader(c.name))
  );
  if (!keyCols.length) return;
  const ids = findExactDupes(ctx.grid, keyCols.map((c) => c.id));
  if (!ids.length) return;
  const drop = new Set(ids);
  ctx.grid.rows = ctx.grid.rows.filter((r) => !drop.has(r.id));
  ctx.removedRowIds.push(...ids);
  bumpOp(ctx.stats, "dedupKeys", ids.length);
}

function applyDedupFuzzy(ctx: Ctx, keyIds: string[], accepted: Record<string, boolean>) {
  const pairs = findFuzzyPairs(ctx.grid, keyIds, new Set(ctx.removedRowIds), {
    threshold: ctx.fuzzyThreshold,
  }).map((p) => ({
    ...p,
    accepted: Boolean(accepted[p.id]),
  }));
  ctx.fuzzyPairs = pairs;
  const drop = new Set(pairs.filter((p) => p.accepted).map((p) => p.rowB));
  if (drop.size) {
    ctx.grid.rows = ctx.grid.rows.filter((r) => !drop.has(r.id));
    ctx.removedRowIds.push(...drop);
    bumpOp(ctx.stats, "dedupFuzzy", drop.size);
  }
}

function runStep(
  ctx: Ctx,
  step: RecipeStep,
  keyIds: string[],
  fuzzyAccepted: Record<string, boolean>,
  fuzzyKeyIds: string[],
) {
  switch (step.type) {
    case "trim":
      applyTrim(ctx);
      break;
    case "emptyUnify":
      applyEmpty(ctx);
      break;
    case "textToNumber":
      applyNumbers(ctx, step.params);
      break;
    case "dates":
      applyDates(ctx, step.params);
      break;
    case "splitNames":
      applySplitNames(ctx);
      break;
    case "splitAddress":
      applySplitAddress(ctx);
      break;
    case "splitDelim":
      applySplitDelim(ctx, step.params);
      break;
    case "mergeColumns":
      applyMerge(ctx, step.params);
      break;
    case "phone":
      applyPhone(ctx, step.params);
      break;
    case "email":
      applyEmail(ctx);
      break;
    case "extractDomain":
      applyExtractDomain(ctx);
      break;
    case "case":
      applyCase(ctx, step.params);
      break;
    case "fillDown":
      applyFillDown(ctx);
      break;
    case "fillUp":
      applyFillUp(ctx);
      break;
    case "interpolate":
      applyInterpolate(ctx, step.params);
      break;
    case "extractAreaCode":
      applyExtractAreaCode(ctx);
      break;
    case "padZeros":
      applyPadZeros(ctx, step.params);
      break;
    case "mergeDupes":
      applyMergeDupes(ctx, keyIds);
      break;
    case "transpose":
      applyTranspose(ctx);
      break;
    case "unpivot":
      applyUnpivot(ctx, step.params);
      break;
    case "maskSsn":
      applyMaskSsn(ctx);
      break;
    case "mapLikert":
      applyLikert(ctx);
      break;
    case "dropEmpty":
      applyDropEmpty(ctx);
      break;
    case "stripSpecial":
      applyStripSpecial(ctx);
      break;
    case "stripHtml":
      applyStripHtml(ctx);
      break;
    case "mapGender":
      applyGender(ctx);
      break;
    case "mapYesNo":
      applyYesNo(ctx);
      break;
    case "unicodeFold":
      applyUnicode(ctx);
      break;
    case "dedupExact":
      applyDedupExact(ctx, keyIds);
      break;
    case "dedupKeys":
      applyDedupKeys(ctx);
      break;
    case "dedupFuzzy":
      applyDedupFuzzy(ctx, fuzzyKeyIds, fuzzyAccepted);
      break;
    default:
      break;
  }
}

export function runPipeline(input: {
  original: Grid;
  steps: RecipeStep[];
  locks: string[];
  fuzzyAccepted: Record<string, boolean>;
  dateFormat?: string;
  dedupKeyColumnIds?: string[] | null;
  emptyTokens?: string[];
  fuzzyThreshold?: number;
  fuzzyKeyColumnIds?: string[] | null;
  dedupKeep?: DedupKeep;
  dedupLatestColumnId?: string | null;
}): PipelineResult {
  const grid = cloneGrid(input.original);
  const stats = emptyStats();
  stats.rowsIn = grid.rows.length;
  const tokenSource = input.emptyTokens ?? [...EMPTY_UNIFIERS];
  const ctx: Ctx = {
    grid,
    changes: [],
    locks: new Set(input.locks),
    detections: detectColumns(input.original),
    stats,
    fuzzyPairs: [],
    removedRowIds: [],
    dateFormat: input.dateFormat ?? DATE_OUTPUT_FORMAT,
    emptyTokens: new Set(tokenSource.map((t) => t.trim().toLowerCase()).filter(Boolean)),
    fuzzyThreshold: input.fuzzyThreshold ?? FUZZY_SIMILARITY_THRESHOLD,
    dedupKeep: input.dedupKeep ?? "first",
    dedupLatestColumnId: input.dedupLatestColumnId ?? null,
  };
  const keyIds =
    input.dedupKeyColumnIds && input.dedupKeyColumnIds.length
      ? input.dedupKeyColumnIds
      : grid.columns.filter((c) => !ctx.locks.has(c.id)).map((c) => c.id);

  for (const step of input.steps) {
    if (!step.enabled) continue;
    const fuzzyKeys =
      input.fuzzyKeyColumnIds && input.fuzzyKeyColumnIds.length ? input.fuzzyKeyColumnIds : keyIds;
    runStep(ctx, step, keyIds, input.fuzzyAccepted, fuzzyKeys);
  }

  stats.rowsOut = ctx.grid.rows.length;
  return {
    grid: ctx.grid,
    changes: ctx.changes,
    removedRowIds: ctx.removedRowIds,
    stats,
    fuzzyPairs: ctx.fuzzyPairs,
  };
}
