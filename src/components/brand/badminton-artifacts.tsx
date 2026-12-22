import { cn } from "@/lib/utils";

/**
 * Web-exclusive Shuttle Stats brand mark:
 * An architectural stringed badminton racket oval intersecting a crisp feather
 * shuttlecock reticle, with the accent sweet-spot cork at center.
 */
export function RacketShuttleCrest({
  size = 24,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      {/* Racket head oval */}
      <ellipse
        cx={20}
        cy={16.5}
        rx={11.5}
        ry={13.5}
        stroke="currentColor"
        strokeWidth={2.2}
      />
      {/* Orthogonal string bed (subtle) */}
      <g stroke="currentColor" strokeOpacity={0.34} strokeWidth={1}>
        <line x1={15} y1={4.5} x2={15} y2={28.5} />
        <line x1={20} y1={3} x2={20} y2={30} />
        <line x1={25} y1={4.5} x2={25} y2={28.5} />
        <line x1={9.5} y1={11.5} x2={30.5} y2={11.5} />
        <line x1={8.8} y1={16.5} x2={31.2} y2={16.5} />
        <line x1={9.8} y1={21.5} x2={30.2} y2={21.5} />
      </g>
      {/* T-joint & handle shaft */}
      <path
        d="M17.5 30 L20 33 L22.5 30 M20 33 L20 38"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Shuttlecock silhouette resting on the sweet spot */}
      <path
        d="M15.8 11.2 L18.4 17.6 H21.6 L24.2 11.2"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={20} cy={19.4} r={2.8} fill="var(--accent)" />
    </svg>
  );
}

/**
 * Wide-format broadcast BWF badminton court schematic (13.4m x 6.1m) with subtle
 * technical callouts — designed exclusively for web hero strips and session banners.
 */
export function BroadcastCourtBlueprint({
  className,
  showSpecs = true,
  opacity = 0.1,
}: {
  className?: string;
  showSpecs?: boolean;
  opacity?: number;
}) {
  return (
    <svg
      viewBox="0 0 670 305"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={cn("pointer-events-none select-none text-foreground", className)}
    >
      <g
        stroke="currentColor"
        strokeOpacity={opacity}
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      >
        {/* Outer doubles court (13.4m x 6.1m scaled x50) */}
        <rect x={10} y={10} width={650} height={285} />
        {/* Singles side tramlines (0.46m -> ~22px) */}
        <line x1={10} y1={32} x2={660} y2={32} />
        <line x1={10} y1={273} x2={660} y2={273} />
        {/* Doubles long service lines (0.76m -> ~37px) */}
        <line x1={47} y1={10} x2={47} y2={295} />
        <line x1={623} y1={10} x2={623} y2={295} />
        {/* Short service lines (1.98m from net -> ~96px from center 335) */}
        <line x1={239} y1={10} x2={239} y2={295} />
        <line x1={431} y1={10} x2={431} y2={295} />
        {/* Center service lines */}
        <line x1={10} y1={152.5} x2={239} y2={152.5} />
        <line x1={431} y1={152.5} x2={660} y2={152.5} />
      </g>
      {/* Center net tape + posts */}
      <line
        x1={335}
        y1={4}
        x2={335}
        y2={301}
        stroke="var(--accent)"
        strokeOpacity={opacity * 2.2}
        strokeWidth={1.5}
        strokeDasharray="6 4"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={335} cy={10} r={3} fill="var(--accent)" fillOpacity={opacity * 2.4} />
      <circle cx={335} cy={295} r={3} fill="var(--accent)" fillOpacity={opacity * 2.4} />

      {showSpecs && (
        <g
          fill="currentColor"
          fillOpacity={opacity * 2.2}
          fontFamily="var(--font-mono), monospace"
          fontSize={9}
          letterSpacing="0.16em"
        >
          <text x={56} y={25}>DOUBLES TRAMLINE</text>
          <text x={343} y={25}>NET · 1.55M</text>
          <text x={552} y={288}>13.4M × 6.1M</text>
        </g>
      )}
    </svg>
  );
}

/* ── Web-Exclusive Technical Seed Shields (Ranks #1, #2, #3) ────────────── */

export type SeedRank = 1 | 2 | 3;

const SEED_STYLES = {
  1: {
    border: "var(--color-elo)",
    bg: "color-mix(in oklch, var(--color-elo) 16%, transparent)",
    text: "var(--color-elo)",
    label: "Top Seed #1",
  },
  2: {
    border: "var(--muted-foreground)",
    bg: "color-mix(in oklch, var(--foreground) 9%, transparent)",
    text: "var(--foreground)",
    label: "2nd Seed #2",
  },
  3: {
    border: "var(--color-temp)",
    bg: "color-mix(in oklch, var(--color-temp) 14%, transparent)",
    text: "var(--color-temp)",
    label: "3rd Seed #3",
  },
} as const;

