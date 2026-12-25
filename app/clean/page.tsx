"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Workspace } from "@/components/workspace";
import { isIntentOp, isIntentPack } from "@/lib/intent";
import { decodeShareRecipe } from "@/lib/share";
import { useSession } from "@/lib/store";

function CleanIntent() {
  const params = useSearchParams();
  const setIntent = useSession((s) => s.setIntent);

  useEffect(() => {
    const pack = params.get("pack");
    const op = params.get("op");
    setIntent(isIntentPack(pack) ? pack : null, isIntentOp(op) ? op : null);
  }, [params, setIntent]);

  // Shared recipe links put the encoded recipe in the URL hash
  // (e.g. /clean#r=...) rather than the query string, since the hash never
  // reaches a server. Decode it once on load, then strip it from the URL.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) return;
    const encoded = new URLSearchParams(hash).get("r");
    if (!encoded) return;
    const json = decodeShareRecipe(encoded);
    const url = new URL(window.location.href);
    url.hash = "";
    window.history.replaceState(null, "", url.toString());
    if (json) {
      useSession.getState().setPendingShareRecipe(json);
      toast.success("Recipe link loaded. Drop your file to apply it.");
    } else {
      toast.error("That share link looks broken.");
    }
  }, []);

  // Apply the pending shared recipe as soon as a file is loaded (same
  // moment a dropped .cleanmysheet.json recipe would be applied).
  useEffect(() => {
    if (useSession.getState().original) void useSession.getState().consumeShareRecipe();
    const unsubscribe = useSession.subscribe((state) => {
      if (state.original && state.pendingShareRecipe) void useSession.getState().consumeShareRecipe();
    });
    return unsubscribe;
  }, []);

  return null;
}

export default function CleanPage() {
  return (
    <div className="flex h-dvh max-h-dvh flex-col overflow-hidden">
      <Suspense fallback={null}>
        <CleanIntent />
      </Suspense>
      <Workspace />
    </div>
  );
}
