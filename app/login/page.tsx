"use client";

import { useState } from "react";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { toast } from "sonner";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  async function send() {
    const supabase = createSupabaseBrowser();
    if (!supabase) {
      toast.error("Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY first.");
      return;
    }
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) toast.error(error.message);
    else setSent(true);
  }

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <SiteHeader />
      <form
        className="mx-auto mt-16 flex w-full max-w-sm flex-col gap-3 px-4 sm:mt-24"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <h1 className="text-xl font-semibold">Sign in</h1>
        {sent ? (
          <p className="text-sm text-muted-foreground">Check your email for a magic link.</p>
        ) : (
          <>
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit">Email magic link</Button>
          </>
        )}
      </form>
    </div>
  );
}
