import { create } from "zustand";
import {
  DATE_OUTPUT_FORMAT,
  DEFAULT_RECIPE,
  FREE_EXPORT_ROW_CAP,
  SAMPLE_PATH,
  STRICT_STORAGE_KEY,
} from "@/lib/constants";
import { changeKey } from "@/lib/grid";
import { isIdHeader, isSsnHeader } from "@/lib/clean/values";
import { appendPreset, normalizeImportedSteps, pendingPresetIds, recipeFromPresetIds } from "@/lib/clean/catalog";
import { recommendPresetIds } from "@/lib/clean/recommend";
import { runPipelineAsync } from "@/lib/clean/run-pipeline";
import { scanGrid } from "@/lib/detect/columns";
import { parseCsvText, parseFile, isRecipeFile } from "@/lib/parse/file";
import {
  downloadText,
  gridToCsv,
  parseRecipeJson,
  qualityReportMarkdown,
  recipeToJson,
  stemFilename,
} from "@/lib/export";
import { headerFingerprint, recallRecipe, rememberRecipe } from "@/lib/fingerprint";
import type {
  CellChange,
  CellValue,
  FuzzyPair,
  Grid,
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

type Snapshot = {
  recipe: RecipeStep[];
  locks: string[];
  fuzzyAccepted: Record<string, boolean>;
  preset: PresetId;
};

type ChangeInfo = {
  reasons: string[];
  before: CellValue;
  after: CellValue;
};

type UserInfo = {
  id: string;
  email: string;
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
  recall: { name: string; recipe: SavedRecipe } | null;
  dateFormat: string;
  dedupKeyColumnIds: string[] | null;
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
  loadFiles: (files: File[]) => Promise<void>;
  loadSample: () => Promise<void>;
  setSheet: (name: string) => Promise<void>;
  setStepEnabled: (id: RecipeStep["id"], enabled: boolean) => Promise<void>;
  removeStep: (id: RecipeStep["id"]) => Promise<void>;
  applyPreset: (preset: PresetId) => Promise<"applied" | "already" | "none">;
  applyRecommended: () => Promise<"applied" | "already" | "none">;
  toggleLock: (columnId: string) => Promise<void>;
  setFuzzyAccepted: (pairId: string, accepted: boolean) => Promise<void>;
  undo: () => Promise<void>;
  dismissRecall: () => void;
  applyRecall: () => Promise<void>;
  importRecipeText: (text: string) => Promise<void>;
  exportBundle: (kind: "csv" | "recipe" | "report" | "all") => boolean;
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
  recall: null,
  dateFormat: DATE_OUTPUT_FORMAT,
  dedupKeyColumnIds: null,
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
  };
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

  setStrictMode: (strictMode) => {
    localStorage.setItem(STRICT_STORAGE_KEY, strictMode ? "1" : "0");
    set({ strictMode });
  },

  reset: () => set({ ...initial, strictMode: get().strictMode, user: get().user, plan: get().plan }),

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
      await ingestWorkbook(wb, set, get, { recipeText, forcePreset: null });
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
      await ingestWorkbook(wb, set, get, { recipeText: null, forcePreset: null });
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
    set({ activeSheet: name, original: sheet.grid, fuzzyAccepted: {}, history: [] });
    await bootstrapGrid(sheet.grid, get, set, null);
  },

  setStepEnabled: async (id, enabled) => {
    const s = get();
    set({ history: [...s.history, snapshotOf(s)].slice(-40) });
    set({
      recipe: s.recipe.map((step) => (step.id === id ? { ...step, enabled } : step)),
    });
    await applyPipeline(get, set);
  },

  applyPreset: async (preset) => {
    const s = get();
    if (!s.original) return "none";
    const next = appendPreset(s.recipe, preset);
    set({ view: "diff" });
    if (next.length === s.recipe.length) return "already";
    set({ history: [...s.history, snapshotOf(s)].slice(-40), preset, recipe: next });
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
    set({ history: [...s.history, snapshotOf(s)].slice(-40), recipe });
    await applyPipeline(get, set);
    return "applied";
  },

  removeStep: async (id) => {
    const s = get();
    set({ history: [...s.history, snapshotOf(s)].slice(-40) });
    set({ recipe: s.recipe.filter((step) => step.id !== id) });
    await applyPipeline(get, set);
  },

  toggleLock: async (columnId) => {
    const s = get();
    set({ history: [...s.history, snapshotOf(s)].slice(-40) });
    const locks = s.locks.includes(columnId)
      ? s.locks.filter((id) => id !== columnId)
      : [...s.locks, columnId];
    set({ locks });
    await applyPipeline(get, set);
  },

  setFuzzyAccepted: async (pairId, accepted) => {
    const s = get();
    set({ history: [...s.history, snapshotOf(s)].slice(-40) });
    set({ fuzzyAccepted: { ...s.fuzzyAccepted, [pairId]: accepted } });
    await applyPipeline(get, set);
  },

  undo: async () => {
    const s = get();
    const prev = s.history[s.history.length - 1];
    if (!prev) return;
    set({
      history: s.history.slice(0, -1),
      recipe: prev.recipe,
      locks: prev.locks,
      fuzzyAccepted: prev.fuzzyAccepted,
      preset: prev.preset,
    });
    await applyPipeline(get, set);
  },

  dismissRecall: () => set({ recall: null }),

  applyRecall: async () => {
    const recall = get().recall;
    if (!recall) return;
    const s = get();
    set({ history: [...s.history, snapshotOf(s)].slice(-40), recall: null });
    set({
      recipe: normalizeImportedSteps(recall.recipe.steps),
      locks: recall.recipe.locks,
      dateFormat: recall.recipe.dateFormat || DATE_OUTPUT_FORMAT,
      dedupKeyColumnIds: recall.recipe.dedupKeyColumnIds,
      preset: "suggested",
    });
    await applyPipeline(get, set);
  },

  importRecipeText: async (text) => {
    const parsed = parseRecipeJson(text);
    const s = get();
    set({ history: [...s.history, snapshotOf(s)].slice(-40) });
    set({
      recipe: normalizeImportedSteps(parsed.steps),
      locks: parsed.locks ?? [],
      dateFormat: parsed.dateFormat || DATE_OUTPUT_FORMAT,
      dedupKeyColumnIds: parsed.dedupKeyColumnIds,
    });
    await applyPipeline(get, set);
  },

  exportBundle: (kind) => {
    const s = get();
    if (!s.cleaned || !s.filename) return false;
    const overCap = s.cleaned.rows.length > FREE_EXPORT_ROW_CAP && s.plan !== "pro";
    if (overCap && kind === "csv") {
      set({ upgradeOpen: true });
      return false;
    }
    const cap = s.plan === "pro" ? undefined : Math.min(s.cleaned.rows.length, FREE_EXPORT_ROW_CAP);
    const stem = stemFilename(s.filename);
    const saved = currentSavedRecipe(s);
    if (kind === "csv" || kind === "all") {
      downloadText(`${stem}.cleaned.csv`, gridToCsv(s.cleaned, cap), "text/csv");
    }
    if (kind === "recipe" || kind === "all") {
      downloadText(`${stem}.cleanmysheet.json`, recipeToJson(saved), "application/json");
    }
    if (kind === "report" || kind === "all") {
      const report = qualityReportMarkdown({
        filename: s.filename,
        presetName: s.preset,
        stats: s.stats,
        lockedColumns: s.original
          ? s.locks.map((id) => s.original!.columns.find((c) => c.id === id)?.name ?? id)
          : [],
        enabledOps: s.recipe.filter((x) => x.enabled).map((x) => x.type),
        plan: s.plan,
        rowCapApplied: cap && s.cleaned.rows.length > cap ? cap : null,
      });
      downloadText(`${stem}.cleanmysheet-report.md`, report, "text/markdown");
    }
    if (s.original) {
      rememberRecipe(headerFingerprint(s.original.columns.map((c) => c.name)), saved.name, saved);
    }
    return true;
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
  };
}

