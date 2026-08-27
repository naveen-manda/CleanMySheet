"use client";

import { useSession } from "@/lib/store";
import { PRO_PRICE_LABEL } from "@/lib/constants";

/** Quiet upgrade cue next to Download. Hidden for Pro. */
export function AdSlot() {
  const plan = useSession((s) => s.plan);
  const setUpgradeOpen = useSession((s) => s.setUpgradeOpen);
  if (plan === "pro") return null;

  return (
    <button
      type="button"
      onClick={() => setUpgradeOpen(true)}
      className="hidden text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline sm:inline"
    >
      Pro · {PRO_PRICE_LABEL}
    </button>
  );
}
