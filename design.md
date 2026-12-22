# Design — Shuttle Stats (friends_badminton)

A locked design system for this app. Every page redesign reads this file before
emitting code. Do not regenerate per page — extend or amend this file when the
system needs to grow.

<!-- Hallmark · genre: atmospheric · macrostructure-family: Workbench (app) · design-system: design.md · designed-as-app -->

---

## Genre
atmospheric (dark sports telemetry; muted surfaces; glow-accent data voice)

---

## Multi-palette system

Three structural palettes selectable by the user at runtime via `[data-theme]` on `<html>`.
All three share the same macrostructure, spacing, and motion rules.

| Palette       | data-theme  | Paper band                      | Accent hue   | Display face       | Radius |
|---------------|-------------|---------------------------------|--------------|--------------------|--------|
| Telemetry     | (default)   | dark oklch(11% 0.008 27)        | red 27°      | Space Grotesk      | 0px    |
| Court Glass   | glass       | light teal oklch(97% 0.008 185) | teal 185°    | Plus Jakarta Sans  | 10px   |
| Field Journal | journal     | parchment oklch(96% 0.018 72)   | amber 72°    | Lora (serif)       | 3px    |

---

## Macrostructure family
- **App pages:** Workbench — data-dense split layout, desktop sidebar navigation, elevated card surfaces.
- **Responsive shell:** Desktop `Sidebar` (with admin `Scheduler` link); mobile `MobileHeader` (brand, Palette/Theme popover, admin controls) + 5-tab `MobileNav` (`Home`, `Sessions`, `Players`, `Stats`, `Records`).

---

## Theme

### Surface elevation & Court Glass translucency
- `--card` and `--popover` are distinctly elevated from `--background` across all 3 palettes and both light/dark modes.
- In `Court Glass` (`html[data-theme="glass"]`), `.surface-card` applies frosted translucency (`backdrop-filter: blur(12px)`) over a subtle radial-tinted canvas.

### Semantic Elo tier tokens (WCAG AA across light & dark)
`--tier-legend`, `--tier-grandmaster`, `--tier-master`, `--tier-expert`, `--tier-club`, `--tier-beginner`, `--tier-rookie`, `--tier-backyard` paired with `lucide-react` icons in `EloBadge` (no raw Tailwind colors or emojis).

### Avatar hue tokens (8 perceptual OKLCH steps, theme-aware)
`--color-avatar-a` through `--color-avatar-h`
Defined in `globals.css` for every palette block. Player profile, directory, and leaderboard avatars use these solid colour squares (no Tailwind gradients).

---

## Typography

- **Display / Headings:** overrides `--font-heading` per palette (`Space Grotesk` / `Plus Jakarta Sans` / `Lora`) so both `h1–h6` and `.font-heading` switch cleanly.
  - always `font-style: normal` (roman only — no italic headers)
- **Body:** Geist (`GeistSans`)
- **Mono / data:** Geist Mono — all numeric readouts, tabular data, timestamps
- **Tabular numerics:** `font-variant-numeric: tabular-nums` on every column of numbers

---

## Spacing
4-point named scale (`--space-3xs` .. `--space-3xl`).

---

## Motion

- **Easings:** `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)` (primary)
- **Animate:** `transform` and `opacity` only. Never layout properties or `box-shadow` keyframes.
- **Reduced-motion:** collapse all animation to static or `<=150ms` opacity crossfade.
- **No:** `transition-all`, `hover:scale-*`, scroll-triggered stagger on lists, bounce easings.

---

## Microinteractions stance

- **Silent success** — no celebratory toasts for visible state changes.
- **Focus rings:** appear instantly (never animated). `focus-visible` on every interactive element.
- **Hover signal:** single signal — border-colour shift to `var(--accent)` OR background tint.
- **Touch targets:** minimum 44px on primary mobile/courtside controls; no hover-only hidden actions without `focus-visible`/`group-focus-within` support.

---

## CTA voice

- **Primary:** `bg-accent text-accent-foreground`, shape via `var(--radius)`.
- **Secondary:** `border border-border hover:border-accent text-foreground`.
- **Destructive:** always aviation red `oklch(48% 0.22 27)` / `oklch(62% 0.22 27)` regardless of palette.

---

## What pages MUST share

- `Sidebar` + `MobileHeader` + 5-tab `MobileNav` shell.
- Accent on nav hairline and primary CTAs only (`<=5%` per viewport).
- Display + body + mono font trio.
- `var(--radius)` / `var(--radius-sm)` for all interactive elements.
- `lucide-react` iconography (no raw emojis or ad-hoc inline SVGs).
- `font-style: normal` on all headings.

---

## Exports

All active CSS variables live in `src/app/globals.css`.
