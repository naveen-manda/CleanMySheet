"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSession } from "@/lib/store";
import { headerFingerprint } from "@/lib/fingerprint";
import { DATE_OUTPUT_FORMAT } from "@/lib/constants";
import type { SavedRecipe } from "@/lib/types";

type CloudRow = { id: string; name: string; rules: SavedRecipe };

export function CloudRecipes() {
  const plan = useSession((s) => s.plan);
  const recipe = useSession((s) => s.recipe);
  const locks = useSession((s) => s.locks);
  const original = useSession((s) => s.original);
  const dateFormat = useSession((s) => s.dateFormat);
  const dedupKeyColumnIds = useSession((s) => s.dedupKeyColumnIds);
  const importRecipeText = useSession((s) => s.importRecipeText);
  const setUpgradeOpen = useSession((s) => s.setUpgradeOpen);
  const [name, setName] = useState("My recipe");
  const [list, setList] = useState<CloudRow[]>([]);

  useEffect(() => {
    if (plan !== "pro") return;
    void fetch("/api/recipes")
      .then((r) => r.json())
      .then((d) => setList(d.recipes ?? []))
      .catch(() => undefined);
  }, [plan]);

  async function save() {
    if (plan !== "pro") {
      setUpgradeOpen(true);
      return;
    }
    const payload: SavedRecipe = {
      version: 1,
      name,
      steps: recipe,
      locks,
      dateFormat: dateFormat || DATE_OUTPUT_FORMAT,
      dedupKeyColumnIds,
      headerFingerprint: headerFingerprint(original?.columns.map((c) => c.name) ?? []),
    };
    const res = await fetch("/api/recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        rules: payload,
        headerFingerprint: payload.headerFingerprint,
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(body.error ?? "Could not save recipe");
      return;
    }
    toast.success("Recipe saved");
    setList((prev) => [body.recipe, ...prev]);
  }

  return (
    <section>
      <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Cloud recipes
      </h2>
      <div className="flex gap-1">
        <Input value={name} onChange={(e) => setName(e.target.value)} className="h-8" />
        <Button size="sm" variant="outline" onClick={() => void save()}>
          Save
        </Button>
      </div>
      {plan !== "pro" && (
        <p className="mt-1 text-[11px] text-muted-foreground">Pro syncs recipes across devices.</p>
      )}
      {list.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1">
          {list.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                className="w-full truncate rounded-md px-1 py-1 text-left text-sm hover:bg-background"
                onClick={() => {
                  const rules = row.rules;
                  if (!rules?.steps) return;
                  void importRecipeText(JSON.stringify(rules));
                }}
              >
                {row.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
