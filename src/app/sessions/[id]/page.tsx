import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { SessionDetail } from "@/components/sessions/session-detail";
import { getIsAdmin, getIsSuperAdmin } from "@/lib/auth";
import { getSessionSchedule } from "@/lib/data";
import { createAdminClient } from "@/lib/supabase/admin";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: session } = await supabase
    .from("sessions")
    .select("name")
    .eq("id", id)
    .single();
  return {
    title: session ? `${session.name} — Shuttle Stats` : "Session Not Found",
  };
}

export default async function SessionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const isAdmin = await getIsAdmin();
  const isSuperAdmin = await getIsSuperAdmin();

  const { data: session } = await supabase
    .from("sessions")
    .select("*")
    .eq("id", id)
    .single();

  if (!session) notFound();

  // Fetch all teams for this session first
  const { data: teams } = await supabase
    .from("teams")
    .select("*")
    .eq("session_id", id);

  const teamIds = teams?.map((t) => t.id) || [];

  // Fetch all matches for this session first
  const { data: matches } = await supabase
    .from("matches")
    .select(
      "*, team1:teams!matches_team1_id_fkey(*), team2:teams!matches_team2_id_fkey(*), winning_team:teams!matches_winning_team_id_fkey(*)"
    )
    .eq("session_id", id)
    .order("created_at", { ascending: false });

  const matchIds = matches?.map((m) => m.id) || [];

  // Now fetch related data in parallel — no N+1 sub-queries
  const [
    { data: teamMembers },
    { data: pairs },
    { data: allPlayers },
    { data: matchGames },
    schedule,
  ] = await Promise.all([
    teamIds.length > 0
      ? supabase
          .from("team_members")
          .select("*, player:players(*)")
          .in("team_id", teamIds)
      : Promise.resolve({ data: [] as any[] }),
    supabase
      .from("pairs")
      .select("*, player1:players!pairs_player1_id_fkey(*), player2:players!pairs_player2_id_fkey(*)")
      .eq("session_id", id),
    supabase.from("players").select("*").order("name"),
    matchIds.length > 0
      ? supabase
          .from("match_games")
          .select(`
            *,
            pair1:pairs!match_games_pair1_id_fkey(*, player1:players!pairs_player1_id_fkey(*), player2:players!pairs_player2_id_fkey(*)),
            pair2:pairs!match_games_pair2_id_fkey(*, player1:players!pairs_player1_id_fkey(*), player2:players!pairs_player2_id_fkey(*)),
            winning_pair:pairs!match_games_winning_pair_id_fkey(*, player1:players!pairs_player1_id_fkey(*), player2:players!pairs_player2_id_fkey(*))
          `)
          .in("match_id", matchIds)
          .order("game_number")
      : Promise.resolve({ data: [] as any[] }),
    getSessionSchedule(id),
  ]);

  // Group team members by team
  const teamsWithMembers = (teams || []).map((team) => ({
    ...team,
    members: (teamMembers || [])
      .filter((tm) => tm.team_id === team.id)
      .map((tm) => tm.player),
  }));

  // The admins table is private: only superadmins see who recorded/edited a
  // match, and the usernames are looked up server-side with the admin client.
  const adminNames = new Map<string, string>();
  if (isSuperAdmin) {
    const adminIds = [
      ...new Set(
        (matches || [])
          .flatMap((m) => [m.created_by, m.updated_by])
          .filter((v): v is string => typeof v === "string")
      ),
    ];
    if (adminIds.length > 0) {
      const { data: admins } = await createAdminClient()
        .from("admins")
        .select("id, username")
        .in("id", adminIds);
      for (const a of admins || []) adminNames.set(a.id, a.username);
    }
  }
  const adminRef = (id: string | null) =>
    id && adminNames.has(id) ? { id, username: adminNames.get(id)! } : null;

  // Attach games to matches
  const matchesWithGames = (matches || []).map((match) => ({
    ...match,
    created_by_admin: adminRef(match.created_by),
    updated_by_admin: adminRef(match.updated_by),
    games: (matchGames || []).filter((g) => g.match_id === match.id),
  }));

  return (
    <SessionDetail
      session={session}
      teams={teamsWithMembers}
      pairs={pairs || []}
      matches={matchesWithGames}
      allPlayers={allPlayers || []}
      isAdmin={isAdmin}
      isSuperAdmin={isSuperAdmin}
      schedule={schedule}
    />
  );
}

