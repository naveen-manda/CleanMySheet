"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Download,
  Lock,
  LockOpen,
  MoreHorizontal,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Undo2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DataGrid } from "@/components/data-grid";
import { FileDropzone } from "@/components/file-dropzone";
import { FuzzySheet } from "@/components/fuzzy-sheet";
import { CloudRecipes } from "@/components/cloud-recipes";
import { SiteHeader } from "@/components/site-header";
import { OP_LABELS, FREE_EXPORT_ROW_CAP, PRO_PRICE_LABEL } from "@/lib/constants";
import { applyFixWithToast, FixPanel } from "@/components/fix-panel";
import { AdSlot } from "@/components/ad-slot";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { useSession, type GridView } from "@/lib/store";
import { pendingPresetIds } from "@/lib/clean/catalog";
import { recommendPresetIds } from "@/lib/clean/recommend";

export function Workspace() {
  const original = useSession((s) => s.original);
  const filename = useSession((s) => s.filename);
  const hydrateStrict = useSession((s) => s.hydrateStrict);
  const setUser = useSession((s) => s.setUser);
  const undo = useSession((s) => s.undo);
  const error = useSession((s) => s.error);
  const [fixesOpen, setFixesOpen] = useState(false);

  useEffect(() => {
    hydrateStrict();
    void hydrateUser(setUser);
  }, [hydrateStrict, setUser]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        void undo();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo]);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SiteHeader compact />
      <Toolbar />
      {original ? (
        <>
          <div className="flex min-h-0 flex-1">
            <aside className="hidden min-h-0 w-[280px] shrink-0 flex-col border-r bg-muted/20 lg:flex lg:w-[320px]">
              <SidebarBody />
            </aside>
            <main className="flex min-w-0 flex-1 flex-col">
              <RecallBanner />
              <ViewTabs />
              <DataGrid />
            </main>
          </div>
          <MobileActionBar onOpenFixes={() => setFixesOpen(true)} />
          <Sheet open={fixesOpen} onOpenChange={setFixesOpen}>
            <SheetContent
              side="bottom"
              className="max-h-[min(90dvh,40rem)] gap-0 p-0 lg:hidden"
            >
              <SheetHeader className="border-b">
                <SheetTitle>Fixes</SheetTitle>
              </SheetHeader>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                <SidebarBody />
              </div>
            </SheetContent>
          </Sheet>
        </>
      ) : (
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-8 sm:p-6">
          <h1 className="mb-2 text-xl font-semibold tracking-tight">Clean a spreadsheet</h1>
          <p className="mb-6 text-sm text-muted-foreground">
            Choose a CSV or Excel file. We’ll scan it and suggest fixes — nothing changes until you
            click Apply. Preview is unlimited; free export is {FREE_EXPORT_ROW_CAP} rows.
          </p>
          <FileDropzone />
        </div>
      )}
      <FuzzySheet />
      {filename ? <span className="sr-only">{filename}</span> : null}
    </div>
  );
}

async function hydrateUser(setUser: (u: { id: string; email: string } | null, plan: "free" | "pro") => void) {
  const supabase = createSupabaseBrowser();
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user?.email) {
      const me = await fetch("/api/me").then((r) => r.json()).catch(() => null);
      setUser({ id: data.user.id, email: data.user.email }, me?.plan === "pro" ? "pro" : "free");
      return;
    }
  }
  const me = await fetch("/api/me").then((r) => r.json()).catch(() => null);
  if (me?.user) setUser(me.user, me.plan === "pro" ? "pro" : "free");
}

