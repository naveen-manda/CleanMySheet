import { create } from "zustand";
import { EMPTY_UNIFIERS, DATE_OUTPUT_FORMAT, DEFAULT_RECIPE, FREE_EXPORT_ROW_CAP, FUZZY_SIMILARITY_THRESHOLD, SAMPLE_PATH, STRICT_STORAGE_KEY } from "@/lib/constants";
import { changeKey } from "@/lib/grid";
import { isIdHeader, isSsnHeader } from "@/lib/clean/values";
import { appendPreset, normalizeImportedSteps, pendingPresetIds } from "@/lib/clean/catalog";
import { recommendPresetIds } from "@/lib/clean/recommend";
import { runPipelineAsync } from "@/lib/clean/run-pipeline";
import { scanGrid } from "@/lib/detect/columns";
import { parseCsvText, parseFile, isRecipeFile } from "@/lib/parse/file";
import {
  downloadText,
  downloadXlsx,
  gridToCsv,
  parseRecipeJson,
  qualityReportHtml,
  qualityReportMarkdown,
  recipeToJson,
  stemFilename,
} from "@/lib/export";
import { headerFingerprint, recallClosestRecipe, recallRecipe, rememberRecipe, recipeHeaderNames } from "@/lib/fingerprint";
import { defaultIssueSelected, isIntentOp, isIntentPack } from "@/lib/intent";
import { defaultColumnMap, matchRecipeHeaders, remapRecipe } from "@/lib/recipe-map";
import { encodeShareRecipe } from "@/lib/share";
import type {
  CellChange,
  CellValue,
  DedupKeep,
  FuzzyPair,
  Grid,
  IntentOp,
  IntentPack,
  PipelineResult,
  PipelineStats,
  PlanId,
  PresetId,
  RecipeStep,
  SavedRecipe,
  ScanResult,
  SheetData,
} from "@/lib/types";
import { emptyStats } from "@/lib/grid";

export type GridView = "original" | "cleaned" | "diff";

type ChangeInfo = {
  reasons: string[];
  before: CellValue;
  after: CellValue;
};

type UserInfo = {
  id: string;
  email: string;
};

type LastApply = { steps: number; cells: number; removed: number; skipped: string[] };

type Snapshot = {
  recipe: RecipeStep[];
  locks: string[];
  fuzzyAccepted: Record<string, boolean>;
  preset: PresetId;
  dateFormat: string;
  dedupKeyColumnIds: string[] | null;
  emptyTokens: string[];
  dedupKeep: DedupKeep;
  dedupLatestColumnId: string | null;
  fuzzyThreshold: number;
  fuzzyKeyColumnIds: string[] | null;
  lastApply: LastApply | null;
};

type SessionState = {
  filename: string | null;
  sheets: SheetData[];
  activeSheet: string | null;
  original: Grid | null;
  recipe: RecipeStep[];
  locks: string[];
  strictMode: boolean;
  scan: ScanResult | null;
  fuzzyPairs: FuzzyPair[];
  fuzzyAccepted: Record<string, boolean>;
  cleaned: Grid | null;
  stats: PipelineStats;
  removedRowIds: string[];
  changeMap: Record<string, ChangeInfo>;
  view: GridView;
  preset: PresetId;
  processing: boolean;
  error: string | null;
  history: Snapshot[];
  future: Snapshot[];
  recall: { name: string; recipe: SavedRecipe } | null;
  dateFormat: string;
  dedupKeyColumnIds: string[] | null;
  emptyTokens: string[];
  intentPack: IntentPack | null;
  intentOp: IntentOp | null;
  issueSelected: Record<string, boolean>;
  issueDrawerId: string | null;
  lastApply: LastApply | null;
  pendingShareRecipe: string | null;
  recipeOffer: { name: string; recipe: SavedRecipe; matched: number; total: number } | null;
  recipeColumnMap: Record<string, string>;
  dedupKeep: DedupKeep;
  dedupLatestColumnId: string | null;
  fuzzyThreshold: number;
  fuzzyKeyColumnIds: string[] | null;
  user: UserInfo | null;
  plan: PlanId;
  authOpen: boolean;
  waitlistSource: "signin" | "upgrade";
  upgradeOpen: boolean;
  fuzzyOpen: boolean;
};

