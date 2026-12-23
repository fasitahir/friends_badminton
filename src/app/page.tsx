import Link from "next/link";
import { ArrowRight, CalendarDays, Users } from "lucide-react";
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
  getAvatarColor,
} from "@/lib/player-stats";
import type { MatchWithGames, Player } from "@/lib/supabase/types";
import { LeaderboardTabs } from "@/components/dashboard/leaderboard-tabs";
import { FormStrip } from "@/components/dashboard/form-strip";
import { Sparkline } from "@/components/dashboard/sparkline";
import { EloBadge } from "@/components/ui/elo-badge";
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

function formatFullDate(dateStr: string) {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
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
  const challengers = activeRankedPlayers.slice(1, 3);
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
  const latestSessionStats = latestSession ? sessionActivity[latestSession.id] : null;
  const isConfigured = isSupabaseConfigured();

  const hasClubData =
    (sessionCount ?? 0) > 0 || (matchCount ?? 0) > 0 || activeRankedPlayers.length > 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Editorial Masthead */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-foreground leading-tight">
            Club Overview
          </h1>
          <p className="text-sm text-muted-foreground tabular-nums">
            {hasClubData ? (
              <>
                {sessionCount ?? 0} {sessionCount === 1 ? "session" : "sessions"} ·{" "}
                {matchCount ?? 0} {matchCount === 1 ? "match" : "matches"} ·{" "}
                {totalCompletedSets} {totalCompletedSets === 1 ? "set" : "sets"} ·{" "}
                {activeRankedPlayers.length} active players
              </>
            ) : (
              "Badminton club standings, recent scorelines, and matchday records"
            )}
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

      {/* Asymmetric Matchday Spotlight Hero (replaces generic 4-box KPI strip) */}
      <section
        aria-label="Club Highlights"
        className="grid grid-cols-1 lg:grid-cols-12 gap-5"
      >
        {/* Primary Focal Card: Reigning #1 & Title Race (8 cols) */}
        <div
          className="lg:col-span-8 relative flex flex-col justify-between border border-border bg-card surface-card overflow-hidden"
          style={{ borderRadius: "var(--radius)" }}
        >
          <BroadcastCourtBlueprint
            opacity={0.045}
            showSpecs={false}
            className="absolute right-0 inset-y-0 w-4/5 sm:w-2/3 h-full"
          />

          {topEloPlayer ? (
            <>
              <div className="relative p-5 sm:p-6 flex flex-col gap-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <TopSeedApex size={15} />
                    <span>Club Leader</span>
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    Club avg{" "}
                    <strong className="font-mono font-semibold text-foreground">
                      {clubAvgElo}
                    </strong>
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className="size-12 shrink-0 flex items-center justify-center font-heading font-bold text-lg text-white select-none"
                      style={{
                        backgroundColor: getAvatarColor(topEloPlayer.name),
                        borderRadius: "var(--radius-sm)",
                      }}
                      aria-hidden="true"
                    >
                      {topEloPlayer.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          href={`/players/${topEloPlayer.id}`}
                          className="font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-foreground hover:text-accent transition-colors truncate"
                        >
                          {topEloPlayer.name}
                        </Link>
                        <EloBadge elo={topEloPlayer.elo_rating} size="xs" />
                      </div>
                      <div className="flex items-center flex-wrap gap-x-3 gap-y-1.5 mt-2">
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {topEloPlayer.setsWon}W – {topEloPlayer.setsLost}L (
                          {topEloPlayer.winRate.toFixed(0)}%)
                        </span>
                        {topEloPlayer.recentForm.length > 0 && (
                          <FormStrip form={topEloPlayer.recentForm} size="sm" />
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-2 shrink-0">
                    <div className="flex items-baseline gap-2">
                      <span
                        className="font-heading text-4xl sm:text-5xl font-bold tracking-tight tabular-nums leading-none"
                        style={{ color: "var(--color-elo)" }}
                      >
                        {Math.round(topEloPlayer.elo_rating)}
                      </span>
                      <span className="text-xs font-mono text-muted-foreground">Elo</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      {challengers[0] ? (
                        <span className="text-xs text-muted-foreground tabular-nums">
                          +{Math.max(0, Math.round(topEloPlayer.elo_rating - challengers[0].elo_rating))}{" "}
                          ahead of {challengers[0].name}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {Math.round(topEloPlayer.elo_rating - 600) >= 0 ? "+" : ""}
                          {Math.round(topEloPlayer.elo_rating - 600)} from base
                        </span>
                      )}
                      <Sparkline
                        data={topEloPlayer.sparkline}
                        label={`${topEloPlayer.name} recent Elo trend`}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {challengers.length > 0 && (
                <div className="relative grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border border-t border-border bg-muted/20">
                  {challengers.map((player, idx) => {
                    const gap = Math.round(topEloPlayer.elo_rating - player.elo_rating);
                    return (
                      <Link
                        key={player.id}
                        href={`/players/${player.id}`}
                        className="group flex items-center justify-between gap-3 px-5 py-3 hover:bg-muted/40 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-xs text-muted-foreground tabular-nums">
                            0{idx + 2}
                          </span>
                          <span className="text-sm font-medium text-foreground group-hover:text-accent transition-colors truncate">
                            {player.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 tabular-nums font-mono text-xs">
                          <span className="font-semibold text-foreground">
                            {Math.round(player.elo_rating)}
                          </span>
                          <span className="text-muted-foreground">−{gap}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <div className="relative p-5 sm:p-6 flex flex-col justify-between gap-5 h-full">
              <div className="flex flex-col gap-2 max-w-lg">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <TopSeedApex size={15} />
                  <span>Club Match Centre</span>
                </span>
                <h2 className="font-heading text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                  Ready for first serve
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Record your first badminton session to unlock live Elo power rankings, 5-set player form, and doubles partnership analytics.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/sessions"
                  className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-medium bg-foreground text-background hover:opacity-90 transition-opacity"
                  style={{ borderRadius: "var(--radius)" }}
                >
                  <span>Go to Sessions</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/players"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium border border-border bg-background/60 text-foreground hover:border-accent hover:text-accent transition-colors"
                  style={{ borderRadius: "var(--radius)" }}
                >
                  <span>Manage Players</span>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Secondary Focal Card: Latest Session + Monthly Pace (4 cols) */}
        <div
          className="lg:col-span-4 flex flex-col divide-y divide-border border border-border bg-card surface-card overflow-hidden"
          style={{ borderRadius: "var(--radius)" }}
        >
          {/* Top half: Latest Session */}
          <div className="p-5 flex-1 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="font-medium">Latest Session</span>
              {latestSession && (
                <span className="font-mono tabular-nums">
                  {formatFullDate(latestSession.date)}
                </span>
              )}
            </div>

            {latestSession ? (
              <Link
                href={`/sessions/${latestSession.id}`}
                className="group flex items-end justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-heading text-base sm:text-lg font-semibold tracking-tight text-foreground group-hover:text-accent transition-colors truncate">
                    {latestSession.name}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                    {latestSessionStats
                      ? `${latestSessionStats.matches} ${latestSessionStats.matches === 1 ? "match" : "matches"} · ${latestSessionStats.sets} ${latestSessionStats.sets === 1 ? "set" : "sets"}`
                      : "Open matchday scoresheet"}
                  </p>
                </div>
                <ArrowRight
                  className="size-4 text-muted-foreground group-hover:text-accent shrink-0 transition-colors mb-0.5"
                  aria-hidden="true"
                />
              </Link>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">No sessions logged yet</p>
                <Link
                  href="/sessions"
                  className="text-xs font-medium text-foreground hover:text-accent transition-colors shrink-0"
                >
                  Sessions →
                </Link>
              </div>
            )}
          </div>

          {/* Bottom half: Current Month Pace */}
          <div className="p-5 flex-1 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="font-medium">{currentMonthName} Pace</span>
              <span>
                {eligibleMonthlyPlayers.length > 0 ? "Min 5 sets" : "Monthly leader"}
              </span>
            </div>

            {topWinRateEntry ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-3">
                  <Link
                    href={`/players/${topWinRateEntry.player_id}`}
                    className="font-heading text-base sm:text-lg font-semibold tracking-tight text-foreground hover:text-accent transition-colors truncate"
                  >
                    {topWinRateEntry.player.name}
                  </Link>
                  <span className="font-mono text-xl font-bold tabular-nums text-foreground shrink-0">
                    {topWinRateEntry.win_rate.toFixed(1)}%
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground tabular-nums">
                  <span>
                    {topWinRateEntry.sets_won}W – {topWinRateEntry.sets_lost}L
                  </span>
                  <span>{topWinRateEntry.sets_played} sets played</span>
                </div>
                <div
                  className="h-1 w-full bg-muted overflow-hidden"
                  style={{ borderRadius: "var(--radius-sm)" }}
                  aria-hidden="true"
                >
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.min(100, Math.max(0, topWinRateEntry.win_rate))}%`,
                      backgroundColor: "var(--accent)",
                    }}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-0.5">
                <p className="text-sm text-muted-foreground">
                  No sets recorded in {currentMonthName}
                </p>
                <p className="text-xs text-muted-foreground/80 tabular-nums">
                  {sessionCount ?? 0} sessions · {matchCount ?? 0} total matches
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Split: Unified Standings + Living Club Rail */}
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
                    href={`/sessions/${set.sessionId}`}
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