function Toolbar() {
  const filename = useSession((s) => s.filename);
  const sheets = useSession((s) => s.sheets);
  const activeSheet = useSession((s) => s.activeSheet);
  const setSheet = useSession((s) => s.setSheet);
  const strictMode = useSession((s) => s.strictMode);
  const setStrictMode = useSession((s) => s.setStrictMode);
  const undo = useSession((s) => s.undo);
  const canUndo = useSession((s) => s.history.length > 0);
  const processing = useSession((s) => s.processing);
  const stats = useSession((s) => s.stats);
  const changeMap = useSession((s) => s.changeMap);
  const recipe = useSession((s) => s.recipe);
  const exportBundle = useSession((s) => s.exportBundle);
  const plan = useSession((s) => s.plan);
  const recipeInput = useRef<HTMLInputElement>(null);
  const importRecipeText = useSession((s) => s.importRecipeText);

  return (
    <div className="flex flex-col gap-2 border-b px-3 py-2 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{filename ?? "No file"}</p>
        {stats.rowsIn > 0 && (
          <p className="truncate text-xs text-muted-foreground">
            {stats.rowsIn.toLocaleString()} → {stats.rowsOut.toLocaleString()} rows
            {Object.keys(changeMap).length
              ? ` · ${Object.keys(changeMap).length.toLocaleString()} cells`
              : recipe.length
                ? " · no cell changes"
                : " · no fixes yet"}
            {processing ? " · updating…" : ""}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {sheets.length > 1 && (
          <select
            className="h-9 min-w-0 max-w-[40vw] rounded-lg border bg-background px-2 text-sm sm:h-8"
            value={activeSheet ?? ""}
            onChange={(e) => void setSheet(e.target.value)}
            aria-label="Sheet"
          >
            {sheets.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        )}
        <div className="flex h-9 items-center gap-2 rounded-lg border px-2 sm:h-8">
          <ShieldCheck className="size-3.5 text-muted-foreground" />
          <Label htmlFor="strict" className="text-xs">
            Strict
          </Label>
          <Switch id="strict" checked={strictMode} onCheckedChange={setStrictMode} size="sm" />
        </div>
        <Button variant="outline" size="sm" className="h-9 sm:h-7" disabled={!canUndo} onClick={() => void undo()}>
          <Undo2 />
          Undo
        </Button>
        <input
          ref={recipeInput}
          type="file"
          accept=".json,.cleanmysheet.json,.cleanmydata.json"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            await importRecipeText(await file.text());
            e.target.value = "";
          }}
        />
        <div className="hidden items-center gap-1.5 lg:flex">
          <Button variant="ghost" size="sm" onClick={() => recipeInput.current?.click()}>
            Load recipe
          </Button>
          <Button variant="outline" size="sm" onClick={() => exportBundle("recipe")}>
            Recipe JSON
          </Button>
          <Button variant="outline" size="sm" onClick={() => exportBundle("report")}>
            Quality report
          </Button>
          {filename ? <AdSlot /> : null}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger
            nativeButton={false}
            render={<Button variant="ghost" size="sm" className="h-9 lg:hidden sm:h-7" />}
          >
            <MoreHorizontal />
            <span className="sr-only">More actions</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44">
            <DropdownMenuItem onClick={() => recipeInput.current?.click()}>Load recipe</DropdownMenuItem>
            <DropdownMenuItem onClick={() => exportBundle("recipe")}>Recipe JSON</DropdownMenuItem>
            <DropdownMenuItem onClick={() => exportBundle("report")}>Quality report</DropdownMenuItem>
            {plan !== "pro" && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => useSession.getState().setUpgradeOpen(true)}>
                  Pro · {PRO_PRICE_LABEL}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button size="sm" className="hidden h-9 sm:inline-flex sm:h-7" onClick={() => exportBundle("csv")}>
          <Download />
          {plan === "pro" ? "Download" : `Download (${FREE_EXPORT_ROW_CAP})`}
        </Button>
      </div>
    </div>
  );
}

function MobileActionBar({ onOpenFixes }: { onOpenFixes: () => void }) {
  const scan = useSession((s) => s.scan);
  const recipe = useSession((s) => s.recipe);
  const applyRecommended = useSession((s) => s.applyRecommended);
  const processing = useSession((s) => s.processing);
  const exportBundle = useSession((s) => s.exportBundle);
  const plan = useSession((s) => s.plan);
  const pending = pendingPresetIds(recipe, recommendPresetIds(scan)).length;

  return (
    <div className="flex shrink-0 items-center gap-2 border-t bg-background px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden">
      <Button variant="outline" className="h-11 flex-1" onClick={onOpenFixes}>
        <SlidersHorizontal />
        Fixes
      </Button>
      {pending > 0 && (
        <Button
          className="h-11 flex-1"
          disabled={processing}
          onClick={() =>
            void applyFixWithToast(
              applyRecommended,
              `${pending} suggested fix${pending === 1 ? "" : "es"}`,
            )
          }
        >
          Apply all
        </Button>
      )}
      <Button
        variant={pending > 0 ? "outline" : "default"}
        className="h-11 flex-1"
        onClick={() => exportBundle("csv")}
      >
        <Download />
        {plan === "pro" ? "CSV" : "CSV"}
      </Button>
    </div>
  );
}

function SidebarBody() {
  const scan = useSession((s) => s.scan);
  const recipe = useSession((s) => s.recipe);
  const setStepEnabled = useSession((s) => s.setStepEnabled);
  const removeStep = useSession((s) => s.removeStep);
  const original = useSession((s) => s.original);
  const locks = useSession((s) => s.locks);
  const toggleLock = useSession((s) => s.toggleLock);
  const fuzzyPairs = useSession((s) => s.fuzzyPairs);
  const setFuzzyOpen = useSession((s) => s.setFuzzyOpen);
  const reset = useSession((s) => s.reset);
  const applyPreset = useSession((s) => s.applyPreset);
  const processing = useSession((s) => s.processing);

  return (
    <ScrollArea className="h-full">
      <div className="flex flex-col gap-4 p-3 pb-6">
        <section>
          <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            What we found
          </h2>
          {scan?.issues.length ? (
            <ul className="flex flex-col gap-1.5">
              {scan.issues.map((issue) => (
                <li key={issue.id}>
                  <button
                    type="button"
                    disabled={processing || !issue.presetId}
                    onClick={() =>
                      issue.presetId
                        ? void applyFixWithToast(() => applyPreset(issue.presetId!), issue.label)
                        : undefined
                    }
                    className="flex min-h-10 w-full items-center justify-between gap-2 rounded-md px-1 py-1.5 text-left text-sm hover:bg-background disabled:cursor-default md:min-h-0"
                  >
                    <span>{issue.label}</span>
                    <Badge variant="secondary">{issue.count}</Badge>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No obvious issues.</p>
          )}
          <p className="mt-2 text-[11px] text-muted-foreground">Tap a finding to apply that fix.</p>
        </section>
        <Separator />
        <FixPanel />
        <Separator />
        <section>
          <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Recipe
          </h2>
          <ul className="flex flex-col gap-2">
            {recipe.length === 0 && (
              <li className="text-sm text-muted-foreground">
                Nothing applied yet. Use Apply all on suggested fixes, or Add next to a fix.
              </li>
            )}
            {recipe.map((step) => (
              <li key={step.id} className="flex min-h-10 items-center gap-2 md:min-h-0">
                <Checkbox
                  checked={step.enabled}
                  onCheckedChange={(v) => void setStepEnabled(step.id, Boolean(v))}
                />
                <span className="flex-1 text-sm leading-tight">{OP_LABELS[step.type]}</span>
                <button
                  type="button"
                  className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-background hover:text-foreground md:size-6"
                  onClick={() => void removeStep(step.id)}
                  aria-label={`Remove ${OP_LABELS[step.type]}`}
                >
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
          {recipe.some((s) => s.type === "dedupFuzzy" && s.enabled) && (
            <Button
              variant="outline"
              size="sm"
              className="mt-2 h-10 w-full md:h-7"
              onClick={() => setFuzzyOpen(true)}
            >
              Review fuzzy pairs ({fuzzyPairs.length})
            </Button>
          )}
        </section>
        <Separator />
        <section>
          <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Column locks
          </h2>
          <p className="mb-1 text-[11px] text-muted-foreground">Locked columns are never rewritten.</p>
          <ul className="flex flex-col gap-1">
            {original?.columns.map((col) => {
              const locked = locks.includes(col.id);
              return (
                <li key={col.id}>
                  <button
                    type="button"
                    onClick={() => void toggleLock(col.id)}
                    className="flex min-h-10 w-full items-center gap-2 rounded-md px-1 py-1 text-left text-sm hover:bg-background md:min-h-0"
                  >
                    {locked ? (
                      <Lock className="size-3.5 text-foreground" />
                    ) : (
                      <LockOpen className="size-3.5 text-muted-foreground" />
                    )}
                    <span className="truncate">{col.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
        <Separator />
        <CloudRecipes />
        <Button variant="ghost" size="sm" className="h-10 md:h-7" onClick={() => reset()}>
          <RotateCcw />
          Start over
        </Button>
      </div>
    </ScrollArea>
  );
}

function ViewTabs() {
  const view = useSession((s) => s.view);
  const setView = useSession((s) => s.setView);
  const changeCount = useSession((s) => Object.keys(s.changeMap).length);
  const removed = useSession((s) => s.removedRowIds.length);
  const tabs: { id: GridView; label: string; short: string }[] = [
    { id: "original", label: "Original", short: "Orig" },
    { id: "cleaned", label: "Cleaned", short: "Clean" },
    { id: "diff", label: changeCount ? `Diff (${changeCount})` : "Diff", short: changeCount ? `Diff ${changeCount}` : "Diff" },
  ];
  return (
    <div className="flex flex-col border-b">
      <div className="flex items-center gap-1 px-2 py-1.5 sm:px-3 sm:py-2">
        {tabs.map((t) => (
          <Button
            key={t.id}
            size="sm"
            className="h-9 flex-1 sm:h-7 sm:flex-none"
            variant={view === t.id ? "default" : "ghost"}
            onClick={() => setView(t.id)}
          >
            <span className="sm:hidden">{t.short}</span>
            <span className="hidden sm:inline">{t.label}</span>
          </Button>
        ))}
      </div>
      <p className="px-3 pb-2 text-[11px] text-muted-foreground">
        {view === "original" &&
          (removed
            ? `Uploaded file. ${removed.toLocaleString()} duplicate/removed rows are struck through.`
            : "Uploaded file. Nothing cleaned yet in this tab.")}
        {view === "cleaned" && "Final output you’ll download. Open Diff to see each edit."}
        {view === "diff" &&
          (changeCount
            ? `${changeCount.toLocaleString()} cells edited — old value is struck, new value underneath. Tap a terracotta cell for the reason.`
            : "No cell edits yet. Apply a suggested fix, then this tab lights up.")}
      </p>
    </div>
  );
}

function RecallBanner() {
  const recall = useSession((s) => s.recall);
  const applyRecall = useSession((s) => s.applyRecall);
  const dismissRecall = useSession((s) => s.dismissRecall);
  if (!recall) return null;
  return (
    <div className="flex flex-col gap-2 border-b bg-muted/40 px-3 py-2 text-sm sm:flex-row sm:items-center sm:justify-between">
      <p>
        Same columns as last time — apply <span className="font-medium">{recall.name}</span>?
      </p>
      <div className="flex gap-2">
        <Button size="sm" className="h-9 flex-1 sm:h-7 sm:flex-none" onClick={() => void applyRecall()}>
          Apply recipe
        </Button>
        <Button size="sm" variant="ghost" className="h-9 flex-1 sm:h-7 sm:flex-none" onClick={dismissRecall}>
          Dismiss
        </Button>
      </div>
    </div>
  );
}