type SessionActions = {
  hydrateStrict: () => void;
  setView: (view: GridView) => void;
  setStrictMode: (value: boolean) => void;
  setAuthOpen: (open: boolean, source?: "signin" | "upgrade") => void;
  setUpgradeOpen: (open: boolean) => void;
  setFuzzyOpen: (open: boolean) => void;
  setUser: (user: UserInfo | null, plan: PlanId) => void;
  setIntent: (pack: IntentPack | null, op: IntentOp | null) => void;
  toggleIssue: (id: string, on: boolean) => void;
  setIssueDrawer: (id: string | null) => void;
  applySelected: () => Promise<"applied" | "already" | "none">;
  undoAll: () => Promise<void>;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
  setDateFormat: (format: string) => Promise<void>;
  setDedupKeyColumnIds: (ids: string[] | null) => Promise<void>;
  setEmptyTokens: (tokens: string[]) => Promise<void>;
  setDedupKeep: (keep: DedupKeep, latestColumnId?: string | null) => Promise<void>;
  setFuzzyThreshold: (n: number) => Promise<void>;
  setFuzzyKeyColumnIds: (ids: string[] | null) => Promise<void>;
  setRecipeColumnMap: (map: Record<string, string>) => void;
  dismissRecipeOffer: () => void;
  applyRecipeOffer: () => Promise<void>;
  loadFiles: (files: File[]) => Promise<void>;
  loadSample: () => Promise<void>;
  setSheet: (name: string) => Promise<void>;
  setStepEnabled: (id: RecipeStep["id"], enabled: boolean) => Promise<void>;
  removeStep: (id: RecipeStep["id"]) => Promise<void>;
  applyPreset: (preset: PresetId) => Promise<"applied" | "already" | "none">;
  applyRecommended: () => Promise<"applied" | "already" | "none">;
  toggleLock: (columnId: string) => Promise<void>;
  setFuzzyAccepted: (pairId: string, accepted: boolean) => Promise<void>;
  dismissRecall: () => void;
  applyRecall: () => Promise<void>;
  importRecipeText: (text: string) => Promise<void>;
  exportBundle: (kind: "csv" | "xlsx" | "recipe" | "report" | "all") => boolean;
  setPendingShareRecipe: (text: string | null) => void;
  consumeShareRecipe: () => Promise<void>;
  copyShareLink: () => Promise<boolean>;
  reset: () => void;
};

const initial: SessionState = {
  filename: null,
  sheets: [],
  activeSheet: null,
  original: null,
  recipe: DEFAULT_RECIPE.map((s) => ({ ...s })),
  locks: [],
  strictMode: true,
  scan: null,
  fuzzyPairs: [],
  fuzzyAccepted: {},
  cleaned: null,
  stats: emptyStats(),
  removedRowIds: [],
  changeMap: {},
  view: "diff",
  preset: "suggested",
  processing: false,
  error: null,
  history: [],
  future: [],
  recall: null,
  dateFormat: DATE_OUTPUT_FORMAT,
  dedupKeyColumnIds: null,
  emptyTokens: [...EMPTY_UNIFIERS].filter(Boolean),
  intentPack: null,
  intentOp: null,
  issueSelected: {},
  issueDrawerId: null,
  lastApply: null,
  pendingShareRecipe: null,
  recipeOffer: null,
  recipeColumnMap: {},
  dedupKeep: "first",
  dedupLatestColumnId: null,
  fuzzyThreshold: FUZZY_SIMILARITY_THRESHOLD,
  fuzzyKeyColumnIds: null,
  user: null,
  plan: "free",
  authOpen: false,
  waitlistSource: "signin",
  upgradeOpen: false,
  fuzzyOpen: false,
};

function snapshotOf(s: SessionState): Snapshot {
  return {
    recipe: s.recipe.map((x) => ({ ...x, params: { ...x.params } })),
    locks: [...s.locks],
    fuzzyAccepted: { ...s.fuzzyAccepted },
    preset: s.preset,
    dateFormat: s.dateFormat,
    dedupKeyColumnIds: s.dedupKeyColumnIds ? [...s.dedupKeyColumnIds] : null,
    emptyTokens: [...s.emptyTokens],
    dedupKeep: s.dedupKeep,
    dedupLatestColumnId: s.dedupLatestColumnId,
    fuzzyThreshold: s.fuzzyThreshold,
    fuzzyKeyColumnIds: s.fuzzyKeyColumnIds ? [...s.fuzzyKeyColumnIds] : null,
    lastApply: s.lastApply ? { ...s.lastApply, skipped: [...s.lastApply.skipped] } : null,
  };
}

