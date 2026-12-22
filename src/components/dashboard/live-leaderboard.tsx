"use client";

import Link from "next/link";
import { HelpCircle, ArrowRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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

  const avgElo =
    sortedPlayers.length > 0
      ? sortedPlayers.reduce((s, p) => s + p.elo_rating, 0) / sortedPlayers.length
      : 600;

  return (
    <div className="flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between pb-3 border-b border-border mb-4 gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-mono uppercase tracking-[0.2em] text-muted-foreground font-semibold">
            All-Time Elo Leaderboard
          </h2>
          <Dialog>
            <DialogTrigger
              render={
                <button
                  type="button"
                  aria-label="How Elo rating works"
                  className="text-muted-foreground hover:text-foreground cursor-pointer inline-flex items-center p-1 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <HelpCircle className="size-3.5" aria-hidden="true" />
                </button>
              }
            />
            <DialogContent className="max-w-md border border-border bg-popover text-popover-foreground">
              <DialogHeader>
                <DialogTitle className="font-heading uppercase tracking-wider text-lg">
                  Elo Parameters
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-3 text-xs font-mono text-muted-foreground mt-2">
                <div className="flex justify-between border-b border-border pb-2">
                  <span>BASE RATING</span>
                  <span className="text-foreground">600</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span>K-FACTOR MAX</span>
                  <span className="text-foreground">24</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span>UPSET WIN DELTA</span>
                  <span className="text-foreground">+13 TO +23</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span>FAVORED WIN DELTA</span>
                  <span className="text-foreground">+1 TO +11</span>
                </div>
                <p className="pt-1 text-xs leading-relaxed font-sans text-muted-foreground">
                  Ratings update per ranked set. Editing or deleting past matches recalculates historical Elo automatically.
                </p>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        <p className="text-xs font-mono text-muted-foreground uppercase tabular-nums">
          Club Avg: <span className="text-foreground font-semibold">{avgElo.toFixed(0)}</span>
        </p>
      </div>

      <div
        className="border border-border bg-card surface-card overflow-hidden"
        style={{ borderRadius: "var(--radius)" }}
      >
        {sortedPlayers.length === 0 ? (
          <div className="py-10 text-xs font-mono text-muted-foreground uppercase text-center">
            No ranked players yet
          </div>
        ) : (
          sortedPlayers.map((player, idx) => (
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
              subtitle={idx === 0 ? "Club Top Seed" : player.nickname ?? undefined}
              middleSlot={<Sparkline data={player.sparkline} label={`${player.name} recent Elo trend`} />}
              metricPrimary={Math.round(player.elo_rating)}
              metricSecondary={<EloTrend elo={player.elo_rating} />}
            />
          ))
        )}
      </div>

      {activeRanked.length > 0 && (
        <div className="mt-3 flex justify-end">
          <Link
            href="/players"
            className="inline-flex items-center gap-1 text-xs font-mono uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
          >
            <span>View all {activeRanked.length} players</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}
