"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { useSession } from "@/lib/store";

export function AuthModal() {
  const open = useSession((s) => s.authOpen);
  const setOpen = useSession((s) => s.setAuthOpen);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function sendLink() {
    const supabase = createSupabaseBrowser();
    if (!supabase) {
      toast.error("Auth is not configured. Add Supabase env vars to enable sign-in.");
      return;
    }
    setBusy(true);
    const origin = window.location.origin;
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${origin}/auth/callback` },
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSent(true);
  }

  async function google() {
    const supabase = createSupabaseBrowser();
    if (!supabase) {
      toast.error("Auth is not configured yet.");
      return;
    }
    const origin = window.location.origin;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${origin}/auth/callback` },
    });
    if (error) toast.error(error.message);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSent(false);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sign in to download</DialogTitle>
          <DialogDescription>
            Cleaning still happens in your browser. An account is only required to export or
            upgrade.
          </DialogDescription>
        </DialogHeader>
        {sent ? (
          <p className="text-sm">Check {email} for a magic link.</p>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                placeholder="you@company.com"
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <Button onClick={sendLink} disabled={!email || busy}>
              {busy ? "Sending…" : "Email magic link"}
            </Button>
            <Button variant="outline" onClick={google}>
              Continue with Google
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
