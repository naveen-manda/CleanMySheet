"use client";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useSession } from "@/lib/store";

export function FuzzySheet() {
  const open = useSession((s) => s.fuzzyOpen);
  const setOpen = useSession((s) => s.setFuzzyOpen);
  const pairs = useSession((s) => s.fuzzyPairs);
  const setFuzzyAccepted = useSession((s) => s.setFuzzyAccepted);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Fuzzy duplicates</SheetTitle>
          <SheetDescription>
            These rows look similar. Merge drops the second row; Keep both leaves them. Nothing is
            removed until you choose — there is no apply-all.
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          {pairs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No fuzzy matches with the current keys.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {pairs.map((p) => (
                <li key={p.id} className="rounded-lg border p-3 text-sm">
                  <p className="text-xs text-muted-foreground">
                    {Math.round(p.score * 100)}% similar
                  </p>
                  <p className="mt-1 font-medium">{p.previewA || p.rowA}</p>
                  <p className="text-muted-foreground">{p.previewB || p.rowB}</p>
                  <div className="mt-2 flex gap-2">
                    <Button
                      size="sm"
                      variant={p.accepted ? "default" : "outline"}
                      onClick={() => setFuzzyAccepted(p.id, true)}
                    >
                      Merge
                    </Button>
                    <Button
                      size="sm"
                      variant={!p.accepted ? "secondary" : "outline"}
                      onClick={() => setFuzzyAccepted(p.id, false)}
                    >
                      Keep both
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
