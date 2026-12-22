"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { logout } from "@/app/actions/auth";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  BarChart2,
  Trophy,
  CalendarClock,
  LogIn,
  LogOut,
} from "lucide-react";
import { PaletteSwitcher } from "./palette-switcher";
import { RacketShuttleCrest } from "@/components/brand/badminton-artifacts";

const primaryNavItems = [
  { label: "Dashboard", href: "/", Icon: LayoutDashboard, shortLabel: "Home" },
  { label: "Players", href: "/players", Icon: Users, shortLabel: "Players" },
  { label: "Sessions", href: "/sessions", Icon: CalendarDays, shortLabel: "Sessions" },
  { label: "Analytics", href: "/analytics", Icon: BarChart2, shortLabel: "Stats" },
  { label: "Records", href: "/records", Icon: Trophy, shortLabel: "Records" },
];

export function Sidebar({ isAdmin }: { isAdmin?: boolean }) {
  const pathname = usePathname();
  const items = isAdmin
    ? [
        ...primaryNavItems,
        { label: "Scheduler", href: "/scheduler", Icon: CalendarClock, shortLabel: "Schedule" },
      ]
    : primaryNavItems;

  return (
    <aside className="hidden md:flex md:flex-col md:w-60 shrink-0 border-r border-sidebar-border bg-sidebar min-h-screen sticky top-0 h-screen">
      <div className="flex items-center px-5 py-4 border-b border-sidebar-border">
        <Link
          href="/"
          className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <RacketShuttleCrest size={28} className="text-sidebar-foreground" />
          <div className="flex flex-col gap-0.5">
            <span className="font-heading font-semibold text-base tracking-tight text-sidebar-foreground leading-none">
              Shuttle Stats
            </span>
            <p className="text-[10px] text-muted-foreground font-mono uppercase tracking-widest leading-none mt-1">
              Court Telemetry
            </p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 overflow-y-auto" aria-label="Primary navigation">
        <ul className="flex flex-col gap-1">
          {items.map((item) => {
            const isActive =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium transition-[color,background-color] duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    isActive
                      ? "text-foreground bg-muted/70"
                      : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                  )}
                  style={{ borderRadius: "var(--radius)" }}
                >
                  {isActive && (
                    <span className="absolute left-0 inset-y-1.5 w-0.5 bg-accent" aria-hidden="true" />
                  )}
                  <item.Icon
                    className={cn(
                      "size-4 shrink-0",
                      isActive ? "text-foreground" : "text-muted-foreground"
                    )}
                    strokeWidth={isActive ? 2 : 1.5}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="px-3 py-4 border-t border-sidebar-border flex flex-col gap-2">
        <div className="px-0.5 pb-1">
          <PaletteSwitcher />
        </div>
        {isAdmin ? (
          <form action={logout}>
            <button
              type="submit"
              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-[color,background-color] duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              style={{ borderRadius: "var(--radius)" }}
            >
              <LogOut className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </form>
        ) : (
          <Link
            href="/login"
            className="flex items-center gap-2.5 px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-[color,background-color] duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            style={{ borderRadius: "var(--radius)" }}
          >
            <LogIn className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>Admin Login</span>
          </Link>
        )}
        <p className="px-3 text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
          Shuttle Stats · v2.0
        </p>
      </div>
    </aside>
  );
}

/**
 * 5-tab bottom navigation bar on mobile (< md).
 * Palette/theme and auth live in MobileHeader so every tab gets generous width and 48px+ height.
 */
export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-sidebar/95 backdrop-blur-xl border-t border-sidebar-border"
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 6px)" }}
    >
      <ul className="grid grid-cols-5 w-full">
        {primaryNavItems.map((item) => {
          const isActive =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-1 px-1 py-2 min-h-14 transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {isActive && (
                  <span
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-accent"
                    aria-hidden="true"
                  />
                )}
                <item.Icon
                  className={cn(
                    "size-5 shrink-0",
                    isActive ? "text-foreground" : "text-muted-foreground"
                  )}
                  strokeWidth={isActive ? 2 : 1.6}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    "text-[10px] leading-none tracking-wide",
                    isActive && "font-semibold"
                  )}
                >
                  {item.shortLabel}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