function fieldsFromSnapshot(snap: Snapshot): Partial<SessionState> {
  return {
    recipe: snap.recipe.map((x) => ({ ...x, params: { ...x.params } })),
    locks: [...snap.locks],
    fuzzyAccepted: { ...snap.fuzzyAccepted },
    preset: snap.preset,
    dateFormat: snap.dateFormat,
    dedupKeyColumnIds: snap.dedupKeyColumnIds ? [...snap.dedupKeyColumnIds] : null,
    emptyTokens: [...snap.emptyTokens],
    dedupKeep: snap.dedupKeep,
    dedupLatestColumnId: snap.dedupLatestColumnId,
    fuzzyThreshold: snap.fuzzyThreshold,
    fuzzyKeyColumnIds: snap.fuzzyKeyColumnIds ? [...snap.fuzzyKeyColumnIds] : null,
    lastApply: snap.lastApply ? { ...snap.lastApply, skipped: [...snap.lastApply.skipped] } : null,
  };
}

function pushHistory(s: SessionState): Pick<SessionState, "history" | "future"> {
  const history = s.history.concat(snapshotOf(s));
  return {
    history: history.length > 40 ? history.slice(-40) : history,
    future: [],
  };
}

async function restoreSnapshot(
  get: () => SessionState & SessionActions,
  set: (p: Partial<SessionState>) => void,
  snap: Snapshot,
) {
  set(fieldsFromSnapshot(snap));
  const s = get();
  if (s.original) {
    set({
      scan: scanGrid(s.original, {
        fuzzyThreshold: s.fuzzyThreshold,
        fuzzyKeyIds: s.fuzzyKeyColumnIds,
      }),
    });
  }
  await applyPipeline(get, set);
}

function buildChangeMap(changes: CellChange[]): Record<string, ChangeInfo> {
  const map: Record<string, ChangeInfo> = {};
  for (const c of changes) {
    const k = changeKey(c.rowId, c.columnId);
    if (!map[k]) map[k] = { reasons: [], before: c.before, after: c.after };
    map[k].reasons.push(c.reason);
    map[k].after = c.after;
  }
  return map;
}

function autoLocks(grid: Grid): string[] {
  return grid.columns.filter((c) => isIdHeader(c.name) || isSsnHeader(c.name)).map((c) => c.id);
}

let pipelineGen = 0;

async function applyPipeline(get: () => SessionState & SessionActions, set: (p: Partial<SessionState>) => void) {
  const s = get();
  if (!s.original) return;
  const gen = ++pipelineGen;
  set({ processing: true, error: null });
  try {
    const result: PipelineResult = await runPipelineAsync({
      original: s.original,
      steps: s.recipe,
      locks: s.locks,
      fuzzyAccepted: s.fuzzyAccepted,
      dateFormat: s.dateFormat,
      dedupKeyColumnIds: s.dedupKeyColumnIds,
      emptyTokens: s.emptyTokens,
      fuzzyThreshold: s.fuzzyThreshold,
      fuzzyKeyColumnIds: s.fuzzyKeyColumnIds,
      dedupKeep: s.dedupKeep,
      dedupLatestColumnId: s.dedupLatestColumnId,
    });
    if (gen !== pipelineGen) return;
    set({
      cleaned: result.grid,
      stats: result.stats,
      removedRowIds: result.removedRowIds,
      changeMap: buildChangeMap(result.changes),
      fuzzyPairs: result.fuzzyPairs,
      processing: false,
    });
  } catch (e) {
    if (gen !== pipelineGen) return;
    set({
      processing: false,
      error: e instanceof Error ? e.message : "Cleaning failed",
    });
  }
}

async function classifyAmbiguous(scan: ScanResult, strict: boolean): Promise<ScanResult> {
  if (strict) return scan;
  const ambiguous = scan.columns.filter((c) => c.confidence < 0.9 && c.samples.length > 0);
  if (!ambiguous.length) return scan;
  try {
    const res = await fetch("/api/classify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        columns: ambiguous.map((c) => ({ id: c.columnId, samples: c.samples })),
      }),
    });
    if (!res.ok) return scan;
    const data = (await res.json()) as {
      results?: { id: string; type: ScanResult["columns"][number]["type"]; confidence: number }[];
    };
    if (!data.results) return scan;
    const byId = new Map(data.results.map((r) => [r.id, r]));
    return {
      ...scan,
      columns: scan.columns.map((c) => {
        const hit = byId.get(c.columnId);
        return hit ? { ...c, type: hit.type, confidence: hit.confidence } : c;
      }),
    };
  } catch {
    return scan;
  }
}

