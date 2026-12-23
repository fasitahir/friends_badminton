import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Trophy,
  Target,
  Zap,
  Shield,
  LogOut,
  Handshake,
  Swords,
  ClipboardList,
  ArrowLeft,
} from "lucide-react";
import { getMatchesWithDetails, getPlayerById, getPlayers } from "@/lib/data";
import { getAvatarColor } from "@/lib/player-stats";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EloBadge } from "@/components/ui/elo-badge";
import { PlayerLeftIcon } from "@/components/players/player-left-icon";
import {
  BroadcastCourtBlueprint,
  TopSeedApex,
} from "@/components/brand/badminton-artifacts";
import type { MatchWithDetails, MatchWithGames, Player } from "@/lib/supabase/types";
import {
  computePlayerStats,
  computeBestPartners,
  computeToughestOpponents,
} from "@/lib/analytics";
import { getNextTierProgress } from "@/lib/elo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const player = await getPlayerById(id);
  return {
    title: player ? player.name : "Player Not Found",
  };
}

export default async function PlayerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [player, allPlayers, matchesData] = await Promise.all([
    getPlayerById(id),
    getPlayers(),
    getMatchesWithDetails(),
  ]);

  if (!player) notFound();

  const matches = (matchesData ?? []) as unknown as MatchWithGames[];
  const analyticsMatches = matches as unknown as MatchWithDetails[];
  const players = (allPlayers ?? []) as Player[];

  const activeLeader = [...players]
    .filter((p) => !p.has_left && !p.is_temporary)
    .sort((a, b) => (b.elo_rating ?? 0) - (a.elo_rating ?? 0))[0];
  const isClubTopSeed = Boolean(activeLeader && activeLeader.id === player.id);

  const stats = computePlayerStats(player, analyticsMatches);
  const bestPartners = computeBestPartners(player.id, players, analyticsMatches);
  const toughestOpponents = computeToughestOpponents(player.id, players, analyticsMatches);

  // Chronological recent sets: ordered by match created_at DESC, then game_number DESC
  const recentSets = matches
    .flatMap((m) =>
      (m.games ?? []).map((g) => ({
        ...g,
        session_id: m.session_id,
        session_date: m.session?.date ?? null,
        match_created_at: m.created_at,
      }))
    )
    .filter(
      (s) =>
        s.winning_pair_id !== null &&
        (s.pair1?.player1_id === id ||
          s.pair1?.player2_id === id ||
          s.pair2?.player1_id === id ||
          s.pair2?.player2_id === id)
    )
    .sort((a, b) => {
      const timeDiff =
        new Date(b.match_created_at).getTime() - new Date(a.match_created_at).getTime();
      if (timeDiff !== 0) return timeDiff;
      return b.game_number - a.game_number;
    })
    .slice(0, 12);

  const avatarColor = getAvatarColor(player.name);
  const currentElo = player.elo_rating ?? 600;
  let peakElo = currentElo;
  let tempElo = currentElo;
  for (const m of matches) {
    const games = [...(m.games ?? [])].sort((a, b) => b.game_number - a.game_number);
    for (const g of games) {
      if (!g.winning_pair_id) continue;
      const isP1 = g.pair1?.player1_id === id || g.pair1?.player2_id === id;
      const isP2 = g.pair2?.player1_id === id || g.pair2?.player2_id === id;
      if (isP1 || isP2) {
        if (tempElo > peakElo) peakElo = tempElo;
        const eloChange = isP1 ? g.pair1_elo_change : g.pair2_elo_change;
        if (eloChange != null) {
          tempElo -= eloChange;
        } else {
          const wonSet = g.winning_pair_id === (isP1 ? g.pair1_id : g.pair2_id);
          tempElo -= wonSet ? 15 : -15;
        }
      }
    }
  }
  if (tempElo > peakElo) peakElo = tempElo;

  const tierProgress = getNextTierProgress(currentElo);

  const kpiCards = [
    {
      label: "Sets Played",
      value: Math.ceil(stats.setsPlayed),
      accent: "var(--foreground)",
      Icon: Target,
    },
    {
      label: "Wins",
      value: Math.ceil(stats.setsWon),
      accent: "var(--color-win)",
      Icon: Trophy,
    },
    {
      label: "Losses",
      value: Math.ceil(stats.setsLost),
      accent: "var(--color-loss)",
      Icon: Shield,
    },
    {
      label: "Win Rate",
      value: `${stats.winRate.toFixed(1)}%`,
      accent: stats.winRate >= 60 ? "var(--color-elo)" : "var(--foreground)",
      Icon: Zap,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/players"
          className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Back to Players</span>
        </Link>
      </div>

      {/* Hero Profile Panel with subtle BWF Court Schematic */}
      <div
        className="relative overflow-hidden border border-border bg-card surface-card p-5 sm:p-6"
        style={{ borderRadius: "var(--radius)" }}
      >
        <BroadcastCourtBlueprint
          showSpecs={false}
          opacity={0.07}
          className="absolute inset-0 size-full"
        />
        <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div
            className="size-20 sm:size-24 flex items-center justify-center font-heading font-bold text-4xl sm:text-5xl text-white shrink-0 select-none"
            style={{ backgroundColor: avatarColor, borderRadius: "var(--radius)" }}
            aria-hidden="true"
          >
            {player.name.charAt(0).toUpperCase()}
          </div>

          <div className="flex-1 min-w-0 w-full">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <h1 className="text-2xl sm:text-3xl font-heading font-bold tracking-tight flex items-center gap-2 flex-wrap">
                  <span>{player.name}</span>
                  {isClubTopSeed && <TopSeedApex size={24} />}
                  {player.has_left && (
                    <PlayerLeftIcon showText leftAt={player.left_at} size="lg" />
                  )}
                </h1>
                {player.nickname && (
                  <p className="text-muted-foreground text-sm sm:text-base mt-0.5 font-mono">
                    &ldquo;{player.nickname}&rdquo;
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {isClubTopSeed && (
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 border font-mono text-xs font-semibold uppercase tracking-wider"
                    style={{
                      color: "var(--color-elo)",
                      borderColor: "color-mix(in oklch, var(--color-elo) 40%, transparent)",
                      backgroundColor: "color-mix(in oklch, var(--color-elo) 12%, transparent)",
                      borderRadius: "var(--radius-sm)",
                    }}
                  >
                    <TopSeedApex size={14} />
                    <span>Club #1 Seed</span>
                  </span>
                )}
                <EloBadge elo={currentElo} size="md" />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-4">
              {player.has_left && (
                <div
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-destructive/10 border border-destructive/30 text-destructive text-xs font-mono font-semibold"
                  style={{ borderRadius: "var(--radius-sm)" }}
                >
                  <LogOut className="size-3.5" aria-hidden="true" />
                  <span>DEPARTED{player.left_at ? ` · ${player.left_at}` : ""}</span>
                </div>
              )}

              <div
                className="flex items-center gap-2 px-3 py-1.5 bg-secondary border border-border"
                style={{ borderRadius: "var(--radius-sm)" }}
              >
                <Zap className="size-3.5 text-accent" aria-hidden="true" />
                <span className="text-sm font-mono font-bold tabular-nums">
                  {Math.round(currentElo)}
                </span>
                <span className="text-[11px] font-mono uppercase text-muted-foreground">Elo</span>
              </div>

              {peakElo >= currentElo && (
                <div
                  className="flex items-center gap-2 px-3 py-1.5 bg-secondary border border-border"
                  style={{ borderRadius: "var(--radius-sm)" }}
                >
                  <TrendingUp className="size-3.5" style={{ color: "var(--color-elo)" }} aria-hidden="true" />
                  <span
                    className="text-sm font-mono font-bold tabular-nums"
                    style={{ color: "var(--color-elo)" }}
                  >
                    {Math.round(peakElo)}
                  </span>
                  <span className="text-[11px] font-mono uppercase text-muted-foreground">Peak</span>
                </div>
              )}

              {stats.setsPlayed > 0 && (
                <div
                  className="flex items-center gap-2 px-3 py-1.5 bg-secondary border border-border"
                  style={{ borderRadius: "var(--radius-sm)" }}
                >
                  <span className="text-sm font-mono font-bold tabular-nums">
                    {stats.winRate.toFixed(0)}%
                  </span>
                  <span className="text-[11px] font-mono uppercase text-muted-foreground">
                    Win Rate
                  </span>
                  {stats.winRate >= 60 ? (
                    <TrendingUp className="size-3.5 text-win" aria-hidden="true" />
                  ) : stats.winRate < 40 ? (
                    <TrendingDown className="size-3.5 text-loss" aria-hidden="true" />
                  ) : (
                    <Minus className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  )}
                </div>
              )}
            </div>

            {tierProgress && (
              <div className="mt-4 max-w-sm">
                <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                  <span className="text-muted-foreground uppercase tabular-nums">
                    {Math.round(currentElo)} / {tierProgress.nextElo} Elo
                  </span>
                  <span className="text-foreground font-semibold uppercase">
                    Next: {tierProgress.nextLabel}
                  </span>
                </div>
                <div
                  className="h-2 w-full bg-muted overflow-hidden"
                  style={{ borderRadius: "var(--radius-sm)" }}
                >
                  <div
                    className="h-full bg-accent transition-[width] duration-300 motion-reduce:transition-none"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          0,
                          ((currentElo - tierProgress.prevElo) /
                            (tierProgress.nextElo - tierProgress.prevElo)) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpiCards.map(({ label, value, accent, Icon }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-4 px-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider font-medium">
                  {label}
                </p>
                <Icon className="size-4" style={{ color: accent }} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <p
                className="text-3xl font-bold font-mono tabular-nums mt-1"
                style={{ color: accent }}
              >
                {value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Best Partners */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-heading flex items-center gap-2">
              <Handshake className="size-4 text-win" aria-hidden="true" />
              <span>Best Partners</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-1.5">
              {bestPartners.length > 0 ? (
                bestPartners.slice(0, 6).map((ps) => (
                  <Link
                    key={ps.partner.id}
                    href={`/players/${ps.partner.id}`}
                    className="flex items-center gap-3 p-2 hover:bg-muted/40 transition-colors group"
                    style={{ borderRadius: "var(--radius-sm)" }}
                  >
                    <div
                      className="size-7 flex items-center justify-center text-xs font-bold text-white shrink-0"
                      style={{
                        backgroundColor: getAvatarColor(ps.partner.name),
                        borderRadius: "var(--radius-sm)",
                      }}
                      aria-hidden="true"
                    >
                      {ps.partner.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm font-medium group-hover:text-accent transition-colors flex-1 min-w-0 truncate flex items-center gap-1.5">
                      <span className="truncate">{ps.partner.name}</span>
                      {ps.partner.has_left && (
                        <PlayerLeftIcon leftAt={ps.partner.left_at} size="sm" />
                      )}
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-muted overflow-hidden" style={{ borderRadius: "var(--radius-sm)" }}>
                        <div
                          className="h-full bg-win transition-[width] duration-300 motion-reduce:transition-none"
                          style={{ width: `${ps.winRate}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono text-muted-foreground tabular-nums w-9 text-right">
                        {ps.winRate.toFixed(0)}%
                      </span>
                    </div>
                    <Badge variant="secondary" className="text-xs font-mono tabular-nums">
                      {ps.setsPlayed}
                    </Badge>
                  </Link>
                ))
              ) : (
                <div className="text-center py-8 flex flex-col items-center gap-2">
                  <Handshake className="size-6 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                  <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                    No partner data yet
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Toughest Opponents */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-heading flex items-center gap-2">
              <Swords className="size-4 text-loss" aria-hidden="true" />
              <span>Toughest Opponents</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-1.5">
              {toughestOpponents.length > 0 ? (
                toughestOpponents.slice(0, 6).map((os) => (
                  <Link
                    key={os.opponent.id}
                    href={`/players/${os.opponent.id}`}
                    className="flex items-center gap-3 p-2 hover:bg-muted/40 transition-colors group"
                    style={{ borderRadius: "var(--radius-sm)" }}
                  >
                    <div
                      className="size-7 flex items-center justify-center text-xs font-bold text-white shrink-0"
                      style={{
                        backgroundColor: getAvatarColor(os.opponent.name),
                        borderRadius: "var(--radius-sm)",
                      }}
                      aria-hidden="true"
                    >
                      {os.opponent.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm font-medium group-hover:text-accent transition-colors flex-1 min-w-0 truncate flex items-center gap-1.5">
                      <span className="truncate">{os.opponent.name}</span>
                      {os.opponent.has_left && (
                        <PlayerLeftIcon leftAt={os.opponent.left_at} size="sm" />
                      )}
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-muted overflow-hidden" style={{ borderRadius: "var(--radius-sm)" }}>
                        <div
                          className="h-full bg-loss transition-[width] duration-300 motion-reduce:transition-none"
                          style={{ width: `${100 - os.winRate}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono text-muted-foreground tabular-nums w-9 text-right">
                        {os.winRate.toFixed(0)}%
                      </span>
                    </div>
                    <Badge variant="secondary" className="text-xs font-mono tabular-nums">
                      {os.setsPlayed}
                    </Badge>
                  </Link>
                ))
              ) : (
                <div className="text-center py-8 flex flex-col items-center gap-2">
                  <Swords className="size-6 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                  <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                    No opponent data yet
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Sets — Chronologically Sorted with Session Links */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-heading flex items-center gap-2">
            <ClipboardList className="size-4 text-muted-foreground" aria-hidden="true" />
            <span>Recent Sets</span>
            {recentSets.length > 0 && (
              <Badge variant="secondary" className="ml-1 text-xs font-mono tabular-nums">
                {recentSets.length}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2">
            {recentSets.length > 0 ? (
              recentSets.map((set) => {
                const inPair1 =
                  set.pair1?.player1_id === id || set.pair1?.player2_id === id;
                const won =
                  set.winning_pair_id === (inPair1 ? set.pair1_id : set.pair2_id);
                const eloChange = inPair1
                  ? (set.pair1_elo_change ?? (won ? 15 : -15))
                  : (set.pair2_elo_change ?? (won ? 15 : -15));
                const eloChangeText = eloChange > 0 ? `+${eloChange}` : `${eloChange}`;
                const dateLabel = set.session_date
                  ? new Date(set.session_date).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })
                  : null;

                return (
                  <Link
                    key={set.id}
                    href={`/sessions/${set.session_id}?set=${set.id}#set-${set.id}`}
                    scroll={false}
                    className="flex items-center gap-2.5 sm:gap-3 p-3 border border-border bg-secondary/40 hover:border-accent transition-colors"
                    style={{ borderRadius: "var(--radius-sm)" }}
                  >
                    <div
                      className="flex items-center justify-center size-8 font-mono font-bold text-sm shrink-0"
                      style={{
                        borderRadius: "var(--radius-sm)",
                        color: won ? "var(--color-win)" : "var(--color-loss)",
                        backgroundColor: won
                          ? "color-mix(in oklch, var(--color-win) 16%, transparent)"
                          : "color-mix(in oklch, var(--color-loss) 16%, transparent)",
                      }}
                    >
                      {won ? "W" : "L"}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm truncate">
                        <span className="font-medium text-foreground">
                          {set.pair1?.player1?.name}
                          {set.pair1?.player2 ? ` & ${set.pair1.player2.name}` : ""}
                        </span>{" "}
                        <span className="text-muted-foreground text-xs">vs</span>{" "}
                        <span className="font-medium text-foreground">
                          {set.pair2?.player1?.name}
                          {set.pair2?.player2 ? ` & ${set.pair2.player2.name}` : ""}
                        </span>
                      </p>
                      <p className="text-[11px] font-mono text-muted-foreground mt-0.5">
                        Set {set.game_number}
                        {dateLabel ? ` · ${dateLabel}` : ""}
                      </p>
                    </div>

                    <div
                      className="hidden sm:flex items-center shrink-0 px-2 py-1 font-mono text-xs font-semibold tabular-nums"
                      style={{
                        borderRadius: "var(--radius-sm)",
                        color: won ? "var(--color-win)" : "var(--color-loss)",
                        backgroundColor: won
                          ? "color-mix(in oklch, var(--color-win) 12%, transparent)"
                          : "color-mix(in oklch, var(--color-loss) 12%, transparent)",
                      }}
                    >
                      {eloChangeText} Elo
                    </div>

                    <div
                      className="flex items-center gap-1 shrink-0 px-2.5 py-1 font-mono font-bold text-sm tabular-nums"
                      style={{
                        borderRadius: "var(--radius-sm)",
                        color: won ? "var(--color-win)" : "var(--color-loss)",
                        backgroundColor: won
                          ? "color-mix(in oklch, var(--color-win) 16%, transparent)"
                          : "color-mix(in oklch, var(--color-loss) 16%, transparent)",
                      }}
                    >
                      {set.pair1_score}
                      <span className="text-muted-foreground font-normal text-xs">–</span>
                      {set.pair2_score}
                    </div>
                  </Link>
                );
              })
            ) : (
              <div className="text-center py-8 flex flex-col items-center gap-2">
                <ClipboardList className="size-6 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  No sets recorded yet
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
