"use client";

import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSession } from "@/lib/store";

export function FileDropzone({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const loadFiles = useSession((s) => s.loadFiles);

  const onDrop = useCallback(
    async (accepted: File[]) => {
      if (!accepted.length) return;
      await loadFiles(accepted);
      const err = useSession.getState().error;
      if (err) {
        toast.error(err);
        return;
      }
      router.push("/clean");
    },
    [loadFiles, router]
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
        <Upload className="size-5 text-primary" />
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
