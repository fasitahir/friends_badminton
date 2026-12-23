"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  LeaderboardRow,
  StandingsHeaderRow,
  type StandingsPrimaryStat,
} from "./leaderboard-row";
import type { EnrichedPlayer } from "@/lib/supabase/types";

export function LiveLeaderboard({
  players,
  eloLeaderId,
  sortBy = "winRate",
  onSortChange,
}: {
  players: EnrichedPlayer[];
  eloLeaderId?: string | null;
  sortBy?: StandingsPrimaryStat;
  onSortChange?: (stat: StandingsPrimaryStat) => void;
}) {
  const activePlayers = [...players]
    .filter((p) => !p.has_left)
    .sort((a, b) => {
      if (sortBy === "elo") {
        return (b.elo_rating ?? 0) - (a.elo_rating ?? 0);
      }
      if (sortBy === "wins") {
        return (
          (b.setsWon ?? 0) - (a.setsWon ?? 0) ||
          (b.winRate ?? 0) - (a.winRate ?? 0)
        );
      }
      // Default: Win % (players with sets played ahead of 0-set players)
      const aPlayed = a.totalSets > 0 ? 1 : 0;
      const bPlayed = b.totalSets > 0 ? 1 : 0;
      if (aPlayed !== bPlayed) return bPlayed - aPlayed;
      return (
        (b.winRate ?? 0) - (a.winRate ?? 0) ||
        (b.setsWon ?? 0) - (a.setsWon ?? 0) ||
        (b.elo_rating ?? 0) - (a.elo_rating ?? 0)
      );
    });

  const sortedPlayers = activePlayers.slice(0, 10);

  if (sortedPlayers.length === 0) {
    return (
      <div className="px-5 py-12 text-center">
        <p className="text-sm font-medium text-foreground">No active players yet</p>
        <p className="text-xs text-muted-foreground mt-1">
          Add club members and record matches to see all-time records, win rates, and Elo ratings.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <StandingsHeaderRow primaryStat={sortBy} onSortChange={onSortChange} />

      <div className="flex flex-col">
        {sortedPlayers.map((player, idx) => {
          const setsWon = player.setsWon ?? 0;
          const setsLost = player.setsLost ?? Math.max(0, player.totalSets - setsWon);
          const winRate =
            player.winRate ??
            (player.totalSets > 0 ? (setsWon / player.totalSets) * 100 : 0);

          return (
            <LeaderboardRow
              key={player.id}
              rank={idx}
              playerId={player.id}
              name={player.name}
              nickname={player.nickname}
              elo={player.elo_rating}
              isLeader={idx === 0}
              isEloLeader={Boolean(eloLeaderId && player.id === eloLeaderId)}
              setsWon={setsWon}
              setsLost={setsLost}
              setsPlayed={player.totalSets}
              winRate={winRate}
              winStreak={player.winStreak}
              lossStreak={player.lossStreak}
              recentForm={player.recentForm}
              primaryStat={sortBy}
            />
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-t border-border bg-muted/20 text-xs text-muted-foreground">
        <span className="tabular-nums">
          Top {sortedPlayers.length} of {activePlayers.length} active players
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
