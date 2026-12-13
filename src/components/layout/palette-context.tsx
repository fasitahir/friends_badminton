"use client";

import * as React from "react";
import {
  PaletteId,
  PALETTE_STORAGE_KEY,
  DEFAULT_PALETTE,
} from "@/lib/palette";

/* ─── Context ─────────────────────────────────────────────────────────────── */

interface PaletteContextValue {
  palette: PaletteId;
  setPalette: (id: PaletteId) => void;
}

const PaletteContext = React.createContext<PaletteContextValue>({
  palette: DEFAULT_PALETTE,
  setPalette: () => {},
});

/* ─── Provider ────────────────────────────────────────────────────────────── */

const VALID_PALETTES: readonly PaletteId[] = ["telemetry", "glass", "journal"];
const PALETTE_CHANGE_EVENT = "palette-change";

function readStoredPalette(): PaletteId {
  try {
    const stored = localStorage.getItem(PALETTE_STORAGE_KEY) as PaletteId | null;
    if (stored && VALID_PALETTES.includes(stored)) return stored;
  } catch {
    // localStorage unavailable (private browsing) — use default
  }
  return DEFAULT_PALETTE;
}

function subscribePalette(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(PALETTE_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(PALETTE_CHANGE_EVENT, onChange);
  };
}

export function PaletteProvider({ children }: { children: React.ReactNode }) {
  // localStorage is an external store: read it with useSyncExternalStore so the
  // server render (default palette) and the client hydrate without a mismatch.
  const palette = React.useSyncExternalStore(
    subscribePalette,
    readStoredPalette,
    () => DEFAULT_PALETTE
  );

  React.useEffect(() => {
    applyPalette(palette);
  }, [palette]);

  const setPalette = React.useCallback((id: PaletteId) => {
    try {
      localStorage.setItem(PALETTE_STORAGE_KEY, id);
    } catch {
      // ignore write failures
    }
    applyPalette(id);
    window.dispatchEvent(new Event(PALETTE_CHANGE_EVENT));
  }, []);

  return (
    <PaletteContext.Provider value={{ palette, setPalette }}>
      {children}
    </PaletteContext.Provider>
  );
}

/* ─── Hook ────────────────────────────────────────────────────────────────── */

export function usePalette() {
  return React.useContext(PaletteContext);
}

/* ─── DOM helper ──────────────────────────────────────────────────────────── */

/**
 * Applies the data-theme attribute to <html>.
 * "telemetry" removes the attribute entirely so the default :root tokens apply.
 */
function applyPalette(id: PaletteId) {
  if (typeof document === "undefined") return;
  if (id === "telemetry") {
    document.documentElement.removeAttribute("data-theme");
  } else {
    document.documentElement.setAttribute("data-theme", id);
  }
}

/* ─── Inline script — block-render flash prevention ──────────────────────── */

/**
 * A tiny inline <script> that reads localStorage before React hydrates and
 * sets data-theme on <html> immediately.  Must be placed inside <head> via
 * layout.tsx so it runs synchronously before any paint.
 *
 * We export this as a string so layout.tsx can dangerouslySetInnerHTML it.
 */
export const PALETTE_SCRIPT = `(function(){try{var p=localStorage.getItem("${PALETTE_STORAGE_KEY}");if(p&&p!=="telemetry"){document.documentElement.setAttribute("data-theme",p)}}catch(e){}})();`;
