import { WORKER_ROW_THRESHOLD } from "@/lib/constants";
import { runPipeline } from "@/lib/clean/pipeline";
import type { WorkerInput } from "@/lib/clean/pipeline.worker";
import type { PipelineResult } from "@/lib/types";

export async function runPipelineAsync(input: WorkerInput): Promise<PipelineResult> {
  if (typeof window === "undefined" || input.original.rows.length < WORKER_ROW_THRESHOLD) {
    return runPipeline(input);
  }

  try {
    const worker = new Worker(new URL("./pipeline.worker.ts", import.meta.url), {
      type: "module",
    });
    return await new Promise<PipelineResult>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        worker.terminate();
        reject(new Error("Worker timeout"));
      }, input.original.rows.length > 40_000 ? 180_000 : 90_000);
      worker.onmessage = (event: MessageEvent<{ ok: boolean; result?: PipelineResult; error?: string }>) => {
        window.clearTimeout(timer);
        worker.terminate();
        if (event.data.ok && event.data.result) resolve(event.data.result);
        else reject(new Error(event.data.error ?? "Worker failed"));
      };
      worker.onerror = (err) => {
        window.clearTimeout(timer);
        worker.terminate();
        reject(err);
      };
      worker.postMessage(input);
    });
  } catch {
    return runPipeline(input);
  }
}
