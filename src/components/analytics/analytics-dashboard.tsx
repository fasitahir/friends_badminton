"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import type { Player, MatchWithDetails } from "@/lib/supabase/types";
import {
  computeAllPlayerStats,
  computeHeadToHead,
  computeAllPairStats,
  computePairVsPair,
  computeBestPartners,
  computeToughestOpponents,
} from "@/lib/analytics";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowUpDown, ChevronRight, Eye, EyeOff } from "lucide-react";
import { PlayerLeftIcon } from "@/components/players/player-left-icon";
import { CourtTacticalBoard } from "@/components/brand/badminton-artifacts";
import { cn } from "@/lib/utils";

const WinRateChart = dynamic(() => import("./win-rate-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-72 w-full" />,
});

interface AnalyticsDashboardProps {
  players: Player[];
  matches: MatchWithDetails[];
}

export function AnalyticsDashboard({ players, matches }: AnalyticsDashboardProps) {
  const [showTemp, setShowTemp] = useState(false);
  const [canScrollTabsRight, setCanScrollTabsRight] = useState(true);
  const tabScrollRef = useRef<HTMLDivElement>(null);

  const tempCount = players.filter((p) => p.is_temporary).length;
  const filteredPlayers = showTemp ? players : players.filter((p) => !p.is_temporary);

  const filteredMatches = (() => {
    if (showTemp) return matches;
    const permIds = new Set(filteredPlayers.map((p) => p.id));
    return matches
      .map((m) => ({
        ...m,
        games: m.games.filter((g) => {
          const gamePlayerIds = [
            g.pair1?.player1_id,
            g.pair1?.player2_id,
            g.pair2?.player1_id,
            g.pair2?.player2_id,
          ];
          return gamePlayerIds.every((id) => !id || permIds.has(id));
        }),
      }))
      .filter((m) => m.games.length > 0);
  })();

  const allPlayerStats = computeAllPlayerStats(filteredPlayers, filteredMatches);
  const allPairStats = computeAllPairStats(filteredPlayers, filteredMatches);
  const totalSetsPlayed = filteredMatches.reduce(
    (acc, m) => acc + m.games.filter((g) => g.winning_pair_id).length,
    0
  );

  // Sensible default selections so no tab opens blank
  const defaultPlayerAId = allPlayerStats[0]?.player.id ?? filteredPlayers[0]?.id ?? "";
  const defaultPlayerBId = allPlayerStats[1]?.player.id ?? filteredPlayers[1]?.id ?? "";

  const handleTabScroll = () => {
    const el = tabScrollRef.current;
    if (!el) return;
    setCanScrollTabsRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  if (players.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground font-mono text-xs uppercase tracking-wider">
            No data available. Add players and record matches to see analytics.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Tabs defaultValue="overview" className="w-full">
      <div className="flex flex-col sm:flex-row sm:items-start gap-3 mb-1">
        <div className="relative flex-1 min-w-0">
          <div
            ref={tabScrollRef}
            onScroll={handleTabScroll}
            className="overflow-x-auto -mx-3 sm:mx-0 px-3 sm:px-0 scrollbar-none"
          >
            <TabsList className="flex h-auto w-max sm:w-full sm:flex-wrap justify-start gap-1 p-1 bg-muted/60">
              <TabsTrigger value="overview" className="h-8 text-xs sm:text-sm shrink-0">
                Overview
              </TabsTrigger>
              <TabsTrigger value="head-to-head" className="h-8 text-xs sm:text-sm shrink-0">
                Head-to-Head
              </TabsTrigger>
              <TabsTrigger value="pairs" className="h-8 text-xs sm:text-sm shrink-0">
                Pairs
              </TabsTrigger>
              <TabsTrigger value="pair-vs-pair" className="h-8 text-xs sm:text-sm shrink-0">
                Pair vs Pair
              </TabsTrigger>
              <TabsTrigger value="partners" className="h-8 text-xs sm:text-sm shrink-0">
                Best Partners
              </TabsTrigger>
              <TabsTrigger value="opponents" className="h-8 text-xs sm:text-sm shrink-0">
                Toughest Opponents
              </TabsTrigger>
            </TabsList>
          </div>
          {canScrollTabsRight && (
            <div
              aria-hidden="true"
              className="sm:hidden absolute right-0 top-1/2 -translate-y-1/2 flex items-center justify-end h-8 w-8 bg-gradient-to-l from-background to-transparent pointer-events-none pr-1"
            >
              <ChevronRight className="size-4 text-muted-foreground" />
            </div>
          )}
        </div>

        {tempCount > 0 && (
          <button
            id="analytics-temp-player-toggle"
            type="button"
            onClick={() => setShowTemp((v) => !v)}
            className="flex items-center gap-2 px-3 h-9 border font-mono text-xs uppercase tracking-wider transition-[color,border-color,background-color] duration-150 shrink-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            style={{
              borderRadius: "var(--radius)",
              borderColor: showTemp ? "var(--color-temp)" : "var(--border)",
              color: showTemp ? "var(--color-temp)" : "var(--muted-foreground)",
              background: showTemp
                ? "color-mix(in oklch, var(--color-temp) 10%, transparent)"
                : "transparent",
            }}
            aria-pressed={showTemp}
            aria-label={showTemp ? "Exclude temporary players" : "Include temporary players"}
          >
            {showTemp ? (
              <Eye className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <EyeOff className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span className="whitespace-nowrap">
              {showTemp ? "Incl. Guests" : "Excl. Guests"}
              <span className="ml-1 opacity-75">({tempCount})</span>
            </span>
          </button>
        )}
      </div>

      <TabsContent value="overview" className="mt-6">
        <OverviewTab stats={allPlayerStats} totalSets={totalSetsPlayed} />
      </TabsContent>

      <TabsContent value="head-to-head" className="mt-6">
        <HeadToHeadTab
          key={`h2h-${defaultPlayerAId}-${defaultPlayerBId}`}
          players={filteredPlayers}
          matches={filteredMatches}
          initialA={defaultPlayerAId}
          initialB={defaultPlayerBId}
        />
      </TabsContent>

      <TabsContent value="pairs" className="mt-6">
        <PairsTab stats={allPairStats} />
      </TabsContent>

      <TabsContent value="pair-vs-pair" className="mt-6">
        <PairVsPairTab
          key={`pvp-${allPairStats.length}`}
          players={filteredPlayers}
          matches={filteredMatches}
          topPairs={allPairStats}
        />
      </TabsContent>

      <TabsContent value="partners" className="mt-6">
        <BestPartnersTab
          key={`bp-${defaultPlayerAId}`}
          players={filteredPlayers}
          matches={filteredMatches}
          initialPlayerId={defaultPlayerAId}
        />
      </TabsContent>

      <TabsContent value="opponents" className="mt-6">
        <ToughestOpponentsTab
          key={`to-${defaultPlayerAId}`}
          players={filteredPlayers}
          matches={filteredMatches}
          initialPlayerId={defaultPlayerAId}
        />
      </TabsContent>
    </Tabs>
  );
}

// ==================== OVERVIEW TAB ====================

type PlayerSortKey = "winRate" | "setsPlayed" | "setsWon" | "elo";

function OverviewTab({
  stats,
  totalSets,
}: {
  stats: ReturnType<typeof computeAllPlayerStats>;
  totalSets: number;
}) {
  const [sortBy, setSortBy] = useState<PlayerSortKey>("winRate");
  const [sortDesc, setSortDesc] = useState(true);

  const toggleSort = (key: PlayerSortKey) => {
    if (sortBy === key) {
      setSortDesc((d) => !d);
    } else {
      setSortBy(key);
      setSortDesc(true);
    }
  };

  const sortedStats = [...stats].sort((a, b) => {
    const dir = sortDesc ? -1 : 1;
    if (sortBy === "elo") return dir * ((a.player.elo_rating ?? 0) - (b.player.elo_rating ?? 0));
    if (sortBy === "setsPlayed") return dir * (a.setsPlayed - b.setsPlayed);
    if (sortBy === "setsWon") return dir * (a.setsWon - b.setsWon);
    return dir * (a.winRate - b.winRate) || b.setsPlayed - a.setsPlayed;
  });

  const chartData = stats
    .filter((s) => s.setsPlayed > 0)
    .map((s) => ({
      name: s.player.name,
      winRate: Math.round(s.winRate),
      played: Math.ceil(s.setsPlayed),
    }));

  const topPlayer = stats.find((s) => s.setsPlayed > 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider">
              Total Sets
            </p>
            <p className="text-3xl font-bold font-mono tabular-nums mt-1">{totalSets}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider">
              Active Players
            </p>
            <p className="text-3xl font-bold font-mono tabular-nums mt-1">
              {stats.filter((s) => s.setsPlayed > 0).length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider">
              Highest Win Rate
            </p>
            <p className="text-3xl font-bold font-mono tabular-nums mt-1 text-win">
              {topPlayer ? `${topPlayer.winRate.toFixed(0)}%` : "—"}
            </p>
            {topPlayer && (
              <Link
                href={`/players/${topPlayer.player.id}`}
                className="text-xs font-mono text-muted-foreground hover:text-accent transition-colors"
              >
                {topPlayer.player.name}
              </Link>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider">
              Most Sets
            </p>
            <p className="text-3xl font-bold font-mono tabular-nums mt-1">
              {stats.length > 0 ? Math.ceil(Math.max(...stats.map((s) => s.setsPlayed))) : 0}
            </p>
          </CardContent>
        </Card>
      </div>

      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Win Rate by Player</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="w-full min-w-0 text-foreground">
              <WinRateChart data={chartData} />
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Player Rankings</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">#</TableHead>
                <TableHead>Player</TableHead>
                <TableHead className="text-right">
                  <SortButton
                    label="Elo"
                    active={sortBy === "elo"}
                    onClick={() => toggleSort("elo")}
                  />
                </TableHead>
                <TableHead className="text-right">
                  <SortButton
                    label="Win %"
                    active={sortBy === "winRate"}
                    onClick={() => toggleSort("winRate")}
                  />
                </TableHead>
                <TableHead className="text-center">
                  <SortButton
                    label="Sets"
                    active={sortBy === "setsPlayed"}
                    onClick={() => toggleSort("setsPlayed")}
                  />
                </TableHead>
                <TableHead className="text-center">
                  <SortButton
                    label="Won"
                    active={sortBy === "setsWon"}
                    onClick={() => toggleSort("setsWon")}
                  />
                </TableHead>
                <TableHead className="text-center">Lost</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedStats.map((s, idx) => (
                <TableRow key={s.player.id}>
                  <TableCell className="font-mono text-muted-foreground tabular-nums">
                    {idx + 1}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/players/${s.player.id}`}
                        className="font-medium hover:text-accent transition-colors whitespace-nowrap"
                      >
                        {s.player.name}
                      </Link>
                      {s.player.has_left && (
                        <PlayerLeftIcon leftAt={s.player.left_at} size="sm" />
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums text-muted-foreground">
                    {Math.round(s.player.elo_rating ?? 600)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <div
                        className="hidden sm:block w-16 h-1.5 bg-muted overflow-hidden"
                        style={{ borderRadius: "var(--radius-sm)" }}
                      >
                        <div className="h-full bg-accent" style={{ width: `${s.winRate}%` }} />
                      </div>
                      <span className="font-mono tabular-nums text-xs w-10 text-right">
                        {s.winRate.toFixed(0)}%
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center font-mono tabular-nums">
                    {Math.ceil(s.setsPlayed)}
                  </TableCell>
                  <TableCell className="text-center font-mono tabular-nums text-win">
                    {Math.ceil(s.setsWon)}
                  </TableCell>
                  <TableCell className="text-center font-mono tabular-nums text-loss">
                    {Math.ceil(s.setsLost)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function SortButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer",
        active ? "text-foreground font-semibold" : "text-muted-foreground"
      )}
    >
      <span>{label}</span>
      <ArrowUpDown className="size-3 shrink-0" aria-hidden="true" />
    </button>
  );
}

// ==================== HEAD-TO-HEAD TAB ====================

function HeadToHeadTab({
  players,
  matches,
  initialA,
  initialB,
}: {
  players: Player[];
  matches: MatchWithDetails[];
  initialA: string;
  initialB: string;
}) {
  const [playerAId, setPlayerAId] = useState(initialA);
  const [playerBId, setPlayerBId] = useState(initialB);

  const result = (() => {
    if (!playerAId || !playerBId) return null;
    const pA = players.find((p) => p.id === playerAId);
    const pB = players.find((p) => p.id === playerBId);
    if (!pA || !pB) return null;
    return computeHeadToHead(pA, pB, matches);
  })();

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="h2h-player-a">Player A</Label>
          <Select value={playerAId} onValueChange={(v) => setPlayerAId(v || "")}>
            <SelectTrigger id="h2h-player-a" className="bg-card">
              <SelectValue placeholder="Select player">
                {players.find((p) => p.id === playerAId)?.name}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {players.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="h2h-player-b">Player B</Label>
          <Select value={playerBId} onValueChange={(v) => setPlayerBId(v || "")}>
            <SelectTrigger id="h2h-player-b" className="bg-card">
              <SelectValue placeholder="Select player">
                {players.find((p) => p.id === playerBId)?.name}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {players
                .filter((p) => p.id !== playerAId)
                .map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {result && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-6">
              <div className="text-center flex-1 min-w-0">
                <Link
                  href={`/players/${result.playerA.id}`}
                  className="text-base sm:text-2xl font-heading font-bold truncate block hover:text-accent transition-colors"
                >
                  {result.playerA.name}
                </Link>
                <p className="text-2xl sm:text-4xl font-bold font-mono tabular-nums text-win mt-2">
                  {Math.ceil(result.playerAWins)}
                </p>
                <p className="text-xs sm:text-sm text-muted-foreground">set wins</p>
              </div>
              <div className="text-center px-3 sm:px-6 shrink-0">
                <p className="text-xs sm:text-sm text-muted-foreground">faced</p>
                <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums">
                  {Math.ceil(result.timesFaced)}
                </p>
                <p className="text-xs sm:text-sm text-muted-foreground">sets</p>
              </div>
              <div className="text-center flex-1 min-w-0">
                <Link
                  href={`/players/${result.playerB.id}`}
                  className="text-base sm:text-2xl font-heading font-bold truncate block hover:text-accent transition-colors"
                >
                  {result.playerB.name}
                </Link>
                <p className="text-2xl sm:text-4xl font-bold font-mono tabular-nums text-loss mt-2">
                  {Math.ceil(result.playerBWins)}
                </p>
                <p className="text-xs sm:text-sm text-muted-foreground">set wins</p>
              </div>
            </div>

            {result.timesFaced > 0 ? (
              <>
                <Separator className="my-4" />
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-1">
                    Match History
                  </p>
                  {result.sets.map((s) => {
                    const aWon =
                      s.winning_pair_id &&
                      (s.winning_pair?.player1_id === playerAId ||
                        s.winning_pair?.player2_id === playerAId);
                    const losingPair = s.winning_pair_id === s.pair1.id ? s.pair2 : s.pair1;
                    return (
                      <div key={s.id} className="flex items-center gap-2 text-sm flex-wrap">
                        <Badge
                          variant="outline"
                          className={
                            aWon
                              ? "bg-win/15 text-win border-win/30"
                              : "bg-loss/15 text-loss border-loss/30"
                          }
                        >
                          {aWon ? `${result.playerA.name} W` : `${result.playerB.name} W`}
                        </Badge>
                        <span className="text-muted-foreground">
                          {s.winning_pair?.player1?.name}
                          {s.winning_pair?.player2 ? ` & ${s.winning_pair.player2.name}` : ""} beat{" "}
                          {losingPair.player1?.name}
                          {losingPair.player2 ? ` & ${losingPair.player2.name}` : ""}
                        </span>
                        <span className="font-mono text-xs tabular-nums text-foreground ml-auto">
                          {s.pair1_score}–{s.pair2_score}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="text-center text-muted-foreground py-4 text-sm">
                These players have never faced each other in a set.
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ==================== PAIRS TAB ====================

type PairSortKey = "winRate" | "setsPlayed" | "wins";

function PairsTab({ stats }: { stats: ReturnType<typeof computeAllPairStats> }) {
  const [sortBy, setSortBy] = useState<PairSortKey>("winRate");
  const [sortDesc, setSortDesc] = useState(true);

  const toggleSort = (key: PairSortKey) => {
    if (sortBy === key) setSortDesc((d) => !d);
    else {
      setSortBy(key);
      setSortDesc(true);
    }
  };

  const sorted = [...stats].sort((a, b) => {
    const dir = sortDesc ? -1 : 1;
    if (sortBy === "setsPlayed") return dir * (a.setsPlayed - b.setsPlayed);
    if (sortBy === "wins") return dir * (a.wins - b.wins);
    return dir * (a.winRate - b.winRate) || b.setsPlayed - a.setsPlayed;
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>All Pair Statistics</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Pair</TableHead>
              <TableHead className="text-right">
                <SortButton
                  label="Win %"
                  active={sortBy === "winRate"}
                  onClick={() => toggleSort("winRate")}
                />
              </TableHead>
              <TableHead className="text-center">
                <SortButton
                  label="Sets"
                  active={sortBy === "setsPlayed"}
                  onClick={() => toggleSort("setsPlayed")}
                />
              </TableHead>
              <TableHead className="text-center">
                <SortButton
                  label="Won"
                  active={sortBy === "wins"}
                  onClick={() => toggleSort("wins")}
                />
              </TableHead>
              <TableHead className="text-center">Lost</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.map((s) => (
              <TableRow key={`${s.player1.id}-${s.player2.id}`}>
                <TableCell className="font-medium whitespace-nowrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Link
                      href={`/players/${s.player1.id}`}
                      className="hover:text-accent transition-colors"
                    >
                      {s.player1.name}
                    </Link>
                    {s.player1.has_left && (
                      <PlayerLeftIcon leftAt={s.player1.left_at} size="sm" />
                    )}
                    <span className="text-muted-foreground font-normal">&amp;</span>
                    <Link
                      href={`/players/${s.player2.id}`}
                      className="hover:text-accent transition-colors"
                    >
                      {s.player2.name}
                    </Link>
                    {s.player2.has_left && (
                      <PlayerLeftIcon leftAt={s.player2.left_at} size="sm" />
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <div
                      className="hidden sm:block w-16 h-1.5 bg-muted overflow-hidden"
                      style={{ borderRadius: "var(--radius-sm)" }}
                    >
                      <div className="h-full bg-accent" style={{ width: `${s.winRate}%` }} />
                    </div>
                    <span className="font-mono tabular-nums text-xs w-10 text-right">
                      {s.winRate.toFixed(0)}%
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-center font-mono tabular-nums">
                  {Math.ceil(s.setsPlayed)}
                </TableCell>
                <TableCell className="text-center font-mono tabular-nums text-win">
                  {Math.ceil(s.wins)}
                </TableCell>
                <TableCell className="text-center font-mono tabular-nums text-loss">
                  {Math.ceil(s.losses)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {stats.length === 0 && (
          <p className="text-center text-muted-foreground py-6 text-sm">
            No pair data available.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

// ==================== PAIR VS PAIR TAB ====================

function PairVsPairTab({
  players,
  matches,
  topPairs,
}: {
  players: Player[];
  matches: MatchWithDetails[];
  topPairs: ReturnType<typeof computeAllPairStats>;
}) {
  // Find two disjoint top pairs for an instant meaningful comparison
  const defaultP1 = topPairs[0];
  const defaultP2 = topPairs.find(
    (p) =>
      defaultP1 &&
      p.player1.id !== defaultP1.player1.id &&
      p.player1.id !== defaultP1.player2.id &&
      p.player2.id !== defaultP1.player1.id &&
      p.player2.id !== defaultP1.player2.id
  );

  const [p1a, setP1a] = useState(defaultP1?.player1.id ?? players[0]?.id ?? "");
  const [p1b, setP1b] = useState(defaultP1?.player2.id ?? players[1]?.id ?? "");
  const [p2a, setP2a] = useState(defaultP2?.player1.id ?? players[2]?.id ?? "");
  const [p2b, setP2b] = useState(defaultP2?.player2.id ?? players[3]?.id ?? "");

  const selectedIds = [p1a, p1b, p2a, p2b].filter(Boolean);

  const result = (() => {
    if (!p1a || !p1b || !p2a || !p2b) return null;
    const pp1a = players.find((p) => p.id === p1a);
    const pp1b = players.find((p) => p.id === p1b);
    const pp2a = players.find((p) => p.id === p2a);
    const pp2b = players.find((p) => p.id === p2b);
    if (!pp1a || !pp1b || !pp2a || !pp2b) return null;
    return { ...computePairVsPair(pp1a, pp1b, pp2a, pp2b, matches), pp1a, pp1b, pp2a, pp2b };
  })();

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pair 1</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <Label htmlFor="pvp-1a" className="text-xs text-muted-foreground">
                Player 1
              </Label>
              <Select value={p1a} onValueChange={(v) => setP1a(v || "")}>
                <SelectTrigger id="pvp-1a">
                  <SelectValue placeholder="Player 1">
                    {players.find((p) => p.id === p1a)?.name}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {players
                    .filter((p) => !selectedIds.includes(p.id) || p.id === p1a)
                    .map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="pvp-1b" className="text-xs text-muted-foreground">
                Player 2
              </Label>
              <Select value={p1b} onValueChange={(v) => setP1b(v || "")}>
                <SelectTrigger id="pvp-1b">
                  <SelectValue placeholder="Player 2">
                    {players.find((p) => p.id === p1b)?.name}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {players
                    .filter((p) => !selectedIds.includes(p.id) || p.id === p1b)
                    .map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pair 2</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <Label htmlFor="pvp-2a" className="text-xs text-muted-foreground">
                Player 1
              </Label>
              <Select value={p2a} onValueChange={(v) => setP2a(v || "")}>
                <SelectTrigger id="pvp-2a">
                  <SelectValue placeholder="Player 1">
                    {players.find((p) => p.id === p2a)?.name}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {players
                    .filter((p) => !selectedIds.includes(p.id) || p.id === p2a)
                    .map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="pvp-2b" className="text-xs text-muted-foreground">
                Player 2
              </Label>
              <Select value={p2b} onValueChange={(v) => setP2b(v || "")}>
                <SelectTrigger id="pvp-2b">
                  <SelectValue placeholder="Player 2">
                    {players.find((p) => p.id === p2b)?.name}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {players
                    .filter((p) => !selectedIds.includes(p.id) || p.id === p2b)
                    .map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      </div>

      {result && (
        <Card>
          <CardContent className="pt-5 flex flex-col gap-5">
            <CourtTacticalBoard
              side1={[result.pp1a.name, result.pp1b.name]}
              side2={[result.pp2a.name, result.pp2b.name]}
              winner={
                result.total > 0
                  ? result.pair1Wins > result.pair2Wins
                    ? 1
                    : result.pair2Wins > result.pair1Wins
                      ? 2
                      : null
                  : null
              }
            />
            <div className="flex items-center justify-between">
              <div className="text-center flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-bold truncate">
                  {result.pp1a.name} &amp; {result.pp1b.name}
                </p>
                <p className="text-2xl sm:text-4xl font-bold font-mono tabular-nums text-win mt-2">
                  {result.pair1Wins}
                </p>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  wins ({result.pair1WinRate.toFixed(0)}%)
                </p>
              </div>
              <div className="text-center px-2 sm:px-4 shrink-0">
                <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums">
                  {result.total}
                </p>
                <p className="text-xs sm:text-sm text-muted-foreground">total sets</p>
              </div>
              <div className="text-center flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-bold truncate">
                  {result.pp2a.name} &amp; {result.pp2b.name}
                </p>
                <p className="text-2xl sm:text-4xl font-bold font-mono tabular-nums text-loss mt-2">
                  {result.pair2Wins}
                </p>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  wins ({result.total > 0 ? (100 - result.pair1WinRate).toFixed(0) : 0}%)
                </p>
              </div>
            </div>
            {result.total === 0 && (
              <p className="text-center text-muted-foreground text-sm">
                These pairs have never faced each other.
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ==================== BEST PARTNERS TAB ====================

function BestPartnersTab({
  players,
  matches,
  initialPlayerId,
}: {
  players: Player[];
  matches: MatchWithDetails[];
  initialPlayerId: string;
}) {
  const [selectedId, setSelectedId] = useState(initialPlayerId);
  const partners = selectedId ? computeBestPartners(selectedId, players, matches) : [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5 max-w-sm">
        <Label htmlFor="partners-player-select">Select Player</Label>
        <Select value={selectedId} onValueChange={(v) => setSelectedId(v || "")}>
          <SelectTrigger id="partners-player-select" className="bg-card">
            <SelectValue placeholder="Select player">
              {players.find((p) => p.id === selectedId)?.name}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {players.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selectedId && partners.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Partners Ranked by Win Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-2.5">
              {partners.map((ps, idx) => (
                <div key={ps.partner.id} className="flex items-center gap-3">
                  <span
                    className="size-7 bg-secondary border border-border flex items-center justify-center text-xs font-bold font-mono text-muted-foreground shrink-0"
                    style={{ borderRadius: "var(--radius-sm)" }}
                  >
                    {idx + 1}
                  </span>
                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <Link
                      href={`/players/${ps.partner.id}`}
                      className="text-sm font-medium truncate hover:text-accent transition-colors"
                    >
                      {ps.partner.name}
                    </Link>
                    {ps.partner.has_left && (
                      <PlayerLeftIcon leftAt={ps.partner.left_at} size="sm" />
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground font-mono tabular-nums">
                      {ps.wins}W {ps.losses}L
                    </span>
                    <div
                      className="hidden sm:block w-20 h-1.5 bg-muted overflow-hidden"
                      style={{ borderRadius: "var(--radius-sm)" }}
                    >
                      <div className="h-full bg-win" style={{ width: `${ps.winRate}%` }} />
                    </div>
                    <span className="text-sm font-bold font-mono tabular-nums w-12 text-right">
                      {ps.winRate.toFixed(0)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {selectedId && partners.length === 0 && (
        <Card>
          <CardContent className="py-6 text-center text-muted-foreground text-sm">
            No partner data for this player.
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ==================== TOUGHEST OPPONENTS TAB ====================

function ToughestOpponentsTab({
  players,
  matches,
  initialPlayerId,
}: {
  players: Player[];
  matches: MatchWithDetails[];
  initialPlayerId: string;
}) {
  const [selectedId, setSelectedId] = useState(initialPlayerId);
  const opponents = selectedId ? computeToughestOpponents(selectedId, players, matches) : [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5 max-w-sm">
        <Label htmlFor="opponents-player-select">Select Player</Label>
        <Select value={selectedId} onValueChange={(v) => setSelectedId(v || "")}>
          <SelectTrigger id="opponents-player-select" className="bg-card">
            <SelectValue placeholder="Select player">
              {players.find((p) => p.id === selectedId)?.name}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {players.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selectedId && opponents.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Opponents Ranked by Difficulty (Lowest Win Rate First)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-2.5">
              {opponents.map((os, idx) => (
                <div key={os.opponent.id} className="flex items-center gap-3">
                  <span
                    className="size-7 bg-secondary border border-border flex items-center justify-center text-xs font-bold font-mono text-muted-foreground shrink-0"
                    style={{ borderRadius: "var(--radius-sm)" }}
                  >
                    {idx + 1}
                  </span>
                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <Link
                      href={`/players/${os.opponent.id}`}
                      className="text-sm font-medium truncate hover:text-accent transition-colors"
                    >
                      {os.opponent.name}
                    </Link>
                    {os.opponent.has_left && (
                      <PlayerLeftIcon leftAt={os.opponent.left_at} size="sm" />
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground font-mono tabular-nums">
                      {os.wins}W {os.losses}L
                    </span>
                    <div
                      className="hidden sm:block w-20 h-1.5 bg-muted overflow-hidden"
                      style={{ borderRadius: "var(--radius-sm)" }}
                    >
                      <div
                        className="h-full bg-loss"
                        style={{ width: `${100 - os.winRate}%` }}
                      />
                    </div>
                    <span className="text-sm font-bold font-mono tabular-nums w-12 text-right">
                      {os.winRate.toFixed(0)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {selectedId && opponents.length === 0 && (
        <Card>
          <CardContent className="py-6 text-center text-muted-foreground text-sm">
            No opponent data for this player.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
