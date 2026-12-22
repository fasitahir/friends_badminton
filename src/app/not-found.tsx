import Link from "next/link";
import { Home, Users } from "lucide-react";
import { OutOfBoundsGraphic } from "@/components/brand/badminton-artifacts";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[55vh] text-center px-4">
      <div
        className="w-full max-w-md border border-border bg-card surface-card p-6 sm:p-8 flex flex-col items-center gap-4"
        style={{ borderRadius: "var(--radius)" }}
      >
        <OutOfBoundsGraphic />
        <div className="space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent font-semibold">
            404 · Out of Bounds
          </p>
          <h1 className="text-xl font-heading font-semibold tracking-tight">
            Shot landed wide
          </h1>
          <p className="text-sm text-muted-foreground">
            The player, session, or page you requested is outside the lines or may have been removed.
          </p>
        </div>
        <div className="flex items-center gap-2 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-sm font-medium bg-accent text-accent-foreground hover:bg-accent/90 transition-colors"
            style={{ borderRadius: "var(--radius)" }}
          >
            <Home className="size-4" aria-hidden="true" />
            <span>Back to Court</span>
          </Link>
          <Link
            href="/players"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-sm font-medium border border-border bg-background hover:border-accent text-foreground transition-colors"
            style={{ borderRadius: "var(--radius)" }}
          >
            <Users className="size-4" aria-hidden="true" />
            <span>Players</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
