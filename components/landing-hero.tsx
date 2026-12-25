"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BrandIcon } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { FileDropzone } from "@/components/file-dropzone";
import { useSession } from "@/lib/store";
import { FREE_EXPORT_ROW_CAP } from "@/lib/constants";
import { packLabel } from "@/lib/intent";
import type { IntentPack } from "@/lib/types";

export function LandingHero() {
  const router = useRouter();
  const loadSample = useSession((s) => s.loadSample);
  const setIntent = useSession((s) => s.setIntent);

  async function trySample() {
    setIntent("crm", null);
    await loadSample();
    const err = useSession.getState().error;
    if (err) {
      toast.error(err);
      return;
    }
    router.push("/clean?pack=crm");
  }

  function goPack(pack: IntentPack) {
    setIntent(pack, null);
    router.push(`/clean?pack=${pack}`);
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
        We scan first. You choose what to fix. Near-duplicates are not auto-deleted.
      </p>
      <div className="mt-8 w-full max-w-xl">
        <FileDropzone />
        <Button
          variant="secondary"
          className="mt-3 h-11 w-full font-medium sm:h-8 sm:w-auto"
          onClick={() => void trySample()}
        >
          Try the sample dataset — see it cleaned in seconds
        </Button>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        100% private: your file never leaves this browser. No signup · CSV, XLSX, XLS · Free export
        up to {FREE_EXPORT_ROW_CAP.toLocaleString("en-US")} rows
      </p>
      <p className="mt-4 text-xs text-muted-foreground">Optional pack — sets scan defaults only</p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {(["crm", "finance", "survey"] as const).map((pack) => (
          <Button key={pack} variant="outline" size="sm" className="h-9 sm:h-7" onClick={() => goPack(pack)}>
            {packLabel(pack)}
          </Button>
        ))}
      </div>
    </div>
  );
}