async function ingestWorkbook(
  wb: { filename: string; sheets: SheetData[] },
  set: (p: Partial<SessionState>) => void,
  get: () => SessionState & SessionActions,
  opts: { recipeText: string | null; forcePreset: PresetId | null }
) {
  const first = wb.sheets[0];
  const fp = headerFingerprint(first.grid.columns.map((c) => c.name));
  const recalled = recallRecipe(fp);
  let importedRecipe = false;
  let imported: Partial<SessionState> = {};
  if (opts.recipeText) {
    try {
      const parsed = parseRecipeJson(opts.recipeText);
      importedRecipe = true;
      imported = {
        recipe: normalizeImportedSteps(parsed.steps),
        locks: parsed.locks ?? autoLocks(first.grid),
        dateFormat: parsed.dateFormat || DATE_OUTPUT_FORMAT,
        dedupKeyColumnIds: parsed.dedupKeyColumnIds,
      };
    } catch {
      importedRecipe = false;
    }
  }
  set({
    filename: wb.filename,
    sheets: wb.sheets,
    activeSheet: first.name,
    original: first.grid,
    fuzzyAccepted: {},
    history: [],
    recall: importedRecipe ? null : recalled,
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
  const rawScan = scanGrid(grid);
  const scan = await classifyAmbiguous(rawScan, get().strictMode);
  const preset = forcePreset ?? scan.suggestedPreset;
  set({
    scan,
    preset: importedRecipe ? get().preset : preset,
    locks: get().locks.length ? get().locks : autoLocks(grid),
    recipe: importedRecipe
      ? get().recipe
      : forcePreset
        ? recipeFromPresetIds([forcePreset])
        : [],
  });
  await applyPipeline(get, set);
}

export function useCanUndo() {
  return useSession((s) => s.history.length > 0);
}
