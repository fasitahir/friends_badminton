import type { Metadata } from "next";
import { getMatchesWithDetails, getPlayers, isSupabaseConfigured } from "@/lib/data";
import { computeRecords } from "@/lib/analytics";
import { RecordsGrid } from "@/components/dashboard/records-grid";
import type { MatchWithDetails, Player } from "@/lib/supabase/types";

export const metadata: Metadata = {
  title: "Records",
  description: "All-time Shuttle Stats hall of fame and club records.",
};

export const revalidate = 60;

export default async function RecordsPage() {
  const [players, matchesData] = await Promise.all([
    getPlayers(),
    getMatchesWithDetails(),
  ]);

  const records = computeRecords(
    (players ?? []) as Player[],
    (matchesData ?? []) as MatchWithDetails[]
  );

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col">
        <h1 className="text-3xl sm:text-4xl font-heading tracking-tight uppercase mb-1">
          Records
        </h1>
        <div className="flex items-center gap-4">
          <p className="text-muted-foreground font-mono text-xs tracking-widest uppercase">
            All-time hall of fame
          </p>
          <div className="flex-1 h-px bg-border hidden sm:block" />
        </div>
      </div>

      {!isSupabaseConfigured() && (
        <div
          className="border border-border bg-secondary px-4 py-3 font-mono text-xs uppercase tracking-wider text-foreground"
          style={{ borderRadius: "var(--radius)" }}
        >
          Demo mode · connect Supabase to load records
        </div>
      )}

      <RecordsGrid records={records} />
    </div>
  );
}
