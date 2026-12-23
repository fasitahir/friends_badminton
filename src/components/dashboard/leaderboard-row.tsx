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
import { EloTrend } from "./elo-trend";

export type StandingsPrimaryStat = "winRate" | "elo" | "wins";

/**
 * Shared responsive grid definition for StandingsHeaderRow and LeaderboardRow
 * so columns stay pixel-aligned across Monthly and All-Time tabs.
 */
const STANDINGS_GRID =
  "sm:grid sm:grid-cols-[1.75rem_minmax(0,1fr)_4.75rem_4.5rem_3.75rem] lg:grid-cols-[1.75rem_minmax(0,1fr)_4.75rem_4.5rem_6.75rem_3.75rem] sm:items-center sm:gap-3";

export function StandingsHeaderRow({
  primaryStat = "winRate",
  onSortChange,
}: {
  primaryStat?: StandingsPrimaryStat;
  onSortChange?: (stat: StandingsPrimaryStat) => void;
}) {
  const interactive = Boolean(onSortChange);

  const renderCol = (
    label: string,
    stat: StandingsPrimaryStat,
    extraClass?: string
  ) => {
    const active = primaryStat === stat;
    if (!interactive) {
      return (
        <span
          className={cn(
            "text-right",
            active ? "text-foreground font-semibold" : "text-muted-foreground",
            extraClass
          )}
        >
          {label}
        </span>
      );
    }

    return (
      <button
        type="button"
        onClick={() => onSortChange?.(stat)}
        className={cn(
          "text-right cursor-pointer transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline",
          active ? "text-foreground font-semibold" : "text-muted-foreground",
          extraClass
        )}
        aria-pressed={active}
      >
        {label}
        {active && <span className="ml-0.5 text-accent" aria-hidden="true">↓</span>}
      </button>
    );
  };

  return (
    <div
      className={cn(
        "hidden sm:grid px-4 sm:px-5 py-2 border-b border-border bg-muted/30 text-[11px] font-medium text-muted-foreground select-none",
        STANDINGS_GRID
      )}
    >
      <span className="text-center">#</span>
      <span>Player</span>
      {renderCol("Record", "wins")}
      {renderCol("Win %", "winRate")}
      <span className="hidden lg:block text-right">Last 5</span>
      {renderCol("Elo", "elo")}
    </div>
  );
}

export interface LeaderboardRowProps {
  rank: number;
  playerId: string;
  name: string;
  nickname?: string | null;
  elo: number | null | undefined;
  hasLeft?: boolean | null;
  leftAt?: string | null;
  isLeader: boolean;
  isEloLeader?: boolean;
  setsWon: number;
  setsLost: number;
  setsPlayed: number;
  winRate: number;
  winStreak?: number;
  lossStreak?: number;
  recentForm?: ("W" | "L")[];
  primaryStat?: StandingsPrimaryStat;
}

