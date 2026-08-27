"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/store";

export function PricingCta() {
  const user = useSession((s) => s.user);
  const setAuthOpen = useSession((s) => s.setAuthOpen);

  async function upgrade() {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    const res = await fetch("/api/checkout", { method: "POST" });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      toast.error(body.error ?? "Checkout is not configured yet.");
      return;
    }
    const { url } = (await res.json()) as { url: string };
    window.location.href = url;
  }

  return (
    <Button className="mt-6" onClick={() => void upgrade()}>
      Upgrade to Pro
    </Button>
  );
}
