import { cn } from "@/lib/utils";

interface FormStripProps {
  form?: ("W" | "L")[];
  size?: "sm" | "md";
  className?: string;
}

/**
 * Accessible 5-set badminton form strip (oldest -> newest) using semantic win/loss tokens.
 */
export function FormStrip({ form, size = "sm", className }: FormStripProps) {
  if (!form || form.length === 0) {
    return null;
  }

  const spokenForm = form.map((r) => (r === "W" ? "Won" : "Lost")).join(", ");

  return (
    <div
      className={cn("inline-flex items-center gap-1 shrink-0", className)}
      role="img"
      aria-label={`Last ${form.length} sets: ${spokenForm}`}
    >
      {form.map((res, idx) => {
        const isWin = res === "W";
        return (
          <span
            key={idx}
            className={cn(
              "inline-flex items-center justify-center font-mono font-semibold leading-none select-none",
              size === "sm" ? "size-5 text-[11px]" : "size-6 text-xs"
            )}
            style={{
              borderRadius: "var(--radius-sm)",
              color: isWin ? "var(--color-win)" : "var(--color-loss)",
              backgroundColor: isWin
                ? "color-mix(in oklch, var(--color-win) 14%, transparent)"
                : "color-mix(in oklch, var(--color-loss) 13%, transparent)",
              border: `1px solid color-mix(in oklch, ${
                isWin ? "var(--color-win)" : "var(--color-loss)"
              } 32%, transparent)`,
            }}
          >
            {res}
          </span>
        );
      })}
    </div>
  );
}
