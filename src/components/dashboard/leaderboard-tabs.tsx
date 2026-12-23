"use client";

import { useState } from "react";
import { HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { LiveLeaderboard } from "@/components/dashboard/live-leaderboard";
import {
  MonthlyLeaderboard,
  type MonthlyBoardEntry,
} from "@/components/dashboard/monthly-leaderboard";
import type { StandingsPrimaryStat } from "@/components/dashboard/leaderboard-row";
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

function formatMonthLabel(ym: string) {
  const [y, m] = ym.split("-");
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

const SORT_OPTIONS: { key: StandingsPrimaryStat; label: string }[] = [
  { key: "winRate", label: "Win %" },
  { key: "wins", label: "Wins" },
  { key: "elo", label: "Elo" },
];

export function LeaderboardTabs({
  players,
  availableMonths,
  initialMonth,
  initialEntries,
  allTimeStats,
  eloLeaderId,
}: LeaderboardTabsProps) {
  const [activeTab, setActiveTab] = useState<string>("winrate");
  const [allTimeSort, setAllTimeSort] = useState<StandingsPrimaryStat>("winRate");
  const [selectedMonth, setSelectedMonth] = useState<string>(initialMonth);
  const [entries, setEntries] = useState<MonthlyBoardEntry[]>(initialEntries);
  const [loading, setLoading] = useState(false);

  const activeRanked = players.filter((p) => p.elo_rating && !p.has_left);
  const avgElo =
    activeRanked.length > 0
      ? Math.round(
          activeRanked.reduce((sum, p) => sum + p.elo_rating, 0) / activeRanked.length
        )
      : 600;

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

  return (
    <section
      aria-label="Club Standings"
      className="border border-border bg-card surface-card overflow-hidden"
      style={{ borderRadius: "var(--radius)" }}
    >
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(String(val))}
        className="w-full gap-0"
      >
        {/* Single unified toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b border-border">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-heading text-base sm:text-lg font-semibold tracking-tight text-foreground">
              Standings
            </h2>
            <TabsList className="h-9 p-0.5 bg-secondary/80 border border-border/70">
              <TabsTrigger
                value="winrate"
                className="px-3.5 py-1.5 text-xs font-medium"
              >
                Monthly
              </TabsTrigger>
              <TabsTrigger
                value="alltime"
                className="px-3.5 py-1.5 text-xs font-medium"
              >
                All-Time
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {activeTab === "winrate" ? (
              <Select
                value={selectedMonth}
                onValueChange={(val) => handleMonthChange(val ?? initialMonth)}
              >
                <SelectTrigger
                  id="leaderboard-month-select"
                  aria-label="Select leaderboard month"
                  className="h-9 text-xs font-medium min-w-44 bg-background/70 border-border focus:ring-2 focus:ring-ring"
                  style={{ borderRadius: "var(--radius-sm)" }}
                >
                  <span data-slot="select-value" className="truncate">
                    {formatMonthLabel(selectedMonth)}
                  </span>
                </SelectTrigger>
                <SelectContent className="border-border text-xs">
                  {availableMonths.map((m) => (
                    <SelectItem key={m} value={m}>
                      {formatMonthLabel(m)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-muted-foreground hidden sm:inline">
                  Sort by
                </span>
                <div
                  className="inline-flex items-center p-0.5 bg-secondary/80 border border-border/70"
                  role="group"
                  aria-label="Sort all-time standings"
                  style={{ borderRadius: "var(--radius-sm)" }}
                >
                  {SORT_OPTIONS.map((opt) => {
                    const active = allTimeSort === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setAllTimeSort(opt.key)}
                        aria-pressed={active}
                        className={cn(
                          "px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          active
                            ? "bg-background text-foreground shadow-xs"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                        style={{ borderRadius: "var(--radius-sm)" }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <Dialog>
                  <DialogTrigger
                    render={
                      <button
                        type="button"
                        aria-label="How Elo rating works"
                        title={`Club avg Elo: ${avgElo}`}
                        className="text-muted-foreground hover:text-foreground cursor-pointer inline-flex items-center justify-center size-8 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        style={{ borderRadius: "var(--radius-sm)" }}
                      >
                        <HelpCircle className="size-4" aria-hidden="true" />
                      </button>
                    }
                  />
                  <DialogContent className="max-w-md border border-border bg-popover text-popover-foreground">
                    <DialogHeader>
                      <DialogTitle className="font-heading text-lg font-semibold tracking-tight">
                        How Club Elo Works
                      </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 text-sm text-muted-foreground mt-2">
                      <div className="flex justify-between border-b border-border pb-2">
                        <span>Club average</span>
                        <span className="font-mono text-foreground font-medium">{avgElo}</span>
                      </div>
                      <div className="flex justify-between border-b border-border pb-2">
                        <span>Starting rating</span>
                        <span className="font-mono text-foreground font-medium">600</span>
                      </div>
                      <div className="flex justify-between border-b border-border pb-2">
                        <span>Max swing per set (K-factor)</span>
                        <span className="font-mono text-foreground font-medium">24</span>
                      </div>
                      <div className="flex justify-between border-b border-border pb-2">
                        <span>Upset victory</span>
                        <span className="font-mono text-foreground font-medium">+13 to +23</span>
                      </div>
                      <div className="flex justify-between border-b border-border pb-2">
                        <span>Expected victory</span>
                        <span className="font-mono text-foreground font-medium">+1 to +11</span>
                      </div>
                      <p className="pt-1 text-xs leading-relaxed text-muted-foreground">
                        Ratings update after every ranked set. Editing or removing a past match automatically recalculates the full club rating history.
                      </p>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            )}
          </div>
        </div>

        <TabsContent value="winrate" className="mt-0">
          <MonthlyLeaderboard
            monthLabel={formatMonthLabel(selectedMonth)}
            entries={entries}
            loading={loading}
            allTimeStats={allTimeStats}
            eloLeaderId={eloLeaderId}
          />
        </TabsContent>

        <TabsContent value="alltime" className="mt-0">
          <LiveLeaderboard
            players={players}
            eloLeaderId={eloLeaderId}
            sortBy={allTimeSort}
            onSortChange={setAllTimeSort}
          />
        </TabsContent>
      </Tabs>
    </section>
  );
}
