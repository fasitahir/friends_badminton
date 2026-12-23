import type {
  MatchWithDetails,
  PairWithPlayers,
  Player,
  Session,
  TeamWithMembers,
} from "@/lib/supabase/types";

export interface SessionScheduleRow {
  id: string;
  session_id: string;
  match_order: number;
  t1_player1_id: string;
  t1_player2_id: string;
  t2_player1_id: string;
  t2_player2_id: string;
  sitting_out_player_id: string | null;
  t1_player1?: Player | null;
  t1_player2?: Player | null;
  t2_player1?: Player | null;
  t2_player2?: Player | null;
  sitting_out?: Player | null;
}

export interface PrefillMatch {
  pair1Id: string;
  pair2Id: string;
}

export interface SessionDetailProps {
  session: Session;
  teams: TeamWithMembers[];
  pairs: PairWithPlayers[];
  matches: MatchWithDetails[];
  allPlayers: Player[];
  isAdmin?: boolean;
  isSuperAdmin?: boolean;
  schedule: SessionScheduleRow[];
  initialHighlightedSetId?: string | null;
}

export function formatPairName(pair: PairWithPlayers | null | undefined): string {
  if (!pair) return "Unknown";
  if (pair.player2) {
    return `${pair.player1.name} & ${pair.player2.name}`;
  }
  return pair.player1.name;
}

export function normalizePlayerKey(p1: string, p2?: string | null): string {
  return p2 ? [p1, p2].sort().join("|") : p1;
}
