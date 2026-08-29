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
  const original = useSession((s) => s.original);
  const filename = useSession((s) => s.filename);
  const scan = useSession((s) => s.scan);
  const rows = cleaned?.rows.length ?? original?.rows.length ?? 0;
  const extra = Math.max(0, rows - FREE_EXPORT_ROW_CAP);
  const dupes = scan?.exactDupeCount ?? 0;
  const fuzzy = scan?.fuzzyDupeCount ?? 0;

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
            Full file is {rows.toLocaleString()} rows
            {extra > 0 ? `. Free export is the first ${FREE_EXPORT_ROW_CAP}` : ""}.
            {dupes ? ` ${dupes.toLocaleString()} exact dupes.` : ""}
            {fuzzy ? ` ${fuzzy.toLocaleString()} near-duplicates.` : ""} Preview stays free. Pro (
            {PRO_PRICE_LABEL}) will unlock the full file. Leave your email and we’ll tell you when
            it’s live.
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
