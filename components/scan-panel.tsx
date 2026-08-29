"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { OP_TO_ISSUE, packLabel } from "@/lib/intent";
import { useSession } from "@/lib/store";
import type { ScanBucket, ScanIssue } from "@/lib/types";
import { FixPanel } from "@/components/fix-panel";

const BUCKETS: { id: ScanBucket; title: string }[] = [
  { id: "safe", title: "Safe to apply" },
  { id: "review", title: "Review" },
  { id: "leave", title: "Leave alone" },
];

export function ScanPanel() {
  const scan = useSession((s) => s.scan);
  const original = useSession((s) => s.original);
  const issueSelected = useSession((s) => s.issueSelected);
  const toggleIssue = useSession((s) => s.toggleIssue);
  const applySelected = useSession((s) => s.applySelected);
  const setIssueDrawer = useSession((s) => s.setIssueDrawer);
  const processing = useSession((s) => s.processing);
  const lastApply = useSession((s) => s.lastApply);
  const undo = useSession((s) => s.undo);
  const undoAll = useSession((s) => s.undoAll);
  const redo = useSession((s) => s.redo);
  const canUndo = useSession((s) => s.history.length > 0);
  const canRedo = useSession((s) => s.future.length > 0);
  const intentPack = useSession((s) => s.intentPack);
  const intentOp = useSession((s) => s.intentOp);
  const recipe = useSession((s) => s.recipe);
  const [openExamples, setOpenExamples] = useState<Record<string, boolean>>({});

  const selectedCount = useMemo(
    () => scan?.issues.filter((issue) => issue.presetId && issueSelected[issue.id]).length ?? 0,
    [scan, issueSelected],
  );

  const highlightId = intentOp ? OP_TO_ISSUE[intentOp] : null;

  useEffect(() => {
    if (!highlightId || !scan) return;
    document.getElementById(`issue-${highlightId}`)?.scrollIntoView({ block: "nearest" });
  }, [highlightId, scan]);

  if (!original || !scan) return null;

  const grouped = BUCKETS.map((bucket) => ({
    ...bucket,
    issues: scan.issues.filter((issue) => issue.bucket === bucket.id),
  })).filter((g) => g.issues.length);

  async function apply() {
    const result = await applySelected();
    const summary = useSession.getState().lastApply;
    if (result === "already") {
      toast.message("Those steps are already in the recipe");
      return;
    }
    if (result === "applied" && summary) {
      toast.success(
        `Applied ${summary.steps} step${summary.steps === 1 ? "" : "s"} · ${summary.cells.toLocaleString()} cells` +
          (summary.removed ? ` · ${summary.removed.toLocaleString()} rows removed` : ""),
      );
      if (summary.skipped?.length) {
        toast.message(
          `Skipped ${summary.skipped.length} step${summary.skipped.length === 1 ? "" : "s"} that would change 0 cells`,
        );
      }
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <section>
        <p className="text-sm font-medium">
          {original.rows.length.toLocaleString()} rows · {original.columns.length} columns
        </p>
        <p className="text-xs text-muted-foreground">
          Found {scan.issues.filter((i) => i.bucket !== "leave").length} issues
          {intentPack ? ` · ${packLabel(intentPack)} defaults` : ""}
        </p>
      </section>

      {grouped.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No structural issues. You can still run any fix below.
        </p>
      ) : (
        grouped.map((group) => (
          <section key={group.id}>
            <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {group.title} ({group.issues.length})
            </h2>
            <ul className="flex flex-col gap-1.5">
              {group.issues.map((issue) => (
                <IssueRow
                  key={issue.id}
                  issue={issue}
                  selected={Boolean(issueSelected[issue.id])}
                  highlight={issue.id === highlightId}
                  examplesOpen={Boolean(openExamples[issue.id])}
                  disableToggle={group.id === "leave" || !issue.presetId}
                  onToggle={(on) => toggleIssue(issue.id, on)}
                  onExamples={() =>
                    setOpenExamples((prev) => ({ ...prev, [issue.id]: !prev[issue.id] }))
                  }
                  onConfigure={() => setIssueDrawer(issue.id)}
                />
              ))}
            </ul>
          </section>
        ))
      )}

      <Button
        className="h-10 w-full md:h-8"
        disabled={processing || selectedCount === 0}
        onClick={() => void apply()}
      >
        {selectedCount === 0
          ? "Select steps to apply"
          : `Apply ${selectedCount} selected step${selectedCount === 1 ? "" : "s"}`}
      </Button>

      {lastApply || canUndo || canRedo ? (
        <p className="text-[11px] text-muted-foreground">
          {lastApply ? (
            <>
              Applied {lastApply.steps} steps · {lastApply.cells.toLocaleString()} cells
              {lastApply.removed ? ` · ${lastApply.removed.toLocaleString()} rows` : ""}.{" "}
            </>
          ) : null}
          {canUndo ? (
            <>
              <button type="button" className="underline-offset-2 hover:underline" onClick={() => void undo()}>
                Undo last
              </button>
              {" · "}
            </>
          ) : null}
          {canRedo ? (
            <>
              <button type="button" className="underline-offset-2 hover:underline" onClick={() => void redo()}>
                Redo
              </button>
              {canUndo ? " · " : null}
            </>
          ) : null}
          {canUndo ? (
            <button type="button" className="underline-offset-2 hover:underline" onClick={() => void undoAll()}>
              Undo all
            </button>
          ) : null}
        </p>
      ) : null}

      {recipe.length > 0 ? (
        <p className="text-[11px] text-muted-foreground">
          {recipe.filter((s) => s.enabled).length} steps in the recipe
        </p>
      ) : null}

      <FixPanel />
    </div>
  );
}