export const useSession = create<SessionState & SessionActions>((set, get) => ({
  ...initial,

  hydrateStrict: () => {
    if (typeof window === "undefined") return;
    const stored = localStorage.getItem(STRICT_STORAGE_KEY);
    if (stored === "0") set({ strictMode: false });
    if (stored === "1") set({ strictMode: true });
  },

  setView: (view) => set({ view }),
  setAuthOpen: (authOpen, source) =>
    set({ authOpen, waitlistSource: source ?? (authOpen ? get().waitlistSource : "signin") }),
  setUpgradeOpen: (upgradeOpen) => set({ upgradeOpen }),
  setFuzzyOpen: (fuzzyOpen) => set({ fuzzyOpen }),
  setUser: (user, plan) => set({ user, plan }),
  setIntent: (pack, op) => {
    const nextPack = pack && isIntentPack(pack) ? pack : null;
    const nextOp = op && isIntentOp(op) ? op : null;
    const s = get();
    if (s.intentPack === nextPack && s.intentOp === nextOp) return;
    set({
      intentPack: nextPack,
      intentOp: nextOp,
      issueSelected: s.scan ? defaultIssueSelected(s.scan.issues, nextPack, nextOp) : s.issueSelected,
    });
  },
  toggleIssue: (id, on) => set({ issueSelected: { ...get().issueSelected, [id]: on } }),
  setIssueDrawer: (issueDrawerId) => set({ issueDrawerId }),
  dismissRecipeOffer: () => set({ recipeOffer: null, recall: null }),

  setStrictMode: (strictMode) => {
    localStorage.setItem(STRICT_STORAGE_KEY, strictMode ? "1" : "0");
    set({ strictMode });
  },

  reset: () =>
    set({
      ...initial,
      strictMode: get().strictMode,
      user: get().user,
      plan: get().plan,
      intentPack: get().intentPack,
      intentOp: get().intentOp,
    }),

  loadFiles: async (files) => {
    const recipeFile = files.find(isRecipeFile);
    const dataFile = files.find((f) => !isRecipeFile(f));
    if (!dataFile && recipeFile && get().original) {
      await get().importRecipeText(await recipeFile.text());
      return;
    }
    if (!dataFile) {
      set({ error: "Drop a CSV or Excel file to clean." });
      return;
    }
    set({ processing: true, error: null });
    try {
      const wb = await parseFile(dataFile);
      const first = wb.sheets[0];
      if (!first) throw new Error("No sheets found in this file.");
      let recipeText: string | null = null;
      if (recipeFile) recipeText = await recipeFile.text();
      await ingestWorkbook(wb, set, get, { recipeText, forcePreset: get().intentPack });
    } catch (e) {
      set({
        processing: false,
        error: e instanceof Error ? e.message : "Could not parse file",
      });
    }
  },

  loadSample: async () => {
    set({ processing: true, error: null });
    try {
      const res = await fetch(SAMPLE_PATH);
      if (!res.ok) throw new Error("Sample dataset missing");
      const text = await res.text();
      const wb = await parseCsvText("messy-crm.csv", text);
      await ingestWorkbook(wb, set, get, { recipeText: null, forcePreset: get().intentPack });
    } catch (e) {
      set({
        processing: false,
        error: e instanceof Error ? e.message : "Could not load sample",
      });
    }
  },

  setSheet: async (name) => {
    const sheet = get().sheets.find((s) => s.name === name);
    if (!sheet) return;
    set({ activeSheet: name, original: sheet.grid, fuzzyAccepted: {}, history: [], future: [] });
    await bootstrapGrid(sheet.grid, get, set, get().intentPack);
  },

  setStepEnabled: async (id, enabled) => {
    const s = get();
    set({ ...pushHistory(s) });
    set({
      recipe: s.recipe.map((step) => (step.id === id ? { ...step, enabled } : step)),
    });
    await applyPipeline(get, set);
  },

  applySelected: async () => {
    const s = get();
    if (!s.original || !s.scan) return "none";
    const presetIds = s.scan.issues
      .filter((issue) => s.issueSelected[issue.id] && issue.presetId)
      .map((issue) => issue.presetId!)
      .filter((id, i, all) => all.indexOf(id) === i);
    const pending = pendingPresetIds(s.recipe, presetIds);
    set({ view: "diff" });
    if (!pending.length) return "already";
    let recipe = s.recipe;
    for (const id of pending) recipe = appendPreset(recipe, id);
    set({ ...pushHistory(s), recipe, lastApply: null });
    await applyPipeline(get, set);
    const next = get();
    const cells = Object.keys(next.changeMap).length;
    const removed = next.removedRowIds.length;
    const skipped = pending.filter((id) => {
      const issue = s.scan?.issues.find((x) => x.presetId === id);
      if (!issue) return false;
      return (next.stats.byOp[issue.type] ?? 0) === 0;
    });
    set({
      lastApply: { steps: pending.length, cells, removed, skipped },
    });
    return "applied";
  },

  undoAll: async () => {
    const s = get();
    if (!s.history.length || s.processing) return;
    const origin = s.history[0];
    set({
      history: [],
      future: [snapshotOf(s)],
    });
    await restoreSnapshot(get, set, origin);
  },

  setDateFormat: async (dateFormat) => {
    const s = get();
    set({ ...pushHistory(s), dateFormat });
    await applyPipeline(get, set);
  },

  setDedupKeyColumnIds: async (dedupKeyColumnIds) => {
    const s = get();
    set({ ...pushHistory(s), dedupKeyColumnIds });
    await applyPipeline(get, set);
  },

  setEmptyTokens: async (emptyTokens) => {
    const s = get();
    set({ ...pushHistory(s), emptyTokens });
    await applyPipeline(get, set);
  },

  setDedupKeep: async (dedupKeep, dedupLatestColumnId) => {
    const s = get();
    set({
      ...pushHistory(s),
      dedupKeep,
      dedupLatestColumnId: dedupLatestColumnId === undefined ? s.dedupLatestColumnId : dedupLatestColumnId,
    });
    await applyPipeline(get, set);
  },

  setFuzzyThreshold: async (fuzzyThreshold) => {
    const s = get();
    set({ ...pushHistory(s), fuzzyThreshold });
    if (s.original) {
      const scan = scanGrid(s.original, {
        fuzzyThreshold,
        fuzzyKeyIds: s.fuzzyKeyColumnIds,
      });
      set({ scan });
    }
    if (s.recipe.some((step) => step.type === "dedupFuzzy")) await applyPipeline(get, set);
  },

  setFuzzyKeyColumnIds: async (fuzzyKeyColumnIds) => {
    const s = get();
    set({ ...pushHistory(s), fuzzyKeyColumnIds });
    if (s.original) {
      const scan = scanGrid(s.original, {
        fuzzyThreshold: s.fuzzyThreshold,
        fuzzyKeyIds: fuzzyKeyColumnIds,
      });
      set({ scan });
    }
    if (s.recipe.some((step) => step.type === "dedupFuzzy")) await applyPipeline(get, set);
  },

  setRecipeColumnMap: (recipeColumnMap) => set({ recipeColumnMap }),

  applyRecipeOffer: async () => {
    const offer =
      get().recipeOffer ??
      (get().recall
        ? { recipe: get().recall!.recipe, name: get().recall!.name, matched: 0, total: 0 }
        : null);
    if (!offer) return;
    const s = get();
    const remapped = s.original
      ? remapRecipe(offer.recipe, s.original.columns, {
          ...defaultColumnMap(recipeHeaderNames(offer.recipe), s.original.columns.map((c) => c.name)),
          ...s.recipeColumnMap,
        })
      : {
          steps: offer.recipe.steps,
          locks: offer.recipe.locks,
          dedupKeyColumnIds: offer.recipe.dedupKeyColumnIds,
          dedupLatestColumnId: offer.recipe.dedupLatestColumnId ?? null,
        };
    set({ ...pushHistory(s), recall: null, recipeOffer: null });
    set({
      recipe: normalizeImportedSteps(remapped.steps),
      locks: remapped.locks,
      dateFormat: offer.recipe.dateFormat || DATE_OUTPUT_FORMAT,
      dedupKeyColumnIds: remapped.dedupKeyColumnIds,
      dedupKeep: offer.recipe.dedupKeep ?? "first",
      dedupLatestColumnId: remapped.dedupLatestColumnId ?? null,
      emptyTokens: offer.recipe.emptyTokens ?? s.emptyTokens,
      fuzzyThreshold: offer.recipe.fuzzyThreshold ?? s.fuzzyThreshold,
      preset: offer.recipe.name || "suggested",
    });
    await applyPipeline(get, set);
  },

  applyPreset: async (preset) => {
    const s = get();
    if (!s.original) return "none";
    const next = appendPreset(s.recipe, preset);
    set({ view: "diff" });
    if (next.length === s.recipe.length) return "already";
    set({ ...pushHistory(s), preset, recipe: next });
    await applyPipeline(get, set);
    return "applied";
  },

  applyRecommended: async () => {
    const s = get();
    if (!s.original) return "none";
    const pending = pendingPresetIds(s.recipe, recommendPresetIds(s.scan));
    set({ view: "diff", preset: "suggested" });
    if (!pending.length) return "already";
    let recipe = s.recipe;
    for (const id of pending) recipe = appendPreset(recipe, id);
    set({ ...pushHistory(s), recipe });
    await applyPipeline(get, set);
    return "applied";
  },

  removeStep: async (id) => {
    const s = get();
    set({ ...pushHistory(s) });
    set({ recipe: s.recipe.filter((step) => step.id !== id) });
    await applyPipeline(get, set);
  },

  toggleLock: async (columnId) => {
    const s = get();
    set({ ...pushHistory(s) });
    const locks = s.locks.includes(columnId)
      ? s.locks.filter((id) => id !== columnId)
      : [...s.locks, columnId];
    set({ locks });
    await applyPipeline(get, set);
  },

  setFuzzyAccepted: async (pairId, accepted) => {
    const s = get();
    set({ ...pushHistory(s) });
    set({ fuzzyAccepted: { ...s.fuzzyAccepted, [pairId]: accepted } });
    await applyPipeline(get, set);
  },

  undo: async () => {
    const s = get();
    const prev = s.history[s.history.length - 1];
    if (!prev || s.processing) return;
    set({
      history: s.history.slice(0, -1),
      future: [...s.future, snapshotOf(s)].slice(-40),
    });
    await restoreSnapshot(get, set, prev);
  },

  redo: async () => {
    const s = get();
    const next = s.future[s.future.length - 1];
    if (!next || s.processing) return;
    set({
      history: [...s.history, snapshotOf(s)].slice(-40),
      future: s.future.slice(0, -1),
    });
    await restoreSnapshot(get, set, next);
  },

  dismissRecall: () => set({ recall: null }),

  applyRecall: async () => {
    const recall = get().recall;
    if (!recall) return;
    const s = get();
    set({ ...pushHistory(s), recall: null });
    set({
      recipe: normalizeImportedSteps(recall.recipe.steps),
      locks: recall.recipe.locks,
      dateFormat: recall.recipe.dateFormat || DATE_OUTPUT_FORMAT,
      dedupKeyColumnIds: recall.recipe.dedupKeyColumnIds,
      emptyTokens: recall.recipe.emptyTokens ?? get().emptyTokens,
      dedupKeep: recall.recipe.dedupKeep ?? "first",
      dedupLatestColumnId: recall.recipe.dedupLatestColumnId ?? null,
      fuzzyThreshold: recall.recipe.fuzzyThreshold ?? get().fuzzyThreshold,
      preset: "suggested",
    });
    await applyPipeline(get, set);
  },

  importRecipeText: async (text) => {
    const parsed = parseRecipeJson(text);
    const s = get();
    const names = recipeHeaderNames(parsed);
    const current = s.original?.columns.map((c) => c.name) ?? [];
    const match = names.length && current.length ? matchRecipeHeaders(names, current) : null;
    if (match && match.total > 0 && match.matched < match.total) {
      set({
        recipeOffer: { name: parsed.name, recipe: parsed, matched: match.matched, total: match.total },
        recipeColumnMap: defaultColumnMap(names, current),
        recall: null,
      });
      return;
    }
    set({ ...pushHistory(s) });
    set({
      recipe: normalizeImportedSteps(parsed.steps),
      locks: parsed.locks ?? [],
      dateFormat: parsed.dateFormat || DATE_OUTPUT_FORMAT,
      dedupKeyColumnIds: parsed.dedupKeyColumnIds,
      emptyTokens: parsed.emptyTokens ?? s.emptyTokens,
      dedupKeep: parsed.dedupKeep ?? s.dedupKeep,
      dedupLatestColumnId: parsed.dedupLatestColumnId ?? s.dedupLatestColumnId,
      fuzzyThreshold: parsed.fuzzyThreshold ?? s.fuzzyThreshold,
    });
    await applyPipeline(get, set);
  },

  exportBundle: (kind) => {
    const s = get();
    if (!s.cleaned || !s.filename) return false;
    const overCap = s.cleaned.rows.length > FREE_EXPORT_ROW_CAP && s.plan !== "pro";
    if (overCap && (kind === "csv" || kind === "xlsx")) {
      set({ upgradeOpen: true });
      return false;
    }
    const cap = s.plan === "pro" ? undefined : Math.min(s.cleaned.rows.length, FREE_EXPORT_ROW_CAP);
    const stem = stemFilename(s.filename);
    const saved = currentSavedRecipe(s);
    if (kind === "csv" || kind === "all") {
      downloadText(`${stem}.cleaned.csv`, gridToCsv(s.cleaned, cap), "text/csv");
    }
    if (kind === "xlsx" || kind === "all") {
      void downloadXlsx(`${stem}.cleaned.xlsx`, s.cleaned, cap);
    }
    if (kind === "recipe" || kind === "all") {
      downloadText(`${stem}.cleanmysheet.json`, recipeToJson(saved), "application/json");
    }
    if (kind === "report" || kind === "all") {
      const appliedIds = new Set(s.recipe.filter((x) => x.enabled).map((x) => x.type));
      const reportInput = {
        filename: s.filename,
        presetName: s.preset,
        stats: s.stats,
        lockedColumns: s.original
          ? s.locks.map((id) => s.original!.columns.find((c) => c.id === id)?.name ?? id)
          : [],
        enabledOps: s.recipe.filter((x) => x.enabled).map((x) => x.type),
        plan: s.plan,
        rowCapApplied: cap && s.cleaned.rows.length > cap ? cap : null,
        scan: s.scan,
        appliedLabels: s.scan?.issues
          .filter((i) => i.presetId && appliedIds.has(i.type as typeof s.recipe[number]["type"]))
          .map((i) => `${i.label} (${i.count.toLocaleString()})`),
        reviewLabels: s.scan?.issues
          .filter((i) => i.bucket === "review" && !s.issueSelected[i.id])
          .map((i) => `${i.label} (${i.count.toLocaleString()})`),
        leaveLabels: s.scan?.issues
          .filter((i) => i.bucket === "leave")
          .map((i) => i.label),
      };
      downloadText(`${stem}.cleanmysheet-report.html`, qualityReportHtml(reportInput), "text/html");
      if (kind === "all") {
        downloadText(`${stem}.cleanmysheet-report.md`, qualityReportMarkdown(reportInput), "text/markdown");
      }
    }
    if (s.original) {
      rememberRecipe(headerFingerprint(s.original.columns.map((c) => c.name)), saved.name, saved);
    }
    return true;
  },

  setPendingShareRecipe: (text) => set({ pendingShareRecipe: text }),

  consumeShareRecipe: async () => {
    const s = get();
    if (!s.pendingShareRecipe || !s.original) return;
    const text = s.pendingShareRecipe;
    set({ pendingShareRecipe: null });
    await get().importRecipeText(text);
  },

  copyShareLink: async () => {
    const s = get();
    if (!s.cleaned || !s.filename || typeof window === "undefined") return false;
    const saved = currentSavedRecipe(s);
    const encoded = encodeShareRecipe(saved);
    if (!encoded) return false;
    const params = new URLSearchParams();
    if (s.intentPack) params.set("pack", s.intentPack);
    if (s.intentOp) params.set("op", s.intentOp);
    const query = params.toString();
    const url = `${window.location.origin}/clean${query ? `?${query}` : ""}#r=${encoded}`;
    try {
      await navigator.clipboard.writeText(url);
      return true;
    } catch {
      return false;
    }
  },
}));

