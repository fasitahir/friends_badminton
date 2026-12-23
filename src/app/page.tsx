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
      primaryDetail: latestSession ? latestSession.name : "No sessions yet",
      secondaryDetail: latestSession ? formatShortDate(latestSession.date) : null,
      href: "/sessions",
    },
    {
      label: "Matches",
      value: String(matchCount ?? 0),
      primaryDetail: `${totalCompletedSets} ${totalCompletedSets === 1 ? "set" : "sets"} played`,
      secondaryDetail: `${activeRankedPlayers.length} active players`,
      href: "/sessions",
    },
    {
      label: `${currentMonthName} Win Rate`,
      value: topWinRateEntry ? `${topWinRateEntry.win_rate.toFixed(1)}%` : "—",
      primaryDetail: topWinRateEntry
        ? topWinRateEntry.player.name
        : `No sets in ${currentMonthName}`,
      secondaryDetail: topWinRateEntry
        ? `${topWinRateEntry.sets_won} won · ${topWinRateEntry.sets_lost} lost`
        : null,
      href: topWinRateEntry ? `/players/${topWinRateEntry.player_id}` : "/players",
      accent: "win" as const,
    },
    {
      label: "Top Seed",
      value: topEloPlayer ? String(Math.round(topEloPlayer.elo_rating)) : "—",
      primaryDetail: topEloPlayer ? topEloPlayer.name : "No ranked players",
      secondaryDetail: topEloPlayer
        ? `${topEloPlayer.setsWon}W–${topEloPlayer.setsLost}L · ${topEloPlayer.winRate.toFixed(0)}%`
        : null,
      href: topEloPlayer ? `/players/${topEloPlayer.id}` : "/players",
      accent: "elo" as const,
    },
  ];

  return (
    <div className="flex flex-col gap-7">
      {/* Editorial Masthead */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5 min-w-0">
          <h1 className="font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-foreground leading-tight">
            Club Overview
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed tabular-nums">
            {activeRankedPlayers.length > 0
              ? `Standings, set records, win rates, and Elo ratings · Club avg ${clubAvgElo} Elo`
              : "Badminton club standings, win rates, recent scorelines, and matchday records"}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/sessions"
            className="inline-flex items-center gap-2 h-10 px-4 text-xs font-medium border border-border bg-card surface-card text-foreground hover:border-accent hover:text-accent transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            style={{ borderRadius: "var(--radius)" }}
          >
            <CalendarDays className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Sessions</span>
          </Link>
          <Link
            href="/players"
            className="inline-flex items-center gap-2 h-10 px-4 text-xs font-medium border border-border/80 bg-transparent text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            style={{ borderRadius: "var(--radius)" }}
          >
            <Users className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Roster</span>
          </Link>
        </div>
      </header>

      {/* Understated Environment Notice (only when Supabase env vars are missing) */}
      {!isConfigured && (
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 border border-border bg-card surface-card text-xs text-muted-foreground leading-relaxed"
          style={{ borderRadius: "var(--radius)" }}
        >
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <span
              className="size-2 rounded-full shrink-0 mt-1.5 sm:mt-0"
              style={{ backgroundColor: "var(--color-elo)" }}
              aria-hidden="true"
            />
            <span className="break-words">
              Database not connected. Add your Supabase credentials to{" "}
              <code className="font-mono text-foreground bg-muted px-1.5 py-0.5">.env.local</code>{" "}
              to load live club statistics.
            </span>
          </div>
          <span className="text-xs text-muted-foreground/80 shrink-0 pl-4.5 sm:pl-0">
            Local preview
          </span>
        </div>
      )}

      {/* Balanced 4-Stat Club Front Strip (2x2 up to xl so tiles never crowd, 4-col on xl+) */}
      <section
        aria-label="Club Summary Statistics"
        className="relative grid grid-cols-2 xl:grid-cols-4 border border-border bg-card surface-card overflow-hidden"
        style={{ borderRadius: "var(--radius)" }}
      >
        <BroadcastCourtBlueprint
          opacity={0.04}
          showSpecs={false}
          className="absolute inset-0 size-full"
        />
        {statTiles.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="group relative flex flex-col gap-3 p-4 sm:p-5 border-r border-b xl:border-b-0 border-border last:border-r-0 [&:nth-child(2)]:border-r-0 xl:[&:nth-child(2)]:border-r [&:nth-child(3)]:border-b-0 [&:nth-child(4)]:border-b-0 hover:bg-muted/30 transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:outline-none min-w-0"
          >
            <div className="flex flex-col gap-2.5">
              <span
                className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors leading-snug"
                style={stat.accent === "elo" ? { color: "var(--color-elo)" } : undefined}
              >
                {stat.accent === "elo" && <TopSeedApex size={14} />}
                <span>{stat.label}</span>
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
            </div>

            <div className="mt-auto flex flex-col gap-0.5 text-xs leading-snug min-w-0 pt-0.5">
              <span className="font-medium text-foreground/90 break-words">
                {stat.primaryDetail}
              </span>
              {stat.secondaryDetail && (
                <span className="text-muted-foreground tabular-nums break-words">
                  {stat.secondaryDetail}
                </span>
              )}
            </div>
          </Link>
        ))}
      </section>

      {/* Main Split: Full-width Standings up to xl (1280px), spacious 8/4 split on xl+ */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start">
        <div className="xl:col-span-8 min-w-0">
          <LeaderboardTabs
            players={enrichedPlayers.filter((p) => !p.is_temporary && !p.has_left)}
            availableMonths={availableMonths}
            initialMonth={currentMonth}
            initialEntries={initialEntries}
            allTimeStats={allTimeStats}
            eloLeaderId={topEloPlayer?.id ?? null}
          />
        </div>

        <aside
          className="xl:col-span-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-6 min-w-0"
          aria-label="Club Activity"
        >
          {/* Recent Badminton Scorelines */}
          <section
            className="border border-border bg-card surface-card overflow-hidden min-w-0"
            style={{ borderRadius: "var(--radius)" }}
          >
            <div className="px-4 sm:px-5 py-4 border-b border-border flex items-center justify-between gap-2">
              <h2 className="font-heading text-base font-semibold tracking-tight text-foreground">
                Recent Scores
              </h2>
              <span className="text-xs font-mono text-muted-foreground">
                21-pt sets
              </span>
            </div>

            {recentSets.length > 0 ? (
              <div className="divide-y divide-border">
                {recentSets.map((set) => (
                  <Link
                    key={set.id}
                    href={`/sessions/${set.sessionId}?set=${set.id}#set-${set.id}`}
                    scroll={false}
                    className="group block px-4 sm:px-5 py-3.5 hover:bg-muted/35 transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-start justify-between gap-3 text-sm leading-snug">
                        <span
                          className={
                            set.winner === 1
                              ? "font-semibold text-foreground group-hover:text-accent transition-colors break-words min-w-0"
                              : "text-muted-foreground break-words min-w-0"
                          }
                        >
                          {set.side1Name}
                        </span>
                        <span
                          className={
                            set.winner === 1
                              ? "font-mono font-bold tabular-nums text-foreground shrink-0 min-w-7 text-right"
                              : "font-mono tabular-nums text-muted-foreground shrink-0 min-w-7 text-right"
                          }
                        >
                          {set.side1Score}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-3 text-sm leading-snug">
                        <span
                          className={
                            set.winner === 2
                              ? "font-semibold text-foreground group-hover:text-accent transition-colors break-words min-w-0"
                              : "text-muted-foreground break-words min-w-0"
                          }
                        >
                          {set.side2Name}
                        </span>
                        <span
                          className={
                            set.winner === 2
                              ? "font-mono font-bold tabular-nums text-foreground shrink-0 min-w-7 text-right"
                              : "font-mono tabular-nums text-muted-foreground shrink-0 min-w-7 text-right"
                          }
                        >
                          {set.side2Score}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 text-xs text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <span className="font-mono tabular-nums">
                          {formatShortDate(set.sessionDate)}
                        </span>
                        {set.bwfTag && (
                          <span
                            className="px-1.5 py-0.5 text-xs font-medium leading-none"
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
              <div className="px-4 sm:px-5 py-7 text-sm text-muted-foreground leading-relaxed">
                Recent set scorelines will appear here once matches are logged.
              </div>
            )}
          </section>

          {/* Recent Sessions */}
          <section
            className="border border-border bg-card surface-card overflow-hidden min-w-0"
            style={{ borderRadius: "var(--radius)" }}
          >
            <div className="px-4 sm:px-5 py-4 border-b border-border flex items-center justify-between gap-2">
              <h2 className="font-heading text-base font-semibold tracking-tight text-foreground">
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
                      className="group flex items-start justify-between gap-3 px-4 sm:px-5 py-3.5 hover:bg-muted/35 transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground group-hover:text-accent transition-colors leading-snug break-words">
                          {session.name}
                        </p>
                        {activity && (
                          <p className="text-xs text-muted-foreground tabular-nums mt-1">
                            {activity.matches} {activity.matches === 1 ? "match" : "matches"} ·{" "}
                            {activity.sets} {activity.sets === 1 ? "set" : "sets"}
                          </p>
                        )}
                      </div>
                      <span className="font-mono text-xs text-muted-foreground tabular-nums shrink-0 pt-0.5">
                        {formatShortDate(session.date)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="px-4 sm:px-5 py-7 text-sm text-muted-foreground leading-relaxed">
                No sessions recorded yet.
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
