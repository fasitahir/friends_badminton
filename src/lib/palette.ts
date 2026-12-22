/**
 * Palette registry — the three structural themes for Shuttle Stats.
 *
 * Hallmark diversification axes (must all differ per pair):
 *   telemetry  → dark      · grotesk-sans  · warm-red   27°
 *   glass      → mid       · rounded-sans  · cool-teal  185°
 *   journal    → light     · roman-serif   · amber      72°
 */

export type PaletteId = "telemetry" | "glass" | "journal";

export interface Palette {
  id: PaletteId;
  label: string;
  subtitle: string;
  swatchAccentLight: string;
  swatchAccentDark: string;
  swatchPaperLight: string;
  swatchPaperDark: string;
  description: string;
}

export const PALETTES: Palette[] = [
  {
    id: "telemetry",
    label: "Telemetry",
    subtitle: "Cockpit",
    swatchAccentLight: "oklch(48% 0.22 27)",
    swatchAccentDark: "oklch(56% 0.22 27)",
    swatchPaperLight: "oklch(96% 0.006 60)",
    swatchPaperDark: "oklch(11% 0.008 27)",
    description: "Sports telemetry — aviation red accent, 0px crisp borders",
  },
  {
    id: "glass",
    label: "Court Glass",
    subtitle: "Teal court",
    swatchAccentLight: "oklch(46% 0.16 186)",
    swatchAccentDark: "oklch(64% 0.17 185)",
    swatchPaperLight: "oklch(95% 0.014 190)",
    swatchPaperDark: "oklch(14% 0.020 202)",
    description: "Frosted translucent court surfaces — cool teal accent, 10px radii",
  },
  {
    id: "journal",
    label: "Journal",
    subtitle: "Parchment",
    swatchAccentLight: "oklch(48% 0.16 68)",
    swatchAccentDark: "oklch(68% 0.17 72)",
    swatchPaperLight: "oklch(94.5% 0.020 74)",
    swatchPaperDark: "oklch(13.5% 0.014 55)",
    description: "Editorial field-notes — Lora serif headings, amber ink, 3px radii",
  },
];

export const PALETTE_STORAGE_KEY = "hm-palette";
export const DEFAULT_PALETTE: PaletteId = "telemetry";