/**
 * Technical badminton seed chevron badge with feather-notch corners
 * (distinct from mobile's ribbon medals).
 */
export function FlightSeedBadge({
  rank,
  className,
}: {
  rank: SeedRank;
  className?: string;
}) {
  const s = SEED_STYLES[rank];
  return (
    <span
      role="img"
      aria-label={s.label}
      className={cn(
        "inline-flex items-center justify-center relative size-7 sm:size-8 font-mono text-xs sm:text-sm font-bold tabular-nums shrink-0",
        className
      )}
      style={{
        color: s.text,
        backgroundColor: s.bg,
        border: `1px solid color-mix(in oklch, ${s.border} 55%, transparent)`,
        clipPath:
          rank === 1
            ? "polygon(12% 0%, 88% 0%, 100% 25%, 100% 78%, 50% 100%, 0% 78%, 0% 25%)"
            : "polygon(0% 0%, 100% 0%, 100% 80%, 50% 100%, 0% 80%)",
      }}
    >
      {rank}
    </span>
  );
}

/**
 * Web-exclusive Top-Seed Apex Emblem for the all-time #1 Elo player:
 * A precision diamond string-bed reticle crowned with a shuttlecock apex.
 */
export function TopSeedApex({
  size = 20,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      role="img"
      aria-label="Club Top Seed — #1 Elo"
      className={cn("shrink-0", className)}
    >
      {/* Diamond precision reticle */}
      <polygon
        points="14,2 26,14 14,26 2,14"
        stroke="var(--color-elo)"
        strokeWidth={1.6}
        fill="color-mix(in oklch, var(--color-elo) 12%, transparent)"
      />
      {/* Mini string crosshairs */}
      <line x1={14} y1={5} x2={14} y2={23} stroke="var(--color-elo)" strokeOpacity={0.35} strokeWidth={1} />
      <line x1={5} y1={14} x2={23} y2={14} stroke="var(--color-elo)" strokeOpacity={0.35} strokeWidth={1} />
      {/* Mini shuttlecock feathers + accent cork */}
      <path
        d="M9.8 9.2 L12.5 14.8 H15.5 L18.2 9.2"
        stroke="var(--color-elo)"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={14} cy={17.2} r={2.4} fill="var(--accent)" />
    </svg>
  );
}

/**
 * Woven badminton net-tape divider separating opposing sides of the court.
 */
export function NetTapeDivider({
  label = "NET · 1.55M",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cn("flex items-center gap-2.5 my-1 select-none", className)}
      aria-hidden="true"
    >
      <div className="flex-1 h-px bg-border" />
      <div
        className="flex items-center gap-1.5 px-2 py-0.5 border border-border bg-secondary/75 font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground"
        style={{ borderRadius: "var(--radius-sm)" }}
      >
        <svg width={16} height={8} viewBox="0 0 16 8" fill="none" className="opacity-80">
          {/* Top net tape */}
          <line x1={0} y1={1} x2={16} y2={1} stroke="currentColor" strokeWidth={1.4} />
          {/* Mesh grid */}
          <path
            d="M0 4h16M0 7h16M2 1v6M6 1v6M10 1v6M14 1v6"
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeWidth={0.75}
          />
        </svg>
        <span>{label}</span>
      </div>
      <div className="flex-1 h-px bg-border" />
    </div>
  );
}

/**
 * Top-down tactical badminton court board showing player positioning in service boxes,
 * net mesh center line, and a shuttlecock flight trajectory arc.
 */
