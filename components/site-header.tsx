"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useSession } from "@/lib/store";
import { cn } from "@/lib/utils";

export function SiteHeader({ compact = false }: { compact?: boolean }) {
  const pathname = usePathname();
  const user = useSession((s) => s.user);
  const setAuthOpen = useSession((s) => s.setAuthOpen);

  const links = [
    { href: "/guides", label: "Guides" },
    { href: "/pricing", label: "Pricing" },
    ...(pathname !== "/clean" ? [{ href: "/clean", label: "Open tool" }] : []),
  ];

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b px-3 pt-[env(safe-area-inset-top)] sm:h-14 sm:px-4">
      <Link href="/" className="flex min-w-0 items-center gap-2 font-medium tracking-tight">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary text-[11px] font-semibold text-primary-foreground">
          C
        </span>
        <span className="truncate">CleanMySheet</span>
      </Link>
      <nav className="flex items-center gap-1">
        {!compact && (
          <>
            <div className="hidden items-center gap-1 sm:flex">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
                >
                  {l.label}
                </Link>
              ))}
            </div>
            <Sheet>
              <SheetTrigger
                nativeButton={false}
                render={<Button variant="ghost" size="icon" className="sm:hidden" />}
              >
                <Menu />
                <span className="sr-only">Menu</span>
              </SheetTrigger>
              <SheetContent side="right" className="w-[min(100%,18rem)]">
                <SheetHeader>
                  <SheetTitle>CleanMySheet</SheetTitle>
                </SheetHeader>
                <nav className="flex flex-col gap-1 px-4 pb-6">
                  {links.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      className="flex min-h-11 items-center rounded-lg px-2 text-sm hover:bg-muted"
                    >
                      {l.label}
                    </Link>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          </>
        )}
        {user ? (
          <span className="hidden max-w-[140px] truncate px-2 text-xs text-muted-foreground sm:inline sm:max-w-[180px]">
            {user.email}
          </span>
        ) : (
          <Button variant="outline" size="sm" className="h-9 sm:h-7" onClick={() => setAuthOpen(true)}>
            Sign in
          </Button>
        )}
      </nav>
    </header>
  );
}
