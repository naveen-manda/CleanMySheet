"use client";

import { Toaster } from "sonner";

export function ToasterLite() {
  return (
    <Toaster
      theme="light"
      className="toaster group"
      toastOptions={{ classNames: { toast: "cn-toast" } }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
        } as React.CSSProperties
      }
    />
  );
}
