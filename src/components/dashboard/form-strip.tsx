import { cn } from "@/lib/utils";

interface FormStripProps {
  form?: ("W" | "L")[];
  size?: "sm" | "md";
  className?: string;
}

/**
 * Compact 5-set badminton form strip (oldest -> newest) using semantic win/loss tokens.
 */
export function FormStrip({ form, size = "sm", className }: FormStripProps) {
  if (!form || form.length === 0) {
    return (
      <span
        className={cn("font-mono text-xs text-muted-foreground/60 select-none", className)}
        aria-label="No recent sets"
      >
        —
      </span>
    );
  }

  return (
    <div
      className={cn("inline-flex items-center gap-1 shrink-0", className)}
      role="img"
      aria-label={`Last ${form.length} sets: ${form.join(", ")}`}
    >
      {form.map((res, idx) => {
        const isWin = res === "W";
        return (
          <span
            key={idx}
            className={cn(
              "inline-flex items-center justify-center font-mono font-semibold leading-none select-none",
              size === "sm" ? "size-5 text-[10px]" : "size-6 text-[11px]"
            )}
            style={{
              borderRadius: "var(--radius-sm)",
              color: isWin ? "var(--color-win)" : "var(--color-loss)",
              backgroundColor: isWin
                ? "color-mix(in oklch, var(--color-win) 13%, transparent)"
                : "color-mix(in oklch, var(--color-loss) 12%, transparent)",
              border: `1px solid color-mix(in oklch, ${
                isWin ? "var(--color-win)" : "var(--color-loss)"
              } 28%, transparent)`,
            }}
          >
            {res}
          </span>
        );
      })}
    </div>
  );
}
