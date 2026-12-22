"use client";

import { TrendingUp, Trophy } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LiveLeaderboard } from "@/components/dashboard/live-leaderboard";
import { MonthlyLeaderboard } from "@/components/dashboard/monthly-leaderboard";
import type { MonthlyEntry } from "@/lib/monthly";
import type { AllTimeStat, EnrichedPlayer } from "@/lib/supabase/types";

interface LeaderboardTabsProps {
  players: EnrichedPlayer[];
  availableMonths: string[];
  initialMonth: string;
  initialEntries: MonthlyEntry[];
  allTimeStats: AllTimeStat[];
  eloLeaderId?: string | null;
}

export function LeaderboardTabs({
  players,
  availableMonths,
  initialMonth,
  initialEntries,
  allTimeStats,
  eloLeaderId,
}: LeaderboardTabsProps) {
  return (
    <Tabs defaultValue="winrate" className="w-full">
      <div className="flex items-center justify-between mb-4">
        <TabsList className="gap-1 p-1 h-auto">
          <TabsTrigger value="winrate" className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm">
            <TrendingUp className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Monthly Win Rate</span>
          </TabsTrigger>
          <TabsTrigger value="elo" className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm">
            <Trophy className="size-3.5 shrink-0" strokeWidth={1.75} style={{ color: "var(--color-elo)" }} aria-hidden="true" />
            <span>Elo Power Ranking</span>
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="winrate" className="mt-0">
        <MonthlyLeaderboard
          availableMonths={availableMonths}
          initialMonth={initialMonth}
          initialEntries={initialEntries}
          allTimeStats={allTimeStats}
          eloLeaderId={eloLeaderId}
        />
      </TabsContent>

      <TabsContent value="elo" className="mt-0">
        <LiveLeaderboard players={players} eloLeaderId={eloLeaderId} />
      </TabsContent>
    </Tabs>
  );
}
