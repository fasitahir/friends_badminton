import {
  getCounts,
  getRecentSessions,
  getPlayers,
  getMatchesWithDetails,
  getSavedMonths,
  isSupabaseConfigured,
} from "@/lib/data";
import Link from "next/link";
import { computeMonthlyEntries, currentMonthKey } from "@/lib/monthly";
import { buildAllTimeStats, enrichPlayersWithStats } from "@/lib/player-stats";
import type { MatchWithGames, Player } from "@/lib/supabase/types";
import { LeaderboardTabs } from "@/components/dashboard/leaderboard-tabs";
import {
  BroadcastCourtBlueprint,
  TopSeedApex,
} from "@/components/brand/badminton-artifacts";

// ISR: serve from cache, revalidate in background every 60 s
export const revalidate = 60;

export default async function DashboardPage() {
  const [
    { sessionCount, matchCount },
    recentSessions,
    players,
    matchesData,
    savedMonths,
  ] = await Promise.all([
    getCounts(),
    getRecentSessions(),
    getPlayers(),
    getMatchesWithDetails(),
    getSavedMonths(),
  ]);

  const matches = (matchesData || []) as MatchWithGames[];
  const enrichedPlayers = enrichPlayersWithStats((players ?? []) as Player[], matches);
  const allTimeStats = buildAllTimeStats(enrichedPlayers);

  const currentMonth = currentMonthKey();
  const initialEntries = computeMonthlyEntries(enrichedPlayers, matches, currentMonth);
  const availableMonths = Array.from(new Set([currentMonth, ...savedMonths]));

  const eligibleMonthlyPlayers = initialEntries.filter((p) => p.sets_played >= 5);
  const topWinRateEntry =
    eligibleMonthlyPlayers.length > 0
      ? eligibleMonthlyPlayers[0]
      : initialEntries.length > 0
        ? initialEntries[0]
        : null;

  // Top Seed (#1 Elo): active players only (exclude departed players)
  const topEloPlayer = [...allTimeStats]
    .filter((p) => !p.has_left)
    .sort((a, b) => (b.elo || 0) - (a.elo || 0))[0];

  const statCards = [
    {
      label: "Sessions",
      value: sessionCount ?? 0,
    },
    {
      label: "Matches Logged",
      value: matchCount ?? 0,
    },
    {
      label: "Top Win Rate",
      value: topWinRateEntry ? `${topWinRateEntry.win_rate.toFixed(1)}%` : "—",
      subValue: topWinRateEntry ? topWinRateEntry.player.name : null,
    },
    {
      label: "Court #1 · Top Seed",
      value: topEloPlayer ? Math.round(topEloPlayer.elo || 0) : "—",
      subValue: topEloPlayer ? topEloPlayer.name : null,
      highlight: true,
    },
  ];

  const isConfigured = isSupabaseConfigured();

  return (
    <div className="flex flex-col gap-8">
      {/* Header Panel */}
      <div className="flex flex-col">
        <h1 className="text-3xl sm:text-4xl font-heading tracking-tight uppercase mb-1">
          Court Log
        </h1>
        <div className="flex items-center gap-4">
          <p className="text-muted-foreground font-mono text-xs tracking-widest uppercase">
            Club Telemetry · {isConfigured ? "Live Court Index" : "Demo Court (Unconnected)"}
          </p>
          <div className="flex-1 h-px bg-border hidden sm:block" />
        </div>
      </div>

      {!isConfigured && (
        <div
          className="border border-border bg-secondary px-4 py-3 text-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
          style={{ borderRadius: "var(--radius)" }}
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-accent font-bold uppercase text-xs tracking-wider">
              Setup Notice
            </span>
            <span className="text-foreground/85 text-xs font-mono">
              Supabase is not configured. Add credentials to{" "}
              <code className="text-foreground bg-muted px-1.5 py-0.5 font-mono">.env.local</code>{" "}
              to load live data.
            </span>
          </div>
          <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider whitespace-nowrap">
            Showing empty state
          </span>
        </div>
      )}

      {/* Stat Blocks (Instrument Cluster with Broadcast Court Schematic Backdrop) */}
      <div
        className="relative grid grid-cols-2 sm:grid-cols-4 border border-border bg-card surface-card overflow-hidden"
        style={{ borderRadius: "var(--radius)" }}
      >
        <BroadcastCourtBlueprint
          opacity={0.07}
          className="absolute inset-0 size-full"
        />
        {statCards.map((stat) => (
          <div
            key={stat.label}
            className="relative flex flex-col px-4 py-5 sm:px-7 sm:py-6 border-r border-b sm:border-b-0 border-border last:border-r-0 [&:nth-child(2)]:border-r-0 sm:[&:nth-child(2)]:border-r [&:nth-child(3)]:border-b-0 [&:nth-child(4)]:border-b-0"
          >
            <span
              className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] mb-2 text-muted-foreground"
              style={stat.highlight ? { color: "var(--color-elo)" } : undefined}
            >
              {stat.highlight && <TopSeedApex size={15} />}
              <span>{stat.label}</span>
            </span>
            <div
              className="font-mono text-3xl sm:text-4xl text-foreground tabular-nums"
              style={stat.highlight ? { color: "var(--color-elo)" } : undefined}
            >
              {stat.value}
            </div>
            {stat.subValue && (
              <div
                className="text-xs font-mono uppercase mt-1 text-muted-foreground truncate"
                style={stat.highlight ? { color: "var(--color-elo)" } : undefined}
              >
                {stat.subValue}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Main Split: Leaderboards + Recent Log */}
      <div className="grid grid-cols-1 md:grid-cols-5 lg:grid-cols-12 gap-8">
        <div className="md:col-span-3 lg:col-span-8">
          <LeaderboardTabs
            players={enrichedPlayers.filter((p) => !p.is_temporary && !p.has_left)}
            availableMonths={availableMonths}
            initialMonth={currentMonth}
            initialEntries={initialEntries}
            allTimeStats={allTimeStats}
            eloLeaderId={topEloPlayer?.id ?? null}
          />
        </div>

        <div className="md:col-span-2 lg:col-span-4 flex flex-col">
          <div className="pb-4 mb-2 border-b border-border flex items-center justify-between">
            <h2 className="text-sm font-mono uppercase tracking-[0.2em] text-foreground font-semibold">
              Recent Log
            </h2>
            <Link
              href="/sessions"
              className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
            >
              All →
            </Link>
          </div>

          <div className="flex flex-col">
            {recentSessions?.map((session) => {
              const formattedDate = new Date(session.date).toLocaleDateString("en-US", {
                month: "2-digit",
                day: "2-digit",
                year: "2-digit",
              });
              return (
                <Link
                  key={session.id}
                  href={`/sessions/${session.id}`}
                  className="flex flex-row items-center justify-between py-3.5 px-2 -mx-2 border-b border-border group hover:bg-muted/40 transition-colors"
                  style={{ borderRadius: "var(--radius-sm)" }}
                >
                  <span className="text-sm font-medium text-foreground group-hover:text-accent transition-colors truncate pr-3">
                    {session.name}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums shrink-0">
                    {formattedDate}
                  </span>
                </Link>
              );
            })}
            {(!recentSessions || recentSessions.length === 0) && (
              <div className="py-8 text-xs font-mono text-muted-foreground uppercase">
                No sessions recorded yet
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
