"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FREE_EXPORT_ROW_CAP, PRO_PRICE_LABEL } from "@/lib/constants";
import { useSession } from "@/lib/store";
import { downloadText, gridToCsv, stemFilename } from "@/lib/export";

export function UpgradeDialog() {
  const open = useSession((s) => s.upgradeOpen);
  const setOpen = useSession((s) => s.setUpgradeOpen);
  const cleaned = useSession((s) => s.cleaned);
  const filename = useSession((s) => s.filename);
  const user = useSession((s) => s.user);
  const setAuthOpen = useSession((s) => s.setAuthOpen);

  async function checkout() {
    if (!user) {
      setOpen(false);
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

  function exportCapped() {
    if (!cleaned || !filename) return;
    downloadText(
      `${stemFilename(filename)}.cleaned.csv`,
      gridToCsv(cleaned, FREE_EXPORT_ROW_CAP),
      "text/csv"
    );
    setOpen(false);
  }

  const extra = Math.max(0, (cleaned?.rows.length ?? 0) - FREE_EXPORT_ROW_CAP);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Export the full file</DialogTitle>
          <DialogDescription>
            Free exports the first {FREE_EXPORT_ROW_CAP} rows. {extra.toLocaleString()} more
            rows stay in your browser until you upgrade ({PRO_PRICE_LABEL}).
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="sm:justify-between">
          <Button variant="outline" className="h-11 sm:h-8" onClick={exportCapped}>
            Export {FREE_EXPORT_ROW_CAP} rows
          </Button>
          <Button className="h-11 sm:h-8" onClick={checkout}>
            Upgrade to Pro
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
