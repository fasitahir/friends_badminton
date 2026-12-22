import type { Metadata } from "next";
import { getPlayers, getMatchesWithDetails } from "@/lib/data";
import { enrichPlayersWithStats } from "@/lib/player-stats";
import type { MatchWithGames, Player } from "@/lib/supabase/types";
import { PlayerDirectory } from "@/components/players/player-directory";
import { getIsAdmin } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Players",
  description: "Manage your badminton group players and Elo rankings.",
};

export const revalidate = 60;

export default async function PlayersPage() {
  const [isAdmin, players, matchesData] = await Promise.all([
    getIsAdmin(),
    getPlayers(),
    getMatchesWithDetails(),
  ]);

  const matches = (matchesData || []) as MatchWithGames[];
  const enrichedPlayers = enrichPlayersWithStats((players ?? []) as Player[], matches);
  const activeCount = enrichedPlayers.filter((p) => !p.has_left && !p.is_temporary).length;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col">
        <h1 className="text-3xl sm:text-4xl font-heading tracking-tight uppercase mb-1">
          Players
        </h1>
        <div className="flex items-center gap-4">
          <p className="text-muted-foreground font-mono text-xs tracking-widest uppercase">
            Squad Registry &mdash; {activeCount} Active · {enrichedPlayers.length} Total
          </p>
          <div className="flex-1 h-px bg-border hidden sm:block" />
        </div>
      </div>

      <PlayerDirectory players={enrichedPlayers} isAdmin={isAdmin} />
    </div>
  );
}
