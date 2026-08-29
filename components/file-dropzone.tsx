"use client";

import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BrandIcon } from "@/components/brand";
import { cn } from "@/lib/utils";
import { useSession } from "@/lib/store";
import { cleanHref } from "@/lib/seo/intent";
import type { IntentOp, IntentPack } from "@/lib/types";

export function FileDropzone({
  compact = false,
  className,
  pack = null,
  op = null,
}: {
  compact?: boolean;
  className?: string;
  pack?: IntentPack | null;
  op?: IntentOp | null;
}) {
  const router = useRouter();
  const loadFiles = useSession((s) => s.loadFiles);
  const setIntent = useSession((s) => s.setIntent);
  const storePack = useSession((s) => s.intentPack);
  const storeOp = useSession((s) => s.intentOp);

  const onDrop = useCallback(
    async (accepted: File[]) => {
      if (!accepted.length) return;
      const nextPack = pack ?? storePack;
      const nextOp = op ?? storeOp;
      if (nextPack || nextOp) setIntent(nextPack, nextOp);
      await loadFiles(accepted);
      const err = useSession.getState().error;
      if (err) {
        toast.error(err);
        return;
      }
      router.push(cleanHref({ pack: nextPack, op: nextOp, badge: null }));
    },
    [loadFiles, router, pack, op, storePack, storeOp, setIntent]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "text/csv": [".csv", ".txt"],
      "application/vnd.ms-excel": [".xls"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
      "application/json": [".json"],
    },
    multiple: true,
  });

  return (
    <div
      {...getRootProps()}
      className={cn(
        "cursor-pointer rounded-xl border border-dashed border-primary/30 bg-background/80 transition-colors hover:border-primary/55 hover:bg-primary/5",
        isDragActive && "border-primary bg-primary/10",
        compact ? "px-4 py-8 sm:py-6" : "px-4 py-10 sm:px-6 sm:py-12",
        className
      )}
    >
      <input {...getInputProps()} />
      <div className="flex flex-col items-center gap-2 text-center">
        <BrandIcon size={36} alt="" />
        <p className="text-sm font-medium">
          {isDragActive
            ? "Drop to parse in your browser"
            : "Drop CSV or Excel here"}
        </p>
        <p className="text-xs text-muted-foreground sm:hidden">
          Tap to choose a file. Parsing stays on this device.
        </p>
        <p className="hidden text-xs text-muted-foreground sm:block">
          Parsing stays on this device. Optional: drop a .cleanmysheet.json recipe with it.
        </p>
      </div>
    </div>
  );
}
