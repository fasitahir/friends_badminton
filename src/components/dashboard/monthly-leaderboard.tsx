"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { LeaderboardRow } from "./leaderboard-row";
import type { AllTimeStat } from "@/lib/supabase/types";

export interface MonthlyBoardEntry {
  player_id: string;
  sets_played: number;
  sets_won: number;
  sets_lost: number;
  win_rate: number;
  player: {
    id: string;
    name: string;
    nickname: string | null;
    elo_rating?: number | null;
    has_left?: boolean | null;
    left_at?: string | null;
    is_temporary?: boolean | null;
  };
}

interface MonthlyLeaderboardProps {
  monthLabel: string;
  entries: MonthlyBoardEntry[];
  loading: boolean;
  allTimeStats: AllTimeStat[];
  eloLeaderId?: string | null;
}

export function MonthlyLeaderboard({
  monthLabel,
  entries,
  loading,
  allTimeStats,
  eloLeaderId,
}: MonthlyLeaderboardProps) {
  const eligible = loading ? [] : entries.filter((e) => !e.player?.is_temporary);
  const displayedStats = eligible.slice(0, 10);

  if (loading) {
    return (
      <div className="flex flex-col divide-y divide-border p-4 gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (displayedStats.length === 0) {
    return (
      <div className="px-5 py-12 text-center">
        <p className="text-sm font-medium text-foreground">
          No sets logged for {monthLabel}
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Switch months above or record a matchday session to populate monthly standings.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {/* Column header row */}
      <div
        className="flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-2 border-b border-border bg-muted/30 text-[11px] font-medium text-muted-foreground"
        aria-hidden="true"
      >
        <span className="w-7 text-center shrink-0">#</span>
        <span className="flex-1 min-w-0">Player</span>
        <span className="hidden md:block w-[118px] text-right shrink-0">Last 5</span>
        <span className="hidden sm:block w-20 text-right shrink-0">Record</span>
        <span className="w-16 sm:w-18 text-right shrink-0">Win %</span>
      </div>

      <div className="flex flex-col">
        {displayedStats.map((entry, idx) => {
          const allTime = allTimeStats.find((a) => a.id === entry.player_id);
          return (
            <LeaderboardRow
              key={entry.player_id}
              rank={idx}
              playerId={entry.player_id}
              name={entry.player?.name ?? entry.player_id}
              nickname={entry.player?.nickname}
              elo={entry.player?.elo_rating}
              hasLeft={entry.player?.has_left}
              leftAt={entry.player?.left_at}
              isLeader={idx === 0}
              isEloLeader={Boolean(eloLeaderId && entry.player_id === eloLeaderId)}
              isHighlighted={entry.win_rate >= 65}
              winStreak={allTime?.winStreak ?? 0}
              lossStreak={allTime?.lossStreak ?? 0}
              totalSets={allTime?.totalSets ?? 0}
              recentForm={allTime?.recentForm}
              progressPercent={entry.win_rate}
              middleSlot={
                <span className="text-xs font-mono tabular-nums text-muted-foreground">
                  {entry.sets_won}W–{entry.sets_lost}L
                </span>
              }
              metricPrimary={`${entry.win_rate.toFixed(0)}%`}
              metricSecondary={
                <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                  {entry.sets_played} {entry.sets_played === 1 ? "set" : "sets"}
                </span>
              }
            />
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-t border-border bg-muted/20 text-xs text-muted-foreground">
        <span className="tabular-nums">
          Showing top {displayedStats.length} of {eligible.length} players in {monthLabel}
        </span>
        <Link
          href="/players"
          className="inline-flex items-center gap-1 font-medium text-foreground hover:text-accent transition-colors"
        >
          <span>Full roster</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
