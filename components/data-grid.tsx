"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { cellToString, changeKey } from "@/lib/grid";
import { useSession, type GridView } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Grid, Row } from "@/lib/types";

const ROW_H_DEFAULT = 36;
const ROW_H_DIFF = 48;

type Inspected = {
  column: string;
  before: string;
  after: string;
  reasons: string[];
};

export function DataGrid() {
  const original = useSession((s) => s.original);
  const cleaned = useSession((s) => s.cleaned);
  const view = useSession((s) => s.view);
  const changeMap = useSession((s) => s.changeMap);
  const removed = useSession((s) => s.removedRowIds);

  const grid: Grid | null = view === "original" ? original : cleaned;
  if (!grid) {
    return (
      <div className="flex flex-1 items-center justify-center px-4 text-center text-sm text-muted-foreground">
        Drop a file to see a preview.
      </div>
    );
  }

  const removedSet = new Set(removed);

  return (
    <VirtualTable
      grid={grid}
      totalRows={grid.rows.length}
      view={view}
      changeMap={changeMap}
      removedSet={view === "original" ? removedSet : new Set()}
      original={original}
    />
  );
}

function useColWidth() {
  const [width, setWidth] = useState(148);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const apply = () => setWidth(mq.matches ? 176 : 140);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);
  return width;
}