export function LeaderboardRow({
  rank,
  playerId,
  name,
  nickname,
  elo,
  hasLeft,
  leftAt,
  isLeader,
  isEloLeader = false,
  setsWon,
  setsLost,
  setsPlayed,
  winRate,
  winStreak = 0,
  lossStreak = 0,
  recentForm,
  primaryStat = "winRate",
}: LeaderboardRowProps) {
  const isOnFire = winStreak >= 3;
  const isCold = lossStreak >= 3 && setsPlayed > 0 && !isLeader;
  const avatarColor = getAvatarColor(name);
  const seedRank = rank < 3 ? ((rank + 1) as SeedRank) : null;
  const tier = elo != null ? getEloTier(elo) : null;
  const roundedElo = elo != null ? Math.round(elo) : null;
  const isHighWinRate = setsPlayed > 0 && winRate >= 65;

  return (
    <Link
      href={`/players/${playerId}`}
      className={cn(
        "group relative flex items-center gap-3 px-4 sm:px-5 py-3 border-b border-border last:border-b-0",
        "hover:bg-muted/35 transition-[background-color,border-color] duration-150 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:outline-none",
        STANDINGS_GRID,
        isLeader && "animate-glow-fire",
        isCold && "animate-glow-cold"
      )}
    >
      {/* 1. Rank */}
      <div className="w-7 flex items-center justify-center shrink-0 tabular-nums">
        {seedRank ? (
          <FlightSeedBadge rank={seedRank} />
        ) : (
          <span className="font-mono text-xs text-muted-foreground">
            {String(rank + 1).padStart(2, "0")}
          </span>
        )}
      </div>

      {/* 2. Player identity (Avatar + Name + Tier + Streak + Mobile stat summary) */}
      <div className="flex items-center gap-2.5 flex-1 min-w-0">
        <div
          className="size-8 shrink-0 flex items-center justify-center font-heading font-semibold text-xs text-white select-none"
          style={{ backgroundColor: avatarColor, borderRadius: "var(--radius-sm)" }}
          aria-hidden="true"
        >
          {name.charAt(0).toUpperCase()}
        </div>

        <div className="flex-1 min-w-0 flex flex-col">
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
            {isEloLeader && <TopSeedApex size={14} />}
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

          {/* Desktop subline: Tier or nickname */}
          <div className="hidden sm:flex items-center gap-1.5 mt-0.5 min-w-0">
            {tier ? (
              <span
                className="text-[11px] font-medium truncate"
                style={{ color: tier.token }}
              >
                {tier.label}
              </span>
            ) : nickname ? (
              <span className="text-[11px] text-muted-foreground truncate">
                {nickname}
              </span>
            ) : null}
          </div>

          {/* Mobile inline all-stats summary (Record · Sets · Elo) */}
          <div className="flex sm:hidden items-center gap-1.5 mt-0.5 text-[11px] font-mono tabular-nums text-muted-foreground truncate">
            <span>
              <strong className="text-foreground/90 font-medium">{setsWon}W</strong>–{setsLost}L
            </span>
            <span aria-hidden="true">·</span>
            <span>{setsPlayed}s</span>
            {roundedElo != null && (
              <>
                <span aria-hidden="true">·</span>
                <span style={roundedElo >= 700 ? { color: "var(--color-elo)" } : undefined}>
                  {roundedElo} Elo
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 3. Desktop: W–L Record & Sets Played */}
      <div className="hidden sm:flex flex-col items-end tabular-nums">
        <span
          className={cn(
            "font-mono text-xs leading-tight",
            primaryStat === "wins" ? "font-bold text-foreground" : "font-medium text-foreground"
          )}
        >
          <span className="text-win">{setsWon}W</span>
          <span className="text-muted-foreground/50 mx-0.5">–</span>
          <span className="text-muted-foreground">{setsLost}L</span>
        </span>
        <span className="text-[11px] font-mono text-muted-foreground leading-tight mt-0.5">
          {setsPlayed} {setsPlayed === 1 ? "set" : "sets"}
        </span>
      </div>

      {/* 4. Desktop: Win Rate % + Visual Ratio Bar */}
      <div className="hidden sm:flex flex-col items-end gap-1 tabular-nums">
        <span
          className={cn(
            "font-mono leading-none",
            primaryStat === "winRate"
              ? "text-sm font-bold text-foreground"
              : "text-xs font-semibold text-foreground/90"
          )}
        >
          {setsPlayed > 0 ? `${winRate.toFixed(0)}%` : "—"}
        </span>
        <div
          className="h-1 w-full bg-muted overflow-hidden"
          style={{ borderRadius: "var(--radius-sm)" }}
          aria-hidden="true"
        >
          <div
            className="h-full transition-[width] duration-300 motion-reduce:transition-none"
            style={{
              width: `${setsPlayed > 0 ? Math.min(100, Math.max(0, winRate)) : 0}%`,
              backgroundColor: isHighWinRate ? "var(--accent)" : "var(--foreground)",
            }}
          />
        </div>
      </div>

      {/* 5. Large Desktop: Last 5 Sets Form Strip */}
      <div className="hidden lg:flex items-center justify-end">
        <FormStrip form={recentForm} />
      </div>

      {/* 6. Desktop: Elo Rating + Trend Delta */}
      <div className="hidden sm:flex flex-col items-end tabular-nums">
        <span
          className={cn(
            "font-mono leading-none",
            primaryStat === "elo"
              ? "text-sm font-bold text-foreground"
              : "text-xs font-semibold text-foreground/90"
          )}
          style={
            roundedElo != null && (roundedElo >= 700 || primaryStat === "elo")
              ? { color: roundedElo >= 700 ? "var(--color-elo)" : undefined }
              : undefined
          }
        >
          {roundedElo ?? "—"}
        </span>
        {elo != null && (
          <div className="mt-0.5 leading-none">
            <EloTrend elo={elo} />
          </div>
        )}
      </div>

      {/* Mobile right-aligned primary metric */}
      <div className="flex sm:hidden flex-col items-end shrink-0 w-14 tabular-nums">
        {primaryStat === "elo" ? (
          <>
            <span
              className="font-mono text-sm font-bold leading-none text-foreground"
              style={roundedElo != null && roundedElo >= 700 ? { color: "var(--color-elo)" } : undefined}
            >
              {roundedElo ?? "—"}
            </span>
            <span className="text-[10px] font-mono text-muted-foreground mt-1 leading-none">
              {setsPlayed > 0 ? `${winRate.toFixed(0)}%` : "—"}
            </span>
          </>
        ) : primaryStat === "wins" ? (
          <>
            <span className="font-mono text-sm font-bold leading-none text-win">
              {setsWon}W
            </span>
            <span className="text-[10px] font-mono text-muted-foreground mt-1 leading-none">
              {setsPlayed > 0 ? `${winRate.toFixed(0)}%` : "—"}
            </span>
          </>
        ) : (
          <>
            <span className="font-mono text-sm font-bold leading-none text-foreground">
              {setsPlayed > 0 ? `${winRate.toFixed(0)}%` : "—"}
            </span>
            <div
              className="mt-1.5 h-1 w-12 bg-muted overflow-hidden"
              style={{ borderRadius: "var(--radius-sm)" }}
              aria-hidden="true"
            >
              <div
                className="h-full"
                style={{
                  width: `${setsPlayed > 0 ? Math.min(100, Math.max(0, winRate)) : 0}%`,
                  backgroundColor: isHighWinRate ? "var(--accent)" : "var(--foreground)",
                }}
              />
            </div>
          </>
        )}
      </div>
    </Link>
  );
}