function currentSavedRecipe(s: SessionState): SavedRecipe {
  const names = s.original?.columns.map((c) => c.name) ?? [];
  return {
    version: 2,
    name: s.preset,
    steps: s.recipe,
    locks: s.locks,
    dateFormat: s.dateFormat,
    dedupKeyColumnIds: s.dedupKeyColumnIds,
    headerFingerprint: headerFingerprint(names),
    emptyTokens: s.emptyTokens,
    dedupKeep: s.dedupKeep,
    dedupLatestColumnId: s.dedupLatestColumnId,
    fuzzyThreshold: s.fuzzyThreshold,
  };
}

function pickTableSheet(sheets: SheetData[]): SheetData {
  return sheets.reduce((best, sheet) => {
    const score = sheet.grid.rows.length * Math.max(1, sheet.grid.columns.length);
    const bestScore = best.grid.rows.length * Math.max(1, best.grid.columns.length);
    return score > bestScore ? sheet : best;
  });
}

async function ingestWorkbook(
  wb: { filename: string; sheets: SheetData[] },
  set: (p: Partial<SessionState>) => void,
  get: () => SessionState & SessionActions,
  opts: { recipeText: string | null; forcePreset: PresetId | null }
) {
  if (!wb.sheets.length) throw new Error("Couldn’t read this file. Try CSV, or an unlocked .xlsx — password-protected and HTML-saved Excel files won’t open.");
  const first = pickTableSheet(wb.sheets);
  const fp = headerFingerprint(first.grid.columns.map((c) => c.name));
  const recalled = recallRecipe(fp);
  const closest = recalled ? null : recallClosestRecipe(first.grid.columns.map((c) => c.name));
  let importedRecipe = false;
  let imported: Partial<SessionState> = {};
  let droppedOffer: SessionState["recipeOffer"] = null;
  if (opts.recipeText) {
    try {
      const parsed = parseRecipeJson(opts.recipeText);
      const names = recipeHeaderNames(parsed);
      const current = first.grid.columns.map((c) => c.name);
      const match = names.length ? matchRecipeHeaders(names, current) : { matched: 0, total: 0 };
      if (names.length && match.matched < match.total) {
        droppedOffer = { name: parsed.name, recipe: parsed, matched: match.matched, total: match.total };
      } else {
        importedRecipe = true;
        imported = {
          recipe: normalizeImportedSteps(parsed.steps),
          locks: parsed.locks ?? autoLocks(first.grid),
          dateFormat: parsed.dateFormat || DATE_OUTPUT_FORMAT,
          dedupKeyColumnIds: parsed.dedupKeyColumnIds,
          ...(parsed.emptyTokens ? { emptyTokens: parsed.emptyTokens } : {}),
          ...(parsed.dedupKeep ? { dedupKeep: parsed.dedupKeep } : {}),
          ...(parsed.dedupLatestColumnId ? { dedupLatestColumnId: parsed.dedupLatestColumnId } : {}),
          ...(parsed.fuzzyThreshold ? { fuzzyThreshold: parsed.fuzzyThreshold } : {}),
        };
      }
    } catch {
      importedRecipe = false;
    }
  }
  const recipeOffer =
    droppedOffer ??
    (importedRecipe || recalled ? null : closest);
  const recipeColumnMap = recipeOffer
    ? defaultColumnMap(recipeHeaderNames(recipeOffer.recipe), first.grid.columns.map((c) => c.name))
    : {};
  set({
    filename: wb.filename,
    sheets: wb.sheets,
    activeSheet: first.name,
    original: first.grid,
    fuzzyAccepted: {},
    history: [],
    future: [],
    lastApply: null,
    recall: importedRecipe || droppedOffer ? null : recalled,
    recipeOffer: importedRecipe ? null : recipeOffer,
    recipeColumnMap,
    view: "diff",
    ...imported,
  });
  await bootstrapGrid(first.grid, get, set, opts.forcePreset, importedRecipe);
}

async function bootstrapGrid(
  grid: Grid,
  get: () => SessionState & SessionActions,
  set: (p: Partial<SessionState>) => void,
  forcePreset: PresetId | null,
  importedRecipe = false
) {
  const rawScan = scanGrid(grid, {
    fuzzyThreshold: get().fuzzyThreshold,
    fuzzyKeyIds: get().fuzzyKeyColumnIds,
  });
  const scan = await classifyAmbiguous(rawScan, get().strictMode);
  const pack = isIntentPack(forcePreset) ? forcePreset : get().intentPack;
  const op = get().intentOp;
  const preset = pack ?? scan.suggestedPreset;
  set({
    scan,
    preset: importedRecipe ? get().preset : preset,
    locks: get().locks.length ? get().locks : autoLocks(grid),
    issueSelected: defaultIssueSelected(scan.issues, pack, op),
    recipe: importedRecipe ? get().recipe : [],
  });
  await applyPipeline(get, set);
}

export function useCanUndo() {
  return useSession((s) => s.history.length > 0);
}

export function useCanRedo() {
  return useSession((s) => s.future.length > 0);
}
