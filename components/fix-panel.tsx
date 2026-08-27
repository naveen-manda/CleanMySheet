"use client";

import { useMemo, useState } from "react";
import { Check, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { CATALOG, pendingPresetIds, recipeHasPreset, searchCatalog } from "@/lib/clean/catalog";
import { recommendPresetIds } from "@/lib/clean/recommend";
import { useSession } from "@/lib/store";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { CatalogCategory, CatalogPreset } from "@/lib/types";

const CATEGORY_LABEL: Record<CatalogCategory, string> = {
  normalization: "Normalize values",
  dedup: "Duplicates",
  missing: "Missing & empty",
  text: "Text",
  structural: "Structure",
  domain: "Industry packs",
  localization: "Dates, numbers, locale",
};

export async function applyFixWithToast(
  apply: () => Promise<"applied" | "already" | "none">,
  label: string,
) {
  const result = await apply();
  const cells = Object.keys(useSession.getState().changeMap).length;
  const removed = useSession.getState().removedRowIds.length;
  if (result === "already") {
    toast.message(`${label} is already in the recipe`, {
      description: "Open the Diff tab to see changes, or toggle the step off and on.",
    });
    return;
  }
  if (result === "applied") {
    toast.success(`Applied ${label}`, {
      description: [
        cells ? `${cells.toLocaleString()} cells changed` : null,
        removed ? `${removed.toLocaleString()} rows removed` : null,
      ]
        .filter(Boolean)
        .join(" · ") || "Recipe updated — check the Diff tab.",
    });
  }
}

export function FixPanel() {
  const [q, setQ] = useState("");
  const [browse, setBrowse] = useState(false);
  const scan = useSession((s) => s.scan);
  const recipe = useSession((s) => s.recipe);
  const applyPreset = useSession((s) => s.applyPreset);
  const applyRecommended = useSession((s) => s.applyRecommended);
  const processing = useSession((s) => s.processing);

  const recommendedIds = useMemo(() => recommendPresetIds(scan), [scan]);
  const pendingIds = useMemo(() => pendingPresetIds(recipe, recommendedIds), [recipe, recommendedIds]);
  const recPresets = CATALOG.filter((p) => recommendedIds.includes(p.id));
  const hits = useMemo(() => (q.trim() ? searchCatalog(q) : []), [q]);
  const grouped = useMemo(() => {
    const map = new Map<CatalogCategory, CatalogPreset[]>();
    for (const p of CATALOG) {
      const list = map.get(p.category) ?? [];
      list.push(p);
      map.set(p.category, list);
    }
    return map;
  }, []);

  const domain = scan?.suggestedPreset;
  const domainPreset = domain ? CATALOG.find((p) => p.id === domain) : null;

  return (
    <div className="flex flex-col gap-4">
      <section>
        <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Find a fix
        </h2>
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-2 size-3.5 text-muted-foreground" />
          <Input
            value={q}
            placeholder="duplicate rows, phones, dates…"
            className="pl-7"
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search cleaning presets"
          />
        </div>
        {q.trim() ? (
          <ul className="mt-1 max-h-56 overflow-auto rounded-md border bg-background text-sm shadow-sm">
            {hits.length === 0 && (
              <li className="px-2 py-2 text-muted-foreground">No matching fixes</li>
            )}
            {hits.slice(0, 14).map((p) => (
              <PresetRow
                key={p.id}
                preset={p}
                applied={recipeHasPreset(recipe, p.id)}
                disabled={processing}
                onApply={() => void applyFixWithToast(() => applyPreset(p.id), p.name)}
              />
            ))}
          </ul>
        ) : null}
        <button
          type="button"
          className="mt-2 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          onClick={() => setBrowse((v) => !v)}
        >
          {browse ? "Hide all fixes" : "Browse all fixes"}
        </button>
        {browse && !q.trim() ? (
          <div className="mt-2 flex max-h-64 flex-col gap-3 overflow-auto rounded-md border bg-background p-2">
            {[...grouped.entries()].map(([cat, list]) => (
              <div key={cat}>
                <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  {CATEGORY_LABEL[cat]}
                </p>
                <ul>
                  {list.map((p) => (
                    <PresetRow
                      key={p.id}
                      preset={p}
                      applied={recipeHasPreset(recipe, p.id)}
                      disabled={processing}
                      compact
                      onApply={() => void applyFixWithToast(() => applyPreset(p.id), p.name)}
                    />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Suggested fixes
          </h2>
          {pendingIds.length > 0 && (
            <Button
              size="sm"
              disabled={processing}
              onClick={() =>
                void applyFixWithToast(
                  applyRecommended,
                  `${pendingIds.length} suggested fix${pendingIds.length === 1 ? "" : "es"}`,
                )
              }
            >
              Apply all ({pendingIds.length})
            </Button>
          )}
        </div>
        {recPresets.length === 0 ? (
          <p className="text-sm text-muted-foreground">Upload a file to see suggestions.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {recPresets.map((p) => (
              <PresetRow
                key={p.id}
                preset={p}
                applied={recipeHasPreset(recipe, p.id)}
                disabled={processing}
                onApply={() => void applyFixWithToast(() => applyPreset(p.id), p.name)}
              />
            ))}
          </ul>
        )}
        {domainPreset && !recipeHasPreset(recipe, domainPreset.id) ? (
          <div className="mt-3 rounded-lg border bg-background p-2">
            <p className="text-xs text-muted-foreground">This file looks like {domainPreset.name}</p>
            <Button
              size="sm"
              variant="outline"
              className="mt-2 w-full"
              disabled={processing}
              onClick={() => void applyFixWithToast(() => applyPreset(domainPreset.id), domainPreset.name)}
            >
              Apply {domainPreset.name}
            </Button>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function PresetRow({
  preset,
  applied,
  disabled,
  compact,
  onApply,
}: {
  preset: CatalogPreset;
  applied: boolean;
  disabled: boolean;
  compact?: boolean;
  onApply: () => void;
}) {
  return (
    <li>
      <div className="flex items-start gap-2 rounded-md px-1 py-1 hover:bg-background">
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-tight">{preset.name}</p>
          {!compact && <p className="text-[11px] text-muted-foreground">{preset.blurb}</p>}
        </div>
        {applied ? (
          <Badge variant="secondary" className="mt-0.5 shrink-0 gap-1">
            <Check className="size-3" />
            Applied
          </Badge>
        ) : (
            <Button
            size="xs"
            variant="outline"
            className="mt-0.5 h-9 shrink-0 md:h-6"
            disabled={disabled}
            onClick={onApply}
          >
            <Plus className="size-3" />
            Add
          </Button>
        )}
      </div>
    </li>
  );
}
