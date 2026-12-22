"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SegmentError({
  error,
  reset,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  reset: () => void;
  unstable_retry?: () => void;
}) {
  useEffect(() => {
    console.error("[SegmentError]", error);
  }, [error]);

  const handleRetry = () => {
    if (typeof unstable_retry === "function") {
      unstable_retry();
    } else {
      reset();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[55vh] text-center px-4">
      <div
        className="w-full max-w-md border border-border bg-card p-6 sm:p-8 flex flex-col items-center gap-4"
        style={{ borderRadius: "var(--radius)" }}
      >
        <div
          className="size-11 flex items-center justify-center border border-destructive/30 bg-destructive/10 text-destructive"
          style={{ borderRadius: "var(--radius)" }}
        >
          <AlertTriangle className="size-5" />
        </div>
        <div className="space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            Runtime Fault
          </p>
          <h1 className="text-xl font-heading font-semibold tracking-tight">
            Unable to load this view
          </h1>
          <p className="text-sm text-muted-foreground">
            A temporary data or network error interrupted rendering. You can retry safely.
          </p>
        </div>
        {error.digest && (
          <p className="font-mono text-[10px] text-muted-foreground">
            Ref: {error.digest}
          </p>
        )}
        <div className="flex items-center gap-2 pt-2">
          <Button onClick={handleRetry} className="gap-1.5">
            <RotateCcw className="size-4" />
            Try Again
          </Button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 h-9 px-3 text-sm font-medium border border-border bg-background hover:border-accent text-foreground transition-colors"
            style={{ borderRadius: "var(--radius)" }}
          >
            <Home className="size-4" />
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
