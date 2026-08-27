"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isValidEmail, type WaitlistSource } from "@/lib/waitlist";

export function WaitlistForm({
  source,
  submitLabel = "Notify me",
  onDone,
}: {
  source: WaitlistSource;
  submitLabel?: string;
  onDone?: () => void;
}) {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit() {
    if (!isValidEmail(email)) {
      toast.error("Enter a valid email.");
      return;
    }
    setBusy(true);
    const res = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, source, website }),
    });
    setBusy(false);
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      toast.error(body.error ?? "Could not save your email.");
      return;
    }
    setDone(true);
    onDone?.();
  }

  if (done) {
    return (
      <p className="text-sm leading-relaxed">
        You&apos;re on the list. We&apos;ll email you when Pro and Google sign-in go live.
      </p>
    );
  }

  return (
    <form
      className="relative flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`waitlist-email-${source}`}>Email</Label>
        <Input
          id={`waitlist-email-${source}`}
          type="email"
          autoComplete="email"
          required
          value={email}
          placeholder="you@company.com"
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>
      <Button type="submit" className="h-11 sm:h-8" disabled={busy || !email}>
        {busy ? "Saving…" : submitLabel}
      </Button>
      <p className="text-xs text-muted-foreground">
        Spreadsheets stay on your device. We only use this address to tell you when Pro is ready.{" "}
        <Link href="/privacy" className="underline-offset-2 hover:underline">
          Privacy
        </Link>
        {" · "}
        <Link href="/terms" className="underline-offset-2 hover:underline">
          Terms
        </Link>
      </p>
    </form>
  );
}
