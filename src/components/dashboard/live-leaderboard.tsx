"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EloTrend } from "./elo-trend";
import { Sparkline } from "./sparkline";
import { LeaderboardRow } from "./leaderboard-row";
import type { EnrichedPlayer } from "@/lib/supabase/types";

export function LiveLeaderboard({
  players,
  eloLeaderId,
}: {
  players: EnrichedPlayer[];
  eloLeaderId?: string | null;
}) {
  const activeRanked = [...players]
    .filter((p) => p.elo_rating && !p.has_left)
    .sort((a, b) => b.elo_rating - a.elo_rating);

  const sortedPlayers = activeRanked.slice(0, 10);

  if (sortedPlayers.length === 0) {
    return (
      <div className="px-5 py-12 text-center">
        <p className="text-sm font-medium text-foreground">No ranked players yet</p>
        <p className="text-xs text-muted-foreground mt-1">
          Elo ratings update automatically once your first ranked set is recorded.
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
        <span className="hidden sm:block w-20 text-right shrink-0">Trend</span>
        <span className="w-16 sm:w-18 text-right shrink-0">Elo</span>
      </div>

      <div className="flex flex-col">
        {sortedPlayers.map((player, idx) => (
          <LeaderboardRow
            key={player.id}
            rank={idx}
            playerId={player.id}
            name={player.name}
            nickname={player.nickname}
            elo={player.elo_rating}
            isLeader={idx === 0}
            isEloLeader={eloLeaderId ? player.id === eloLeaderId : idx === 0}
            isHighlighted={player.elo_rating >= 700}
            winStreak={player.winStreak}
            lossStreak={player.lossStreak}
            totalSets={player.totalSets}
            recentForm={player.recentForm}
            showTier
            middleSlot={
              <Sparkline
                data={player.sparkline}
                label={`${player.name} recent Elo trend`}
              />
            }
            metricPrimary={Math.round(player.elo_rating)}
            metricSecondary={<EloTrend elo={player.elo_rating} />}
          />
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-t border-border bg-muted/20 text-xs text-muted-foreground">
        <span className="tabular-nums">
          Showing top {sortedPlayers.length} of {activeRanked.length} active players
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
