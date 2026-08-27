"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { WaitlistForm } from "@/components/waitlist-form";
import { FREE_EXPORT_ROW_CAP, PRO_PRICE_LABEL } from "@/lib/constants";
import { useSession } from "@/lib/store";
import { downloadText, gridToCsv, stemFilename } from "@/lib/export";

export function UpgradeDialog() {
  const open = useSession((s) => s.upgradeOpen);
  const setOpen = useSession((s) => s.setUpgradeOpen);
  const cleaned = useSession((s) => s.cleaned);
  const filename = useSession((s) => s.filename);
  const extra = Math.max(0, (cleaned?.rows.length ?? 0) - FREE_EXPORT_ROW_CAP);

  function exportCapped() {
    if (!cleaned || !filename) return;
    downloadText(
      `${stemFilename(filename)}.cleaned.csv`,
      gridToCsv(cleaned, FREE_EXPORT_ROW_CAP),
      "text/csv"
    );
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Unlimited export is coming next week</DialogTitle>
          <DialogDescription>
            Free export is the first {FREE_EXPORT_ROW_CAP} rows
            {extra > 0 ? ` (${extra.toLocaleString()} more stay in your browser)` : ""}. Pro (
            {PRO_PRICE_LABEL}) will unlock the full file, cloud recipes, and Google sign-in. Leave
            your email and we’ll tell you when it’s live.
          </DialogDescription>
        </DialogHeader>
        <WaitlistForm key={String(open)} source="upgrade" submitLabel="Notify me when Pro is ready" />
        {cleaned && filename ? (
          <Button variant="outline" className="h-11 sm:h-8" onClick={exportCapped}>
            Export {FREE_EXPORT_ROW_CAP} rows now
          </Button>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
