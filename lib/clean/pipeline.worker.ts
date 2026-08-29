/// <reference lib="webworker" />

import { runPipeline } from "@/lib/clean/pipeline";
import type { DedupKeep, Grid, RecipeStep } from "@/lib/types";

export type WorkerInput = {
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
};

self.onmessage = (event: MessageEvent<WorkerInput>) => {
  try {
    const result = runPipeline(event.data);
    self.postMessage({ ok: true, result });
  } catch (error) {
    self.postMessage({
      ok: false,
      error: error instanceof Error ? error.message : "Pipeline failed",
    });
  }
};
