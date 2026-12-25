"use client";

import { SiteHeader } from "@/components/site-header";
import { WaitlistForm } from "@/components/waitlist-form";
import { FREE_EXPORT_ROW_CAP } from "@/lib/constants";

export default function LoginPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <SiteHeader />
      <div className="mx-auto mt-16 flex w-full max-w-sm flex-col gap-3 px-4 sm:mt-24">
        <h1 className="text-xl font-semibold">Sign-in is coming next week</h1>
        <p className="text-sm text-muted-foreground">
          Google sign-in and Pro aren’t live yet. Leave your email — we’ll notify you when you can
          sign in, upgrade, and export without the {FREE_EXPORT_ROW_CAP.toLocaleString("en-US")}-row
          cap.
        </p>
        <WaitlistForm source="signin" />
      </div>
    </div>
  );
}
