"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { LeaderboardRow } from "./leaderboard-row";
import type { AllTimeStat } from "@/lib/supabase/types";

interface MonthlyEntry {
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
  availableMonths: string[];
  initialMonth: string;
  initialEntries: MonthlyEntry[];
  allTimeStats: AllTimeStat[];
  eloLeaderId?: string | null;
}

function formatMonthLabel(ym: string) {
  const [y, m] = ym.split("-");
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

export function MonthlyLeaderboard({
  availableMonths,
  initialMonth,
  initialEntries,
  allTimeStats,
  eloLeaderId,
}: MonthlyLeaderboardProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>(initialMonth);
  const [entries, setEntries] = useState<MonthlyEntry[]>(initialEntries);
  const [loading, setLoading] = useState(false);

  async function handleMonthChange(val: string) {
    setSelectedMonth(val);
    setLoading(true);
    try {
      const res = await fetch(`/api/monthly-leaderboard?month=${encodeURIComponent(val)}`);
      if (res.ok) {
        const data = await res.json();
        setEntries(data);
      } else {
        setEntries([]);
      }
    } catch {
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }

  const eligible = loading ? [] : entries.filter((e) => !e.player?.is_temporary);
  const displayedStats = eligible.slice(0, 10);

  return (
    <div className="flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between pb-3 border-b border-border mb-4 gap-3">
        <h2 className="text-xs font-mono uppercase tracking-[0.2em] text-muted-foreground font-semibold">
          Monthly Win Rate
        </h2>

        <Select
          value={selectedMonth}
          onValueChange={(val) => handleMonthChange(val ?? initialMonth)}
        >
          <SelectTrigger
            id="leaderboard-month-select"
            aria-label="Select leaderboard month"
            className="h-9 text-xs font-mono uppercase w-48 bg-card border-border focus:ring-2 focus:ring-ring"
          >
            <SelectValue placeholder="Select period" />
          </SelectTrigger>
          <SelectContent className="border-border font-mono text-xs uppercase">
            {availableMonths.map((m) => (
              <SelectItem key={m} value={m}>
                {formatMonthLabel(m)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div
        className="border border-border bg-card surface-card overflow-hidden"
        style={{ borderRadius: "var(--radius)" }}
      >
        {loading && (
          <div className="flex flex-col divide-y divide-border p-3 gap-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        )}

        {!loading && displayedStats.length === 0 && (
          <div className="py-10 text-xs font-mono text-muted-foreground uppercase text-center">
            No matches recorded for {formatMonthLabel(selectedMonth)}
          </div>
        )}

        {!loading &&
          displayedStats.map((entry, idx) => {
            const allTime = allTimeStats.find((a) => a.id === entry.player_id);
            return (
              <LeaderboardRow
                key={entry.player_id}
                rank={idx}
                playerId={entry.player_id}
                name={entry.player?.name ?? entry.player_id}
                elo={entry.player?.elo_rating}
                hasLeft={entry.player?.has_left}
                leftAt={entry.player?.left_at}
                isLeader={idx === 0}
                isEloLeader={Boolean(eloLeaderId && entry.player_id === eloLeaderId)}
                isHighlighted={entry.win_rate >= 65}
                winStreak={allTime?.winStreak ?? 0}
                lossStreak={allTime?.lossStreak ?? 0}
                totalSets={allTime?.totalSets ?? 0}
                subtitle={idx === 0 ? "Monthly Leader" : undefined}
                progressPercent={entry.win_rate}
                metricPrimary={`${entry.win_rate.toFixed(0)}%`}
                metricSecondary={
                  <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                    {entry.sets_won}W / {entry.sets_lost}L
                  </span>
                }
              />
            );
          })}
      </div>

      {!loading && eligible.length > 0 && (
        <div className="mt-3 flex justify-end">
          <Link
            href="/players"
            className="inline-flex items-center gap-1 text-xs font-mono uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
          >
            <span>View full roster</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}
