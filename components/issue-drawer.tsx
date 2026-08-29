"use client";

import { EMPTY_UNIFIERS, FUZZY_SIMILARITY_THRESHOLD } from "@/lib/constants";
import { cellToString, isBlank } from "@/lib/grid";
import { inferDateOrder, isAmbiguousSlashDate, isDateHeader } from "@/lib/clean/values";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useSession } from "@/lib/store";
import type { DedupKeep } from "@/lib/types";

export function IssueDrawer() {
  const id = useSession((s) => s.issueDrawerId);
  const setIssueDrawer = useSession((s) => s.setIssueDrawer);
  const scan = useSession((s) => s.scan);
  const issue = scan?.issues.find((i) => i.id === id) ?? null;
  const original = useSession((s) => s.original);
  const setFuzzyOpen = useSession((s) => s.setFuzzyOpen);

  return (
    <Sheet open={Boolean(issue)} onOpenChange={(open) => !open && setIssueDrawer(null)}>
      <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{issue?.label ?? "Configure"}</SheetTitle>
          <SheetDescription>
            {issue?.bucket === "leave"
              ? `${issue.count.toLocaleString()} found. These stay unchanged.`
              : `${issue?.count.toLocaleString() ?? 0} found. Changes wait until you apply selected steps.`}
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          {issue?.id === "dupes" && original ? <DupeConfig /> : null}
          {issue?.id === "fuzzy" ? (
            <FuzzyConfig
              onReview={() => {
                setIssueDrawer(null);
                setFuzzyOpen(true);
              }}
            />
          ) : null}
          {issue?.id === "dates" ? <DateConfig /> : null}
          {issue?.id === "phone" ? <PhoneConfig /> : null}
          {issue?.id === "names" ? (
            <p className="text-sm text-muted-foreground">
              Only columns whose header looks like a name are split. Cities and product names stay
              put.
            </p>
          ) : null}
          {issue?.id === "empty" ? <EmptyConfig /> : null}
          {issue && issue.bucket === "leave" ? (
            <p className="text-sm text-muted-foreground">
              Left as-is. These are not applied.
            </p>
          ) : null}
          {issue &&
          issue.bucket !== "leave" &&
          !["dupes", "fuzzy", "dates", "phone", "names", "empty"].includes(issue.id) ? (
            <p className="text-sm text-muted-foreground">
              Check this on the scan list, then Apply selected.
            </p>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function DupeConfig() {
  const original = useSession((s) => s.original);
  const locks = useSession((s) => s.locks);
  const keys = useSession((s) => s.dedupKeyColumnIds);
  const setDedupKeyColumnIds = useSession((s) => s.setDedupKeyColumnIds);
  const keep = useSession((s) => s.dedupKeep);
  const latestCol = useSession((s) => s.dedupLatestColumnId);
  const setDedupKeep = useSession((s) => s.setDedupKeep);
  if (!original) return null;
  const selected = new Set(keys ?? original.columns.filter((c) => !locks.includes(c.id)).map((c) => c.id));
  const dateCols = original.columns.filter((c) => isDateHeader(c.name));

  function toggle(id: string, on: boolean) {
    const next = new Set(selected);
    if (on) next.add(id);
    else next.delete(id);
    void setDedupKeyColumnIds([...next]);
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">Columns that define a duplicate.</p>
      <ul className="flex flex-col gap-1">
        {original.columns.map((col) => (
          <li key={col.id}>
            <label className="flex min-h-10 items-center gap-2 md:min-h-0">
              <Checkbox
                checked={selected.has(col.id)}
                disabled={locks.includes(col.id)}
                onCheckedChange={(v) => toggle(col.id, Boolean(v))}
              />
              <span className="text-sm">{col.name}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">When rows match, keep</p>
      <ul className="flex flex-col gap-1 text-sm">
        {(
          [
            ["first", "First row"],
            ["last", "Last row"],
            ["latest", "Latest date"],
          ] as [DedupKeep, string][]
        ).map(([value, label]) => (
          <li key={value}>
            <label className="flex min-h-10 items-center gap-2 md:min-h-0">
              <input
                type="radio"
                name="dedup-keep"
                checked={keep === value}
                onChange={() =>
                  void setDedupKeep(
                    value,
                    value === "latest" ? latestCol ?? dateCols[0]?.id ?? null : latestCol,
                  )
                }
              />
              {label}
            </label>
          </li>
        ))}
      </ul>
      {keep === "latest" ? (
        <div>
          <Label htmlFor="latest-col">Date column</Label>
          <select
            id="latest-col"
            className="mt-1 h-9 w-full rounded-lg border bg-background px-2 text-sm"
            value={latestCol ?? dateCols[0]?.id ?? ""}
            onChange={(e) => void setDedupKeep("latest", e.target.value || null)}
          >
            {original.columns.map((col) => (
              <option key={col.id} value={col.id}>
                {col.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}
    </div>
  );
}

function FuzzyConfig({ onReview }: { onReview: () => void }) {
  const original = useSession((s) => s.original);
  const locks = useSession((s) => s.locks);
  const keys = useSession((s) => s.fuzzyKeyColumnIds);
  const setFuzzyKeyColumnIds = useSession((s) => s.setFuzzyKeyColumnIds);
  const threshold = useSession((s) => s.fuzzyThreshold);
  const setFuzzyThreshold = useSession((s) => s.setFuzzyThreshold);
  if (!original) return null;
  const selected = new Set(keys ?? original.columns.filter((c) => !locks.includes(c.id)).map((c) => c.id));

  function toggle(id: string, on: boolean) {
    const next = new Set(selected);
    if (on) next.add(id);
    else next.delete(id);
    void setFuzzyKeyColumnIds([...next]);
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Near-duplicates are never auto-deleted. Open the pair list and choose Merge or Keep both.
      </p>
      <Label htmlFor="fuzzy-threshold">
        Similarity {Math.round(threshold * 100)}%
      </Label>
      <input
        id="fuzzy-threshold"
        type="range"
        min={70}
        max={95}
        className="w-full accent-primary"
        value={Math.round(threshold * 100)}
        onChange={(e) => void setFuzzyThreshold(Number(e.target.value) / 100)}
        aria-valuetext={`${Math.round(threshold * 100)} percent`}
      />
      <p className="text-sm text-muted-foreground">Compare these columns</p>
      <ul className="flex flex-col gap-1">
        {original.columns.map((col) => (
          <li key={col.id}>
            <label className="flex min-h-10 items-center gap-2 md:min-h-0">
              <Checkbox
                checked={selected.has(col.id)}
                disabled={locks.includes(col.id)}
                onCheckedChange={(v) => toggle(col.id, Boolean(v))}
              />
              <span className="text-sm">{col.name}</span>
            </label>
          </li>
        ))}
      </ul>
      <Button className="h-10 md:h-8" onClick={onReview}>
        Review pairs
      </Button>
      <p className="text-[11px] text-muted-foreground">
        Default {Math.round(FUZZY_SIMILARITY_THRESHOLD * 100)}%. There is no apply-all.
      </p>
    </div>
  );
}

function DateConfig() {
  const dateFormat = useSession((s) => s.dateFormat);
  const setDateFormat = useSession((s) => s.setDateFormat);
  const original = useSession((s) => s.original);
  const ambiguous: string[] = [];
  if (original) {
    for (const col of original.columns) {
      const values = original.rows.map((r) => r.values[col.id]);
      if (inferDateOrder(values) !== "ambiguous") continue;
      for (const v of values) {
        if (!isAmbiguousSlashDate(v) || isBlank(v)) continue;
        ambiguous.push(`${col.name}: ${cellToString(v)}`);
        if (ambiguous.length >= 12) break;
      }
      if (ambiguous.length >= 12) break;
    }
  }
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">
        Output defaults to YYYY-MM-DD. Ambiguous cells like 03/04/2022 are left alone.
      </p>
      <Label htmlFor="date-format">Output format</Label>
      <Input
        id="date-format"
        defaultValue={dateFormat}
        onBlur={(e) => void setDateFormat(e.target.value.trim() || "yyyy-MM-dd")}
      />
      {ambiguous.length ? (
        <div>
          <p className="mt-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Left unchanged
          </p>
          <ul className="mt-1 space-y-0.5 text-[11px] text-muted-foreground">
            {ambiguous.map((ex) => (
              <li key={ex} className="truncate">
                {ex}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function PhoneConfig() {
  const original = useSession((s) => s.original);
  const prefixes = new Set<string>();
  if (original) {
    for (const col of original.columns) {
      for (const row of original.rows) {
        const s = cellToString(row.values[col.id]);
        const m = s.match(/^\s*(?:\+|00)\s*(\d{1,3})/);
        if (m) prefixes.add(`+${m[1]}`);
      }
    }
  }
  const mixed = prefixes.size > 1;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">
        Country is inferred from + / 00 prefixes already in the column.
        {mixed
          ? " Mixed countries stay in Review — check a few rows before you apply."
          : " One country code was inferred."}
      </p>
      {prefixes.size ? (
        <p className="text-[11px] text-muted-foreground">Seen: {[...prefixes].join(", ")}</p>
      ) : null}
    </div>
  );
}

function EmptyConfig() {
  const tokens = useSession((s) => s.emptyTokens);
  const setEmptyTokens = useSession((s) => s.setEmptyTokens);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">These tokens become blank cells.</p>
      <Label htmlFor="empty-tokens">Tokens (comma separated)</Label>
      <Input
        id="empty-tokens"
        defaultValue={tokens.join(", ")}
        onBlur={(e) => {
          const next = e.target.value
            .split(",")
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean);
          void setEmptyTokens(next.length ? next : [...EMPTY_UNIFIERS].filter(Boolean));
        }}
      />
    </div>
  );
}