function VirtualTable({
  grid,
  totalRows,
  view,
  changeMap,
  removedSet,
  original,
}: {
  grid: Grid;
  totalRows: number;
  view: GridView;
  changeMap: ReturnType<typeof useSession.getState>["changeMap"];
  removedSet: Set<string>;
  original: Grid | null;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  const colW = useColWidth();
  const rowH = view === "diff" ? ROW_H_DIFF : ROW_H_DEFAULT;
  const [inspected, setInspected] = useState<Inspected | null>(null);
  const originalById = useMemo(() => {
    const map = new Map<string, Row>();
    original?.rows.forEach((r) => map.set(r.id, r));
    return map;
  }, [original]);

  const virtualizer = useVirtualizer({
    count: grid.rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => rowH,
    overscan: 16,
  });

  useEffect(() => {
    virtualizer.measure();
  }, [rowH, virtualizer]);

  const width = 48 + grid.columns.length * colW;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {view === "diff" && (
        <p className="border-b bg-primary/8 px-3 py-1.5 text-[11px] text-foreground/80">
          Terracotta cells were edited. Struck text is the old value; the line below is the new one.
          Tap a cell to see why.
        </p>
      )}
      {view === "original" && removedSet.size > 0 && (
        <p className="border-b px-3 py-1.5 text-[11px] text-muted-foreground">
          Struck-through rows will be removed in the cleaned file ({removedSet.size.toLocaleString()}
          ).
        </p>
      )}
      {view === "cleaned" && (
        <p className="border-b px-3 py-1.5 text-[11px] text-muted-foreground md:hidden">
          Final result. Switch to Diff to see old → new.
        </p>
      )}
      {totalRows > 2000 && view !== "diff" && (
        <p className="hidden border-b px-3 py-1.5 text-xs text-muted-foreground md:block">
          {totalRows.toLocaleString()} rows (virtualized)
        </p>
      )}
      {inspected && (
        <div className="flex items-start justify-between gap-2 border-b bg-primary/10 px-3 py-2 text-xs">
          <p>
            <span className="font-medium">{inspected.column}:</span>{" "}
            <span className="text-muted-foreground line-through">{inspected.before || "blank"}</span>
            {" → "}
            <span>{inspected.after || "blank"}</span>
            <span className="mt-0.5 block text-muted-foreground">{inspected.reasons.join(" · ")}</span>
          </p>
          <button
            type="button"
            className="shrink-0 text-muted-foreground hover:text-foreground"
            onClick={() => setInspected(null)}
          >
            Close
          </button>
        </div>
      )}
      <div
        ref={parentRef}
        className="min-h-0 flex-1 overflow-auto overscroll-contain font-mono text-[12px] [-webkit-overflow-scrolling:touch]"
      >
        <div style={{ width, height: virtualizer.getTotalSize() + rowH }} className="relative">
          <div className="sticky top-0 z-10 flex border-b bg-muted/80 backdrop-blur-sm">
            <div className="sticky left-0 z-20 flex h-9 w-12 shrink-0 items-center justify-end bg-muted/90 px-1.5 text-[10px] text-muted-foreground sm:w-14 sm:px-2">
              #
            </div>
            {grid.columns.map((col) => (
              <div
                key={col.id}
                className="flex h-9 shrink-0 items-center truncate border-l px-2 font-sans text-[11px] font-medium"
                style={{ width: colW }}
                title={col.name}
              >
                {col.name}
              </div>
            ))}
          </div>
          {virtualizer.getVirtualItems().map((item) => {
            const row = grid.rows[item.index];
            return (
              <RowView
                key={row.id}
                row={row}
                index={item.index}
                start={item.start}
                rowH={rowH}
                columns={grid.columns}
                colW={colW}
                view={view}
                changeMap={changeMap}
                removed={removedSet.has(row.id)}
                originalRow={originalById.get(row.id) ?? null}
                onInspect={setInspected}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

function RowView({
  row,
  index,
  start,
  rowH,
  columns,
  colW,
  view,
  changeMap,
  removed,
  originalRow,
  onInspect,
}: {
  row: Row;
  index: number;
  start: number;
  rowH: number;
  columns: Grid["columns"];
  colW: number;
  view: GridView;
  changeMap: ReturnType<typeof useSession.getState>["changeMap"];
  removed: boolean;
  originalRow: Row | null;
  onInspect: (info: Inspected) => void;
}) {
  return (
    <div
      className={cn(
        "absolute left-0 flex border-b",
        removed && "bg-destructive/8 text-muted-foreground line-through"
      )}
      style={{ transform: `translateY(${start + ROW_H_DEFAULT}px)`, width: "100%" }}
    >
      <div className="sticky left-0 z-10 flex w-12 shrink-0 items-center justify-end bg-background px-1.5 text-[10px] text-muted-foreground sm:w-14 sm:px-2" style={{ height: rowH }}>
        {index + 1}
      </div>
      {columns.map((col) => {
        const value = cellToString(row.values[col.id]);
        const origValue = originalRow ? cellToString(originalRow.values[col.id] ?? null) : "";
        const info = changeMap[changeKey(row.id, col.id)];
        const changed =
          view === "diff" &&
          (Boolean(info) || origValue !== value);
        const showBefore = changed && origValue !== value;
        const body = showBefore ? (
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-[10px] text-muted-foreground line-through">
              {origValue || "blank"}
            </span>
            <span className="truncate font-medium">{value || "blank"}</span>
          </span>
        ) : value ? (
          value
        ) : (
          <span className="text-muted-foreground/50">—</span>
        );
        const boxStyle = { width: colW, height: rowH };
        if (changed) {
          return (
            <button
              key={col.id}
              type="button"
              onClick={() =>
                onInspect({
                  column: col.name,
                  before: info ? cellToString(info.before) : origValue,
                  after: info ? cellToString(info.after) : value,
                  reasons: info?.reasons.length ? info.reasons : ["Value changed"],
                })
              }
              className="flex shrink-0 cursor-pointer items-center truncate border-l-2 border-l-primary bg-primary/14 px-2 text-left hover:bg-primary/22 dark:bg-primary/22"
              style={boxStyle}
            >
              {body}
            </button>
          );
        }
        return (
          <div
            key={col.id}
            className="flex shrink-0 items-center truncate border-l px-2 text-left"
            style={boxStyle}
          >
            {body}
          </div>
        );
      })}
    </div>
  );
}
