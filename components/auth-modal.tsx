"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { WaitlistForm } from "@/components/waitlist-form";
import { useSession } from "@/lib/store";

export function AuthModal() {
  const open = useSession((s) => s.authOpen);
  const source = useSession((s) => s.waitlistSource);
  const setOpen = useSession((s) => s.setAuthOpen);
  const signin = source === "signin";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => setOpen(next, next ? source : undefined)}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{signin ? "Sign-in is coming next week" : "Pro is coming next week"}</DialogTitle>
          <DialogDescription>
            {signin
              ? "Google sign-in isn’t live yet. Leave your email and we’ll notify you when you can sign in and when Pro checkout is ready."
              : "Unlimited export, cloud recipes, and Google sign-in ship next week. Leave your email and we’ll notify you the day they go live."}
          </DialogDescription>
        </DialogHeader>
        <WaitlistForm key={`${source}-${open}`} source={source} />
      </DialogContent>
    </Dialog>
  );
}
