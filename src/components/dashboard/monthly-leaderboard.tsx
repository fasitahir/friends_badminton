"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { LeaderboardRow, StandingsHeaderRow } from "./leaderboard-row";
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
      <StandingsHeaderRow primaryStat="winRate" />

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
              elo={entry.player?.elo_rating ?? allTime?.elo}
              hasLeft={entry.player?.has_left}
              leftAt={entry.player?.left_at}
              isLeader={idx === 0}
              isEloLeader={Boolean(eloLeaderId && entry.player_id === eloLeaderId)}
              setsWon={entry.sets_won}
              setsLost={entry.sets_lost}
              setsPlayed={entry.sets_played}
              winRate={entry.win_rate}
              winStreak={allTime?.winStreak ?? 0}
              lossStreak={allTime?.lossStreak ?? 0}
              recentForm={allTime?.recentForm}
              primaryStat="winRate"
            />
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-t border-border bg-muted/20 text-xs text-muted-foreground">
        <span className="tabular-nums">
          Top {displayedStats.length} of {eligible.length} players in {monthLabel}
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
