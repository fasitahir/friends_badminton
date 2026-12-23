import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdmin } from "@/lib/auth";
import { getPlayers, getSessionById, getSessionSchedule } from "@/lib/data";
import { SessionDetail } from "@/components/sessions/detail/session-detail";
import type {
  MatchWithDetails,
  PairWithPlayers,
  Player,
  TeamWithMembers,
} from "@/lib/supabase/types";
import type { SessionScheduleRow } from "@/components/sessions/detail/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const session = await getSessionById(id);
  return {
    title: session ? session.name : "Session Not Found",
  };
}

export default async function SessionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ set?: string | string[] }>;
}) {
  const [{ id }, resolvedSearch] = await Promise.all([params, searchParams]);
  const initialHighlightedSetId = Array.isArray(resolvedSearch.set)
    ? resolvedSearch.set[0] ?? null
    : resolvedSearch.set ?? null;

  // Parallelize auth, session header, and all session-scoped relations via nested selects
  const supabase = await createClient();
  const [
    admin,
    session,
    teamsRes,
    matchesRes,
    pairsRes,
    allPlayers,
    schedule,
  ] = await Promise.all([
    getAdmin(),
    getSessionById(id),
    supabase
      .from("teams")
      .select("*, team_members(player:players(*))")
      .eq("session_id", id),
    supabase
      .from("matches")
      .select(`
        *,
        team1:teams!matches_team1_id_fkey(*),
        team2:teams!matches_team2_id_fkey(*),
        winning_team:teams!matches_winning_team_id_fkey(*),
        games:match_games(
          *,
          pair1:pairs!match_games_pair1_id_fkey(*, player1:players!pairs_player1_id_fkey(*), player2:players!pairs_player2_id_fkey(*)),
          pair2:pairs!match_games_pair2_id_fkey(*, player1:players!pairs_player1_id_fkey(*), player2:players!pairs_player2_id_fkey(*)),
          winning_pair:pairs!match_games_winning_pair_id_fkey(*, player1:players!pairs_player1_id_fkey(*), player2:players!pairs_player2_id_fkey(*))
        )
      `)
      .eq("session_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("pairs")
      .select("*, player1:players!pairs_player1_id_fkey(*), player2:players!pairs_player2_id_fkey(*)")
      .eq("session_id", id),
    getPlayers(),
    getSessionSchedule(id),
  ]);

  if (!session) notFound();

  const isAdmin = !!admin;
  const isSuperAdmin = admin?.role === "superadmin";

  type RawTeamRow = {
    id: string;
    session_id: string;
    name: string;
    team_members?: { player: Player | null }[];
  };

  const teamsWithMembers: TeamWithMembers[] = ((teamsRes.data ?? []) as unknown as RawTeamRow[]).map(
    (team) => ({
      id: team.id,
      session_id: team.session_id,
      name: team.name,
      members: (team.team_members ?? [])
        .map((tm) => tm.player)
        .filter((p): p is Player => Boolean(p)),
    })
  );

  const rawMatches = (matchesRes.data ?? []) as unknown as MatchWithDetails[];

  // Only superadmins see who recorded/edited a match; looked up server-side via admin client.
  const adminNames = new Map<string, string>();
  if (isSuperAdmin) {
    const adminIds = [
      ...new Set(
        rawMatches
          .flatMap((m) => [m.created_by, m.updated_by])
          .filter((v): v is string => typeof v === "string")
      ),
    ];
    if (adminIds.length > 0) {
      const { data: admins } = await createAdminClient()
        .from("admins")
        .select("id, username")
        .in("id", adminIds);
      for (const a of admins ?? []) adminNames.set(a.id, a.username);
    }
  }

  const adminRef = (adminId: string | null | undefined) =>
    adminId && adminNames.has(adminId)
      ? { id: adminId, username: adminNames.get(adminId)!, role: "admin" as const, created_at: "" }
      : null;

  const matchesWithGames: MatchWithDetails[] = rawMatches.map((match) => ({
    ...match,
    created_by_admin: adminRef(match.created_by),
    updated_by_admin: adminRef(match.updated_by),
    games: [...(match.games ?? [])].sort((a, b) => a.game_number - b.game_number),
  }));

  return (
    <SessionDetail
      session={session}
      teams={teamsWithMembers}
      pairs={(pairsRes.data ?? []) as unknown as PairWithPlayers[]}
      matches={matchesWithGames}
      allPlayers={allPlayers}
      isAdmin={isAdmin}
      isSuperAdmin={isSuperAdmin}
      schedule={schedule as unknown as SessionScheduleRow[]}
      initialHighlightedSetId={initialHighlightedSetId}
    />
  );
}
