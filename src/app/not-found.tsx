import Link from "next/link";
import { Compass, Home, Users } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[55vh] text-center px-4">
      <div
        className="w-full max-w-md border border-border bg-card p-6 sm:p-8 flex flex-col items-center gap-4"
        style={{ borderRadius: "var(--radius)" }}
      >
        <div
          className="size-11 flex items-center justify-center border border-border bg-muted text-muted-foreground"
          style={{ borderRadius: "var(--radius)" }}
        >
          <Compass className="size-5" />
        </div>
        <div className="space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            404 · Not Found
          </p>
          <h1 className="text-xl font-heading font-semibold tracking-tight">
            Record not found
          </h1>
          <p className="text-sm text-muted-foreground">
            The player, session, or page you requested does not exist or may have been removed.
          </p>
        </div>
        <div className="flex items-center gap-2 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-sm font-medium bg-accent text-accent-foreground hover:bg-accent/90 transition-colors"
            style={{ borderRadius: "var(--radius)" }}
          >
            <Home className="size-4" />
            Dashboard
          </Link>
          <Link
            href="/players"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-sm font-medium border border-border bg-background hover:border-accent text-foreground transition-colors"
            style={{ borderRadius: "var(--radius)" }}
          >
            <Users className="size-4" />
            Players
          </Link>
        </div>
      </div>
    </div>
  );
}
