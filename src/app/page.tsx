import Link from "next/link";
import { CalendarDays, Users } from "lucide-react";
import {
  getCounts,
  getRecentSessions,
  getPlayers,
  getMatchesWithDetails,
  getSavedMonths,
  isSupabaseConfigured,
} from "@/lib/data";
import { computeMonthlyEntries, currentMonthKey } from "@/lib/monthly";
import {
  buildAllTimeStats,
  computeSessionActivityMap,
  enrichPlayersWithStats,
  extractRecentHighlightSets,
} from "@/lib/player-stats";
import type { MatchWithGames, Player } from "@/lib/supabase/types";
import { LeaderboardTabs } from "@/components/dashboard/leaderboard-tabs";
import {
  BroadcastCourtBlueprint,
  TopSeedApex,
} from "@/components/brand/badminton-artifacts";

// ISR: serve from cache, revalidate in background every 60 s
export const revalidate = 60;

function formatShortDate(dateStr: string) {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function formatMonthShort(ym: string) {
  const [y, m] = ym.split("-");
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("en-US", {
    month: "long",
  });
}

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
  const recentSets = extractRecentHighlightSets(matches, 5);
  const sessionActivity = computeSessionActivityMap(matches);

  const currentMonth = currentMonthKey();
  const currentMonthName = formatMonthShort(currentMonth);
  const initialEntries = computeMonthlyEntries(enrichedPlayers, matches, currentMonth);
  const availableMonths = Array.from(new Set([currentMonth, ...savedMonths]));

  const eligibleMonthlyPlayers = initialEntries.filter((p) => p.sets_played >= 5);
  const topWinRateEntry =
    eligibleMonthlyPlayers.length > 0
      ? eligibleMonthlyPlayers[0]
      : initialEntries.length > 0
        ? initialEntries[0]
        : null;

  const activeRankedPlayers = [...enrichedPlayers]
    .filter((p) => !p.is_temporary && !p.has_left && p.elo_rating)
    .sort((a, b) => (b.elo_rating || 0) - (a.elo_rating || 0));

  const topEloPlayer = activeRankedPlayers[0] ?? null;
  const clubAvgElo =
    activeRankedPlayers.length > 0
      ? Math.round(
          activeRankedPlayers.reduce((sum, p) => sum + p.elo_rating, 0) /
            activeRankedPlayers.length
        )
      : 600;

  const totalCompletedSets = matches.reduce(
    (sum, m) => sum + (m.games || []).filter((g) => Boolean(g.winning_pair_id)).length,
    0
  );

  const latestSession = recentSessions?.[0] ?? null;
  const isConfigured = isSupabaseConfigured();

  const statTiles = [
    {
      label: "Sessions",
      value: String(sessionCount ?? 0),
      detail: latestSession
        ? `Latest: ${latestSession.name} · ${formatShortDate(latestSession.date)}`
        : "No sessions recorded yet",
      href: "/sessions",
    },
    {
      label: "Matches Logged",
      value: String(matchCount ?? 0),
      detail: `${totalCompletedSets} ${totalCompletedSets === 1 ? "set" : "sets"} · ${activeRankedPlayers.length} active players`,
      href: "/sessions",
    },
    {
      label: `${currentMonthName} Win Rate`,
      value: topWinRateEntry ? `${topWinRateEntry.win_rate.toFixed(1)}%` : "—",
      detail: topWinRateEntry
        ? `${topWinRateEntry.player.name} · ${topWinRateEntry.sets_won}W–${topWinRateEntry.sets_lost}L`
        : `No sets in ${currentMonthName}`,
      href: topWinRateEntry ? `/players/${topWinRateEntry.player_id}` : "/players",
      accent: "win" as const,
    },
    {
      label: "Top Seed",
      value: topEloPlayer ? String(Math.round(topEloPlayer.elo_rating)) : "—",
      detail: topEloPlayer
        ? `${topEloPlayer.name} · ${topEloPlayer.setsWon}W–${topEloPlayer.setsLost}L (${topEloPlayer.winRate.toFixed(0)}%)`
        : "No ranked players yet",
      href: topEloPlayer ? `/players/${topEloPlayer.id}` : "/players",
      accent: "elo" as const,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Editorial Masthead */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-foreground leading-tight">
            Club Overview
          </h1>
          <p className="text-sm text-muted-foreground tabular-nums">
            {activeRankedPlayers.length > 0
              ? `Standings, set records, win rates, and Elo ratings · Club avg ${clubAvgElo} Elo`
              : "Badminton club standings, win rates, recent scorelines, and matchday records"}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/sessions"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium border border-border bg-card surface-card text-foreground hover:border-accent hover:text-accent transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            style={{ borderRadius: "var(--radius)" }}
          >
            <CalendarDays className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Sessions</span>
          </Link>
          <Link
            href="/players"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium border border-border/80 bg-transparent text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            style={{ borderRadius: "var(--radius)" }}
          >
            <Users className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Roster</span>
          </Link>
        </div>
      </header>

      {/* Understated Environment Notice (only when Supabase env vars are missing) */}
      {!isConfigured && (
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 border border-border bg-card surface-card text-xs text-muted-foreground"
          style={{ borderRadius: "var(--radius)" }}
        >
          <div className="flex items-center gap-2.5">
            <span
              className="size-2 rounded-full shrink-0"
              style={{ backgroundColor: "var(--color-elo)" }}
              aria-hidden="true"
            />
            <span>
              Database not connected. Add your Supabase credentials to{" "}
              <code className="font-mono text-foreground bg-muted px-1.5 py-0.5">.env.local</code>{" "}
              to load live club statistics.
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground/80 shrink-0 pl-4.5 sm:pl-0">
            Local preview
          </span>
        </div>
      )}

      {/* Balanced 4-Stat Club Front Strip (Sessions · Matches · Win Rate · Top Seed) */}
      <section
        aria-label="Club Summary Statistics"
        className="relative grid grid-cols-2 lg:grid-cols-4 border border-border bg-card surface-card overflow-hidden"
        style={{ borderRadius: "var(--radius)" }}
      >
        <BroadcastCourtBlueprint
          opacity={0.045}
          showSpecs={false}
          className="absolute inset-0 size-full"
        />
        {statTiles.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="group relative flex flex-col justify-between gap-2 px-4 py-4 sm:px-5 sm:py-5 border-r border-b lg:border-b-0 border-border last:border-r-0 [&:nth-child(2)]:border-r-0 lg:[&:nth-child(2)]:border-r [&:nth-child(3)]:border-b-0 [&:nth-child(4)]:border-b-0 hover:bg-muted/30 transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:outline-none"
          >
            <span
              className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors"
              style={stat.accent === "elo" ? { color: "var(--color-elo)" } : undefined}
            >
              {stat.accent === "elo" && <TopSeedApex size={14} />}
              <span className="truncate">{stat.label}</span>
            </span>

            <div
              className="font-heading text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums leading-none text-foreground"
              style={
                stat.accent === "elo"
                  ? { color: "var(--color-elo)" }
                  : stat.accent === "win" && topWinRateEntry
                    ? { color: "var(--color-win)" }
                    : undefined
              }
            >
              {stat.value}
            </div>

            <p className="text-xs text-muted-foreground truncate tabular-nums">
              {stat.detail}
            </p>
          </Link>
        ))}
      </section>

      {/* Main Split: All-Stats Standings + Living Club Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <LeaderboardTabs
            players={enrichedPlayers.filter((p) => !p.is_temporary && !p.has_left)}
            availableMonths={availableMonths}
            initialMonth={currentMonth}
            initialEntries={initialEntries}
            allTimeStats={allTimeStats}
            eloLeaderId={topEloPlayer?.id ?? null}
          />
        </div>

        <aside className="lg:col-span-4 flex flex-col gap-5" aria-label="Club Activity">
          {/* Recent Badminton Scorelines */}
          <section
            className="border border-border bg-card surface-card overflow-hidden"
            style={{ borderRadius: "var(--radius)" }}
          >
            <div className="px-4 sm:px-5 py-3.5 border-b border-border flex items-center justify-between gap-2">
              <h2 className="font-heading text-sm font-semibold tracking-tight text-foreground">
                Recent Scores
              </h2>
              <span className="text-[11px] font-mono text-muted-foreground">
                21-pt sets
              </span>
            </div>

            {recentSets.length > 0 ? (
              <div className="divide-y divide-border">
                {recentSets.map((set) => (
                  <Link
                    key={set.id}
                    href={`/sessions/${set.sessionId}#set-${set.id}`}
                    className="group block px-4 sm:px-5 py-3 hover:bg-muted/35 transition-colors"
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span
                          className={
                            set.winner === 1
                              ? "font-semibold text-foreground group-hover:text-accent transition-colors truncate"
                              : "text-muted-foreground truncate"
                          }
                        >
                          {set.side1Name}
                        </span>
                        <span
                          className={
                            set.winner === 1
                              ? "font-mono font-bold tabular-nums text-foreground shrink-0"
                              : "font-mono tabular-nums text-muted-foreground shrink-0"
                          }
                        >
                          {set.side1Score}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span
                          className={
                            set.winner === 2
                              ? "font-semibold text-foreground group-hover:text-accent transition-colors truncate"
                              : "text-muted-foreground truncate"
                          }
                        >
                          {set.side2Name}
                        </span>
                        <span
                          className={
                            set.winner === 2
                              ? "font-mono font-bold tabular-nums text-foreground shrink-0"
                              : "font-mono tabular-nums text-muted-foreground shrink-0"
                          }
                        >
                          {set.side2Score}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-2 text-[11px] text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <span className="font-mono tabular-nums">
                          {formatShortDate(set.sessionDate)}
                        </span>
                        {set.bwfTag && (
                          <span
                            className="px-1.5 py-0.5 text-[10px] font-medium"
                            style={{
                              color: "var(--color-elo)",
                              backgroundColor:
                                "color-mix(in oklch, var(--color-elo) 12%, transparent)",
                              borderRadius: "var(--radius-sm)",
                            }}
                          >
                            {set.bwfTag}
                          </span>
                        )}
                      </div>
                      {set.eloDelta > 0 && (
                        <span className="font-mono tabular-nums text-win">
                          +{set.eloDelta} Elo
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="px-4 sm:px-5 py-7 text-xs text-muted-foreground">
                Recent set scorelines will appear here once matches are logged.
              </div>
            )}
          </section>

          {/* Recent Sessions */}
          <section
            className="border border-border bg-card surface-card overflow-hidden"
            style={{ borderRadius: "var(--radius)" }}
          >
            <div className="px-4 sm:px-5 py-3.5 border-b border-border flex items-center justify-between gap-2">
              <h2 className="font-heading text-sm font-semibold tracking-tight text-foreground">
                Recent Sessions
              </h2>
              <Link
                href="/sessions"
                className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                All →
              </Link>
            </div>

            {recentSessions && recentSessions.length > 0 ? (
              <div className="divide-y divide-border">
                {recentSessions.map((session) => {
                  const activity = sessionActivity[session.id];
                  return (
                    <Link
                      key={session.id}
                      href={`/sessions/${session.id}`}
                      className="group flex items-center justify-between gap-3 px-4 sm:px-5 py-3 hover:bg-muted/35 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground group-hover:text-accent transition-colors truncate">
                          {session.name}
                        </p>
                        {activity && (
                          <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                            {activity.matches} {activity.matches === 1 ? "match" : "matches"} ·{" "}
                            {activity.sets} {activity.sets === 1 ? "set" : "sets"}
                          </p>
                        )}
                      </div>
                      <span className="font-mono text-xs text-muted-foreground tabular-nums shrink-0">
                        {formatShortDate(session.date)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="px-4 sm:px-5 py-7 text-xs text-muted-foreground">
                No sessions recorded yet.
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
