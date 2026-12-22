"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { usePalette } from "./palette-context";
import { PALETTES, type PaletteId } from "@/lib/palette";

/**
 * PaletteSwitcher — 3-palette swatch strip + light/dark mode toggle.
 *
 * Uses `resolvedTheme` so toggling from `system` works on the first click,
 * and `useId()` so multiple mounted instances never duplicate DOM IDs.
 */
export function PaletteSwitcher({ className }: { className?: string }) {
  const { palette, setPalette } = usePalette();
  const { resolvedTheme, setTheme } = useTheme();
  const idPrefix = React.useId();

  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const isDark = mounted ? resolvedTheme === "dark" : false;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div
        className="grid grid-cols-3 gap-1.5"
        role="radiogroup"
        aria-label="Choose color palette"
      >
        {PALETTES.map((p) => (
          <PaletteSwatch
            key={p.id}
            id={`${idPrefix}-swatch-${p.id}`}
            palette={p.id}
            label={p.label}
            accent={isDark ? p.swatchAccentDark : p.swatchAccentLight}
            paper={isDark ? p.swatchPaperDark : p.swatchPaperLight}
            active={palette === p.id}
            onSelect={setPalette}
          />
        ))}
      </div>

      {mounted && (
        <button
          id={`${idPrefix}-mode-toggle`}
          type="button"
          onClick={() => setTheme(isDark ? "light" : "dark")}
          className={cn(
            "flex items-center justify-center gap-1.5 w-full min-h-9 px-2.5 py-1.5 text-[11px] font-mono uppercase tracking-widest",
            "text-foreground/80 hover:text-foreground transition-[color,border-color,background-color] duration-150",
            "border border-border hover:border-accent bg-background/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          )}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          style={{ borderRadius: "var(--radius)" }}
        >
          {isDark ? (
            <>
              <Moon className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Dark Mode</span>
            </>
          ) : (
            <>
              <Sun className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Light Mode</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}

function PaletteSwatch({
  id,
  palette,
  label,
  accent,
  paper,
  active,
  onSelect,
}: {
  id: string;
  palette: PaletteId;
  label: string;
  accent: string;
  paper: string;
  active: boolean;
  onSelect: (id: PaletteId) => void;
}) {
  return (
    <button
      id={id}
      type="button"
      role="radio"
      aria-checked={active}
      aria-label={`Switch to ${label} palette`}
      title={label}
      onClick={() => onSelect(palette)}
      className={cn(
        "relative flex flex-col items-center gap-1.5 px-1.5 py-2 min-h-11 transition-[color,background-color,border-color] duration-150",
        "border focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        active
          ? "border-accent bg-muted/80"
          : "border-border hover:border-ring bg-transparent"
      )}
      style={{ borderRadius: "var(--radius)" }}
    >
      <span
        aria-hidden="true"
        className="flex shrink-0 overflow-hidden border border-border/60"
        style={{
          width: 28,
          height: 18,
          background: paper,
          borderRadius: "2px",
          position: "relative",
        }}
      >
        <span
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: 4,
            background: accent,
          }}
        />
        <span
          style={{
            position: "absolute",
            left: 7,
            top: "26%",
            right: 3,
            height: 2,
            borderRadius: 1,
            background: accent,
            opacity: 0.6,
          }}
        />
        <span
          style={{
            position: "absolute",
            left: 7,
            top: "58%",
            right: 6,
            height: 2,
            borderRadius: 1,
            background: accent,
            opacity: 0.3,
          }}
        />
      </span>
      <span
        className={cn(
          "text-[9.5px] leading-tight tracking-tight font-mono w-full text-center whitespace-nowrap",
          active ? "text-foreground font-semibold" : "text-muted-foreground"
        )}
      >
        {label === "Court Glass" ? "Glass" : label}
      </span>
    </button>
  );
}
