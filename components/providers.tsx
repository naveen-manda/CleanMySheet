"use client";

import { TooltipProvider } from "@/components/ui/tooltip";
import { ToasterLite } from "@/components/toaster-lite";
import { AuthModal } from "@/components/auth-modal";
import { UpgradeDialog } from "@/components/upgrade-dialog";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider delay={200}>
      {children}
      <AuthModal />
      <UpgradeDialog />
      <ToasterLite />
    </TooltipProvider>
  );
}
