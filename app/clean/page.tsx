"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Workspace } from "@/components/workspace";
import { isIntentOp, isIntentPack } from "@/lib/intent";
import { useSession } from "@/lib/store";

function CleanIntent() {
  const params = useSearchParams();
  const setIntent = useSession((s) => s.setIntent);

  useEffect(() => {
    const pack = params.get("pack");
    const op = params.get("op");
    setIntent(isIntentPack(pack) ? pack : null, isIntentOp(op) ? op : null);
  }, [params, setIntent]);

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
