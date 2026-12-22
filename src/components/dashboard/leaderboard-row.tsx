import Link from "next/link";
import { Flame, Snowflake } from "lucide-react";
import { cn } from "@/lib/utils";
import { getAvatarColor } from "@/lib/player-stats";
import { EloBadge } from "@/components/ui/elo-badge";
import { PlayerLeftIcon } from "@/components/players/player-left-icon";
import {
  FlightSeedBadge,
  TopSeedApex,
  type SeedRank,
} from "@/components/brand/badminton-artifacts";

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
  subtitle?: string;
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
  subtitle,
  progressPercent,
  middleSlot,
  metricPrimary,
  metricSecondary,
}: LeaderboardRowProps) {
  const isOnFire = winStreak >= 3;
  const isCold = lossStreak >= 3 && totalSets > 0 && !isLeader;
  const avatarColor = getAvatarColor(name);
  const seedRank = rank < 3 ? ((rank + 1) as SeedRank) : null;

  return (
    <Link
      href={`/players/${playerId}`}
      className={cn(
        "group relative flex items-center gap-2.5 sm:gap-4 px-3 sm:px-4 py-3.5 border-b border-border last:border-b-0",
        "hover:bg-muted/40 transition-[background-color,border-color] duration-150 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:outline-none",
        isLeader && "animate-glow-fire",
        isCold && "animate-glow-cold"
      )}
    >
      {isHighlighted && !isLeader && !isCold && (
        <span className="absolute left-0 inset-y-0 w-0.5 bg-accent" aria-hidden="true" />
      )}

      {/* Rank: technical seed shield for top 3, clean mono numeral below */}
      <div className="w-7 sm:w-8 flex items-center justify-center shrink-0 tabular-nums">
        {seedRank ? (
          <FlightSeedBadge rank={seedRank} />
        ) : (
          <span className="font-mono text-xs sm:text-sm text-muted-foreground">
            {rank + 1}.
          </span>
        )}
      </div>

      {/* Semantic OKLCH avatar square */}
      <div
        className="size-8 sm:size-9 shrink-0 flex items-center justify-center font-heading font-bold text-sm text-white select-none"
        style={{ backgroundColor: avatarColor, borderRadius: "var(--radius-sm)" }}
        aria-hidden="true"
      >
        {name.charAt(0).toUpperCase()}
      </div>

      {/* Identity + TopSeedApex + single streak badge + optional progress bar */}
      <div className="flex-1 min-w-0 flex flex-col justify-center">
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          <span
            className={cn(
              "truncate group-hover:text-accent transition-colors duration-150",
              isLeader
                ? "font-bold font-heading text-base sm:text-lg tracking-tight text-foreground"
                : isHighlighted
                  ? "font-semibold font-heading text-sm sm:text-base tracking-tight text-foreground"
                  : "font-medium text-sm sm:text-base text-foreground"
            )}
          >
            {name}
          </span>
          {isEloLeader && <TopSeedApex size={18} />}
          {hasLeft && <PlayerLeftIcon leftAt={leftAt} size="sm" />}
          <EloBadge elo={elo} size="xs" />

          {isOnFire && (
            <span
              className="inline-flex items-center gap-0.5 font-mono text-[10px] font-semibold px-1.5 py-0.5 border shrink-0"
              style={{
                color: "var(--accent)",
                borderColor: "color-mix(in oklch, var(--accent) 35%, transparent)",
                backgroundColor: "color-mix(in oklch, var(--accent) 10%, transparent)",
                borderRadius: "var(--radius-sm)",
              }}
              title={`${winStreak} set win streak`}
            >
              <Flame className="size-2.5 shrink-0" aria-hidden="true" />
              <span>{winStreak}W</span>
            </span>
          )}

          {isCold && (
            <span
              className="inline-flex items-center gap-0.5 font-mono text-[10px] font-semibold px-1.5 py-0.5 border shrink-0"
              style={{
                color: "var(--cold-stripe)",
                borderColor: "color-mix(in oklch, var(--cold-stripe) 35%, transparent)",
                backgroundColor: "color-mix(in oklch, var(--cold-stripe) 10%, transparent)",
                borderRadius: "var(--radius-sm)",
              }}
              title={`${lossStreak} set loss streak`}
            >
              <Snowflake className="size-2.5 shrink-0" aria-hidden="true" />
              <span>{lossStreak}L</span>
            </span>
          )}
        </div>

        {(subtitle || nickname) && (
          <p className="text-[11px] font-mono text-muted-foreground uppercase truncate mt-0.5">
            {subtitle ?? nickname}
          </p>
        )}

        {typeof progressPercent === "number" && (
          <div className="mt-2 h-1 w-full bg-muted overflow-hidden" style={{ borderRadius: "var(--radius-sm)" }}>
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

      {/* Optional middle slot (e.g., SVG Sparkline on Elo leaderboard) */}
      {middleSlot && <div className="hidden sm:flex shrink-0 px-1">{middleSlot}</div>}

      {/* Primary & secondary numeric metric */}
      <div className="flex flex-col items-end shrink-0 gap-0.5 min-w-14 sm:min-w-20 tabular-nums">
        <span
          className={cn(
            "font-mono leading-none",
            isLeader
              ? "text-xl sm:text-2xl font-bold text-foreground"
              : isHighlighted
                ? "text-lg sm:text-xl font-bold text-foreground"
                : "text-base sm:text-lg font-medium text-foreground"
          )}
        >
          {metricPrimary}
        </span>
        {metricSecondary}
      </div>
    </Link>
  );
}
