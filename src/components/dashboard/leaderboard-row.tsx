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
 * Spacious 4-column grid on sm+ so player names and plain-English match records
 * always have ample room and never get clipped or crowded out of frame.
 */
const STANDINGS_GRID =
  "sm:grid sm:grid-cols-[2rem_minmax(0,1fr)_5.75rem_4.75rem] sm:items-center sm:gap-4";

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
    align: "left" | "right" = "right"
  ) => {
    const active = primaryStat === stat;
    const alignClass = align === "right" ? "text-right justify-end" : "text-left justify-start";

    if (!interactive) {
      return (
        <span
          className={cn(
            "inline-flex items-center",
            alignClass,
            active ? "text-foreground font-semibold" : "text-muted-foreground"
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
          "inline-flex items-center gap-1 cursor-pointer transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline",
          alignClass,
          active ? "text-foreground font-semibold" : "text-muted-foreground"
        )}
        aria-pressed={active}
      >
        <span>{label}</span>
        {active && (
          <span className="text-accent" aria-hidden="true">
            ↓
          </span>
        )}
      </button>
    );
  };

  return (
    <div
      className={cn(
        "hidden sm:grid px-4 sm:px-5 py-2.5 border-b border-border bg-muted/30 text-xs font-medium text-muted-foreground select-none",
        STANDINGS_GRID
      )}
    >
      <span className="text-center">#</span>
      {renderCol("Player & Match Record", "wins", "left")}
      {renderCol("Win Rate", "winRate", "right")}
      {renderCol("Elo", "elo", "right")}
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
        "group relative flex flex-col gap-3 sm:gap-4 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-border last:border-b-0",
        "hover:bg-muted/35 transition-[background-color,border-color] duration-150 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:outline-none",
        STANDINGS_GRID,
        isLeader && "animate-glow-fire",
        isCold && "animate-glow-cold"
      )}
    >
      {/* Desktop Rank Column */}
      <div className="hidden sm:flex w-8 items-center justify-center shrink-0 tabular-nums">
        {seedRank ? (
          <FlightSeedBadge rank={seedRank} />
        ) : (
          <span className="font-mono text-xs text-muted-foreground">
            {String(rank + 1).padStart(2, "0")}
          </span>
        )}
      </div>

      {/* Player Identity & Plain-English Match Record */}
      <div className="flex items-start justify-between gap-3 min-w-0">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          {/* Mobile Rank */}
          <div className="flex sm:hidden w-7 pt-1 items-center justify-center shrink-0 tabular-nums">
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
            className="size-9 sm:size-10 shrink-0 flex items-center justify-center font-heading font-semibold text-sm text-white select-none mt-0.5"
            style={{ backgroundColor: avatarColor, borderRadius: "var(--radius-sm)" }}
            aria-hidden="true"
          >
            {name.charAt(0).toUpperCase()}
          </div>

          {/* Name + Tier + Streak + Match Record */}
          <div className="flex-1 min-w-0 flex flex-col">
            <div className="flex items-center flex-wrap gap-x-2 gap-y-1">
              <span
                className={cn(
                  "break-words group-hover:text-accent transition-colors duration-150 leading-snug",
                  isLeader
                    ? "font-semibold font-heading text-base text-foreground"
                    : "font-medium text-sm sm:text-[15px] text-foreground"
                )}
              >
                {name}
              </span>
              {isEloLeader && <TopSeedApex size={15} />}
              {hasLeft && <PlayerLeftIcon leftAt={leftAt} size="sm" />}

              {tier && (
                <span
                  className="text-xs font-medium"
                  style={{ color: tier.token }}
                >
                  {tier.label}
                </span>
              )}

              {!tier && nickname && (
                <span className="text-xs text-muted-foreground">{nickname}</span>
              )}

              {isOnFire && (
                <span
                  className="inline-flex items-center font-mono text-xs font-semibold px-1.5 py-0.5 leading-none shrink-0"
                  style={{
                    color: "var(--color-win)",
                    backgroundColor: "color-mix(in oklch, var(--color-win) 13%, transparent)",
                    borderRadius: "var(--radius-sm)",
                  }}
                >
                  {winStreak}W streak
                </span>
              )}

              {isCold && (
                <span
                  className="inline-flex items-center font-mono text-xs font-semibold px-1.5 py-0.5 leading-none shrink-0"
                  style={{
                    color: "var(--cold-stripe)",
                    backgroundColor: "color-mix(in oklch, var(--cold-stripe) 13%, transparent)",
                    borderRadius: "var(--radius-sm)",
                  }}
                >
                  {lossStreak}L slump
                </span>
              )}
            </div>

            {/* Clearly understood match stats line (wraps cleanly, never clips) */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-1.5 text-xs tabular-nums">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5",
                  primaryStat === "wins" ? "text-foreground font-semibold" : "text-muted-foreground"
                )}
              >
                <span className="font-mono font-semibold text-win">{setsWon} won</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-muted-foreground">{setsLost} lost</span>
                <span className="text-muted-foreground/85">
                  ({setsPlayed} {setsPlayed === 1 ? "set" : "sets"})
                </span>
              </span>

              {recentForm && recentForm.length > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="text-muted-foreground">Last {recentForm.length}:</span>
                  <FormStrip form={recentForm} />
                </span>
              )}
            </div>

            {/* Mobile secondary stats line (shows Elo + Win % clearly without crowding) */}
            <div className="flex sm:hidden flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs font-mono tabular-nums text-muted-foreground">
              {primaryStat !== "winRate" && (
                <span>
                  Win rate:{" "}
                  <strong className="text-foreground font-semibold">
                    {setsPlayed > 0 ? `${winRate.toFixed(0)}%` : "—"}
                  </strong>
                </span>
              )}
              {primaryStat !== "elo" && roundedElo != null && (
                <span className="inline-flex items-center gap-1.5">
                  <span>
                    Elo:{" "}
                    <strong
                      className="text-foreground font-semibold"
                      style={roundedElo >= 700 ? { color: "var(--color-elo)" } : undefined}
                    >
                      {roundedElo}
                    </strong>
                  </span>
                  {elo != null && <EloTrend elo={elo} />}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Right-Aligned Primary Stat */}
        <div className="flex sm:hidden flex-col items-end shrink-0 min-w-16 pt-0.5 tabular-nums">
          {primaryStat === "elo" ? (
            <>
              <span
                className="font-mono text-lg font-bold leading-none text-foreground"
                style={
                  roundedElo != null && roundedElo >= 700
                    ? { color: "var(--color-elo)" }
                    : undefined
                }
              >
                {roundedElo ?? "—"}
              </span>
              <span className="text-xs text-muted-foreground mt-1 leading-none">Elo</span>
            </>
          ) : primaryStat === "wins" ? (
            <>
              <span className="font-mono text-lg font-bold leading-none text-win">
                {setsWon}
              </span>
              <span className="text-xs text-muted-foreground mt-1 leading-none">
                {setsWon === 1 ? "win" : "wins"}
              </span>
            </>
          ) : (
            <>
              <span className="font-mono text-lg font-bold leading-none text-foreground">
                {setsPlayed > 0 ? `${winRate.toFixed(0)}%` : "—"}
              </span>
              <div
                className="mt-1.5 h-1.5 w-14 bg-muted overflow-hidden"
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
      </div>

      {/* Desktop Column 3: Win Rate % + Visual Ratio Bar */}
      <div className="hidden sm:flex flex-col items-end gap-1.5 tabular-nums">
        <span
          className={cn(
            "font-mono leading-none",
            primaryStat === "winRate"
              ? "text-base sm:text-lg font-bold text-foreground"
              : "text-sm sm:text-base font-semibold text-foreground/90"
          )}
        >
          {setsPlayed > 0 ? `${winRate.toFixed(0)}%` : "—"}
        </span>
        <div
          className="h-1.5 w-full bg-muted overflow-hidden"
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

      {/* Desktop Column 4: Elo Rating + Trend Delta */}
      <div className="hidden sm:flex flex-col items-end gap-1 tabular-nums">
        <span
          className={cn(
            "font-mono leading-none",
            primaryStat === "elo"
              ? "text-base sm:text-lg font-bold text-foreground"
              : "text-sm sm:text-base font-semibold text-foreground/90"
          )}
          style={
            roundedElo != null && roundedElo >= 700
              ? { color: "var(--color-elo)" }
              : undefined
          }
        >
          {roundedElo ?? "—"}
        </span>
        {elo != null && <EloTrend elo={elo} />}
      </div>
    </Link>
  );
}
