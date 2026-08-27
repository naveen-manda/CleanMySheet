"use client";

import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/store";

export function PricingCta() {
  const setAuthOpen = useSession((s) => s.setAuthOpen);

  return (
    <Button className="mt-6" onClick={() => setAuthOpen(true, "upgrade")}>
      Notify me when Pro is ready
    </Button>
  );
}