export function CourtTacticalBoard({
  side1,
  side2,
  winner,
  className,
}: {
  side1: string[];
  side2: string[];
  winner?: 1 | 2 | null;
  className?: string;
}) {
  const isSingles = side1.length === 1 && side2.length === 1;

  return (
    <div
      className={cn(
        "relative border border-border bg-secondary/40 overflow-hidden px-3 py-3 sm:px-4 sm:py-3.5",
        className
      )}
      style={{ borderRadius: "var(--radius-sm)" }}
    >
      <svg
        viewBox="0 0 420 144"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
        className="absolute inset-0 size-full text-foreground pointer-events-none"
      >
        <g stroke="currentColor" strokeOpacity={0.13} strokeWidth={1}>
          <rect x={8} y={8} width={404} height={128} />
          <line x1={8} y1={20} x2={412} y2={20} />
          <line x1={8} y1={124} x2={412} y2={124} />
          <line x1={30} y1={8} x2={30} y2={136} />
          <line x1={390} y1={8} x2={390} y2={136} />
          <line x1={148} y1={8} x2={148} y2={136} />
          <line x1={272} y1={8} x2={272} y2={136} />
          <line x1={8} y1={72} x2={148} y2={72} />
          <line x1={272} y1={72} x2={412} y2={72} />
        </g>
        {/* Shuttlecock flight arc across the net */}
        <path
          d="M 105 98 Q 210 18 315 50"
          stroke="var(--accent)"
          strokeOpacity={0.28}
          strokeWidth={1.25}
          strokeDasharray="3 4"
        />
        {/* Net line */}
        <line
          x1={210}
          y1={3}
          x2={210}
          y2={141}
          stroke="var(--accent)"
          strokeOpacity={0.6}
          strokeWidth={1.75}
          strokeDasharray="4 3"
        />
      </svg>

      <div className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div
          className={cn(
            "flex flex-col gap-1.5",
            isSingles ? "justify-center py-2" : "justify-between"
          )}
        >
          {side1.map((name, i) => (
            <div
              key={`${name}-${i}`}
              className={cn(
                "inline-flex items-center gap-1.5 px-2 py-1 border text-xs font-medium truncate w-fit max-w-full",
                winner === 1
                  ? "border-win/40 bg-win/15 text-win font-semibold"
                  : "border-border bg-card/90 text-foreground"
              )}
              style={{ borderRadius: "var(--radius-sm)" }}
            >
              <span
                className="size-1.5 rounded-full shrink-0"
                style={{
                  backgroundColor: winner === 1 ? "var(--color-win)" : "var(--accent)",
                }}
                aria-hidden="true"
              />
              <span className="truncate">{name}</span>
            </div>
          ))}
        </div>

        <span
          className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] px-1.5 py-0.5 bg-card/95 border border-border text-muted-foreground"
          style={{ borderRadius: "var(--radius-sm)" }}
        >
          NET
        </span>

        <div
          className={cn(
            "flex flex-col gap-1.5 items-end",
            isSingles ? "justify-center py-2" : "justify-between"
          )}
        >
          {side2.map((name, i) => (
            <div
              key={`${name}-${i}`}
              className={cn(
                "inline-flex items-center gap-1.5 px-2 py-1 border text-xs font-medium truncate w-fit max-w-full",
                winner === 2
                  ? "border-win/40 bg-win/15 text-win font-semibold"
                  : "border-border bg-card/90 text-foreground"
              )}
              style={{ borderRadius: "var(--radius-sm)" }}
            >
              <span className="truncate">{name}</span>
              <span
                className="size-1.5 rounded-full shrink-0"
                style={{
                  backgroundColor: winner === 2 ? "var(--color-win)" : "var(--foreground)",
                }}
                aria-hidden="true"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Hawk-Eye "OUT" baseline graphic for 404 / out-of-bounds states:
 * shows a court tramline with a shuttle impact ring landed just outside the boundary.
 */
export function OutOfBoundsGraphic({ className }: { className?: string }) {
  return (
    <svg
      width={168}
      height={64}
      viewBox="0 0 168 64"
      fill="none"
      aria-hidden="true"
      className={cn("text-foreground", className)}
    >
      {/* Court boundary corner + tramlines */}
      <line x1={8} y1={16} x2={112} y2={16} stroke="currentColor" strokeOpacity={0.25} strokeWidth={1.5} />
      <line x1={8} y1={48} x2={112} y2={48} stroke="currentColor" strokeOpacity={0.5} strokeWidth={2.5} />
      <line x1={112} y1={8} x2={112} y2={56} stroke="currentColor" strokeOpacity={0.5} strokeWidth={2.5} />
      <line x1={92} y1={8} x2={92} y2={56} stroke="currentColor" strokeOpacity={0.22} strokeWidth={1.5} />
      {/* IN label */}
      <text
        x={58}
        y={36}
        fill="currentColor"
        fillOpacity={0.35}
        fontSize={9}
        fontFamily="var(--font-mono), monospace"
        letterSpacing="0.2em"
      >
        IN
      </text>
      {/* Impact ring & shuttle cork just outside the baseline */}
      <circle
        cx={134}
        cy={32}
        r={11}
        stroke="var(--accent)"
        strokeOpacity={0.4}
        strokeWidth={1.25}
        strokeDasharray="3 2.5"
      />
      <circle cx={134} cy={32} r={4.5} fill="var(--accent)" />
      <text
        x={150}
        y={35}
        fill="var(--accent)"
        fontSize={9}
        fontWeight="700"
        fontFamily="var(--font-mono), monospace"
        letterSpacing="0.16em"
      >
        OUT
      </text>
    </svg>
  );
}
