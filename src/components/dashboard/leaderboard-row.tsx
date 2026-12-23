import Link from "next/link";
import { cn } from "@/lib/utils";
import { getAvatarColor } from "@/lib/player-stats";
import { getEloTier } from "@/lib/elo";
import { PlayerLeftIcon } from "@/components/players/player-left-icon";
import {
  FlightSeedBadge,
  TopSeedApex,
  type SeedRank,
} from "@/components/brand/badminton-artifacts";
import { FormStrip } from "./form-strip";

export interface LeaderboardRowProps {
  rank: number;
  playerId: string;
  name: string;
  nickname?: string | null;
  elo: number | null | undefined;
  hasLeft?: boolean | null;
  leftAt?: string | null;
  isHighlighted: boolean;
  isLeader: boolean;
  isEloLeader?: boolean;
  winStreak?: number;
  lossStreak?: number;
  totalSets?: number;
  recentForm?: ("W" | "L")[];
  showTier?: boolean;
  progressPercent?: number;
  middleSlot?: React.ReactNode;
  metricPrimary: string | number;
  metricSecondary?: React.ReactNode;
}

export function LeaderboardRow({
  rank,
  playerId,
  name,
  nickname,
  elo,
  hasLeft,
  leftAt,
  isHighlighted,
  isLeader,
  isEloLeader = false,
  winStreak = 0,
  lossStreak = 0,
  totalSets = 0,
  recentForm,
  showTier = false,
  progressPercent,
  middleSlot,
  metricPrimary,
  metricSecondary,
}: LeaderboardRowProps) {
  const isOnFire = winStreak >= 3;
  const isCold = lossStreak >= 3 && totalSets > 0 && !isLeader;
  const avatarColor = getAvatarColor(name);
  const seedRank = rank < 3 ? ((rank + 1) as SeedRank) : null;
  const tier = showTier ? getEloTier(elo) : null;

  return (
    <Link
      href={`/players/${playerId}`}
      className={cn(
        "group relative flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3 border-b border-border last:border-b-0",
        "hover:bg-muted/35 transition-[background-color,border-color] duration-150 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:outline-none",
        isLeader && "animate-glow-fire",
        isCold && "animate-glow-cold"
      )}
    >
      {/* Rank numeral */}
      <div className="w-7 flex items-center justify-center shrink-0 tabular-nums">
        {seedRank ? (
          <FlightSeedBadge rank={seedRank} />
        ) : (
          <span className="font-mono text-xs text-muted-foreground">
            {String(rank + 1).padStart(2, "0")}
          </span>
        )}
      </div>

      {/* Avatar */}
      <div
        className="size-8 shrink-0 flex items-center justify-center font-heading font-semibold text-xs text-white select-none"
        style={{ backgroundColor: avatarColor, borderRadius: "var(--radius-sm)" }}
        aria-hidden="true"
      >
        {name.charAt(0).toUpperCase()}
      </div>

      {/* Player identity */}
      <div className="flex-1 min-w-0 flex flex-col justify-center">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={cn(
              "truncate group-hover:text-accent transition-colors duration-150",
              isLeader
                ? "font-semibold font-heading text-sm sm:text-[15px] text-foreground"
                : "font-medium text-sm text-foreground"
            )}
          >
            {name}
          </span>
          {isEloLeader && <TopSeedApex size={15} />}
          {hasLeft && <PlayerLeftIcon leftAt={leftAt} size="sm" />}

          {isOnFire && (
            <span
              className="inline-flex items-center font-mono text-[10px] font-semibold px-1.5 py-0.5 shrink-0"
              style={{
                color: "var(--color-win)",
                backgroundColor: "color-mix(in oklch, var(--color-win) 12%, transparent)",
                borderRadius: "var(--radius-sm)",
              }}
              title={`${winStreak}-set win streak`}
            >
              {winStreak}W
            </span>
          )}

          {isCold && (
            <span
              className="inline-flex items-center font-mono text-[10px] font-semibold px-1.5 py-0.5 shrink-0"
              style={{
                color: "var(--cold-stripe)",
                backgroundColor: "color-mix(in oklch, var(--cold-stripe) 12%, transparent)",
                borderRadius: "var(--radius-sm)",
              }}
              title={`${lossStreak}-set losing streak`}
            >
              {lossStreak}L
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 mt-0.5 min-w-0">
          {tier && (
            <span
              className="text-[11px] font-medium truncate"
              style={{ color: tier.token }}
            >
              {tier.label}
            </span>
          )}
          {!tier && nickname && (
            <span className="text-[11px] text-muted-foreground truncate">
              {nickname}
            </span>
          )}
          {typeof progressPercent === "number" && (
            <div
              className="h-1 w-20 sm:w-24 bg-muted overflow-hidden shrink-0"
              style={{ borderRadius: "var(--radius-sm)" }}
              aria-hidden="true"
            >
              <div
                className="h-full transition-[width] duration-300 motion-reduce:transition-none"
                style={{
                  width: `${Math.min(100, Math.max(0, progressPercent))}%`,
                  backgroundColor: isHighlighted ? "var(--accent)" : "var(--foreground)",
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Last 5 sets form strip */}
      <div className="hidden md:flex items-center justify-end w-[118px] shrink-0">
        <FormStrip form={recentForm} />
      </div>

      {/* Contextual middle metric (Sparkline or W-L record) */}
      {middleSlot && (
        <div className="hidden sm:flex items-center justify-end w-20 shrink-0">
          {middleSlot}
        </div>
      )}

      {/* Primary & secondary numeric metric */}
      <div className="flex flex-col items-end shrink-0 gap-0.5 w-16 sm:w-18 tabular-nums">
        <span
          className={cn(
            "font-mono leading-none",
            isLeader
              ? "text-base sm:text-lg font-bold text-foreground"
              : "text-sm sm:text-base font-semibold text-foreground"
          )}
        >
          {metricPrimary}
        </span>
        {metricSecondary}
      </div>
    </Link>
  );
}
