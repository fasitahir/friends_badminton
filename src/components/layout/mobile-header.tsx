"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Palette, CalendarClock, LogIn, LogOut } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PaletteSwitcher } from "./palette-switcher";
import { RacketShuttleCrest } from "@/components/brand/badminton-artifacts";
import { logout } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

/**
 * Compact sticky mobile header (< md).
 * Houses the wordmark, palette/mode popover, admin Scheduler shortcut, and auth control
 * so the bottom MobileNav stays cleanly at 5 primary tabs without crowding.
 */
export function MobileHeader({ isAdmin }: { isAdmin?: boolean }) {
  const pathname = usePathname();
  const isScheduler = pathname.startsWith("/scheduler");

  return (
    <header className="md:hidden sticky top-0 z-40 flex items-center justify-between gap-2 px-4 h-14 border-b border-sidebar-border bg-sidebar/95 backdrop-blur-md">
      <Link href="/" className="flex items-center gap-2 min-w-0">
        <RacketShuttleCrest size={24} className="text-sidebar-foreground" />
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="font-heading font-semibold text-sm tracking-tight text-sidebar-foreground leading-none truncate">
            Shuttle Stats
          </span>
          <span className="text-[10px] text-muted-foreground font-mono uppercase tracking-widest leading-none">
            Court Telemetry
          </span>
        </div>
      </Link>

      <div className="flex items-center gap-1 shrink-0">
        {isAdmin && (
          <Link
            href="/scheduler"
            aria-label="Match Scheduler"
            className={cn(
              "inline-flex items-center justify-center size-10 border transition-[color,border-color,background-color] duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              isScheduler
                ? "border-accent text-accent bg-muted/60"
                : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/40"
            )}
            style={{ borderRadius: "var(--radius)" }}
          >
            <CalendarClock className="size-4.5" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        )}

        <Popover>
          <PopoverTrigger
            aria-label="Appearance and theme settings"
            className="inline-flex items-center justify-center size-10 border border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-[color,background-color] duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            style={{ borderRadius: "var(--radius)" }}
          >
            <Palette className="size-4.5" strokeWidth={1.75} aria-hidden="true" />
          </PopoverTrigger>
          <PopoverContent
            align="end"
            sideOffset={8}
            className="w-64 p-3 border border-border bg-popover text-popover-foreground"
            style={{ borderRadius: "var(--radius)" }}
          >
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-2">
              Theme &amp; Palette
            </p>
            <PaletteSwitcher />
          </PopoverContent>
        </Popover>

        {isAdmin ? (
          <form action={logout} className="m-0 p-0">
            <button
              type="submit"
              aria-label="Sign out"
              className="inline-flex items-center justify-center size-10 border border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-[color,background-color] duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              style={{ borderRadius: "var(--radius)" }}
            >
              <LogOut className="size-4.5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </form>
        ) : (
          <Link
            href="/login"
            aria-label="Admin sign in"
            className="inline-flex items-center justify-center size-10 border border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-[color,background-color] duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            style={{ borderRadius: "var(--radius)" }}
          >
            <LogIn className="size-4.5" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        )}
      </div>
    </header>
  );
}
