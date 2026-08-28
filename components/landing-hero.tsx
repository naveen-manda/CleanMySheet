"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BrandIcon } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { FileDropzone } from "@/components/file-dropzone";
import { useSession } from "@/lib/store";
import { FREE_EXPORT_ROW_CAP } from "@/lib/constants";

export function LandingHero() {
  const router = useRouter();
  const loadSample = useSession((s) => s.loadSample);

  async function trySample() {
    await loadSample();
    const err = useSession.getState().error;
    if (err) {
      toast.error(err);
      return;
    }
    router.push("/clean");
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-10 text-center sm:py-24">
      <BrandIcon size={56} alt="" className="mb-4" />
      <p className="mb-3 text-xs font-medium uppercase tracking-[0.18em] text-primary">
        CSV & Excel cleaner
      </p>
      <h1 className="max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
        Clean messy CSV & Excel files in your browser. Nothing is uploaded.
      </h1>
      <p className="mt-4 max-w-xl text-base text-muted-foreground text-pretty">
        Remove duplicates, fix dates, split names, format phones & more — privately on your device.
        We scan first; nothing changes until you click Apply.
      </p>
      <div className="mt-8 w-full max-w-xl">
        <FileDropzone />
        <Button variant="outline" className="mt-3 h-11 w-full sm:h-8 sm:w-auto" onClick={() => void trySample()}>
          Try sample dataset
        </Button>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        No account · CSV, XLSX, XLS · Free export {FREE_EXPORT_ROW_CAP} rows
      </p>
    </div>
  );
}