function IssueRow({
  issue,
  selected,
  highlight,
  examplesOpen,
  disableToggle,
  onToggle,
  onExamples,
  onConfigure,
}: {
  issue: ScanIssue;
  selected: boolean;
  highlight: boolean;
  examplesOpen: boolean;
  disableToggle: boolean;
  onToggle: (on: boolean) => void;
  onExamples: () => void;
  onConfigure: () => void;
}) {
  return (
    <li
      id={`issue-${issue.id}`}
      className={
        highlight
          ? "rounded-md bg-background px-1 py-1.5 ring-1 ring-primary/40"
          : "rounded-md px-1 py-1.5"
      }
    >
      <div className="flex items-start gap-2">
        {!disableToggle ? (
          <Checkbox
            className="mt-0.5"
            checked={selected}
            onCheckedChange={(v) => onToggle(Boolean(v))}
            aria-label={`Select ${issue.label}`}
          />
        ) : (
          <span className="mt-0.5 size-4 shrink-0" />
        )}
        <button
          type="button"
          className="min-w-0 flex-1 text-left"
          onClick={onConfigure}
          aria-label={`Configure ${issue.label}`}
        >
          <span className="block text-sm leading-tight underline-offset-2 hover:underline">
            {issue.label}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {issue.confidence === "needs_you" ? "Needs you" : "High"}
          </span>
        </button>
        <Badge variant="secondary">{issue.count.toLocaleString()}</Badge>
      </div>
      {issue.examples.length > 0 ? (
        <div className="mt-1 pl-6">
          <button
            type="button"
            className="text-[11px] text-muted-foreground underline-offset-2 hover:underline"
            onClick={onExamples}
            aria-expanded={examplesOpen}
          >
            {examplesOpen ? "Hide examples" : "Show 3 examples"}
          </button>
          {examplesOpen ? (
            <ul className="mt-1 space-y-0.5 text-[11px] text-muted-foreground">
              {issue.examples.map((ex) => (
                <li key={ex} className="truncate">
                  {ex}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
