export type Player = {
  id: string;
  name: string;
  nickname: string | null;
  elo_rating: number;
  is_temporary: boolean;
  has_left?: boolean | null;
  left_at?: string | null;
  created_at: string;
};

export type Session = {
  id: string;
  name: string;
  date: string;
  notes: string | null;
  client_ref?: string | null;
  created_at: string;
};

export type Admin = {
  id: string;
  username: string;
  role: 'admin' | 'superadmin';
  created_at: string;
};

export type Team = {
  id: string;
  session_id: string;
  name: string;
};

export type TeamMember = {
  team_id: string;
  player_id: string;
};

export type Pair = {
  id: string;
  player1_id: string;
  player2_id: string | null;
  session_id: string;
  created_at: string;
};

export type Match = {
  id: string;
  session_id: string;
  team1_id: string | null;
  team2_id: string | null;
  best_of: number;
  winning_team_id: string | null;
  match_type?: 'singles' | 'doubles';
  is_ranked?: boolean;
  client_ref?: string | null;
  created_at: string;
  created_by?: string | null;
  updated_by?: string | null;
  updated_at?: string | null;
};

export type MatchGame = {
  id: string;
  match_id: string;
  game_number: number;
  pair1_id: string;
  pair2_id: string;
  pair1_score: number;
  pair2_score: number;
  winning_pair_id: string | null;
  pair1_p1_elo_before: number | null;
  pair1_p2_elo_before: number | null;
  pair2_p1_elo_before: number | null;
  pair2_p2_elo_before: number | null;
  pair1_elo_change: number | null;
  pair2_elo_change: number | null;
};

// Extended types with joined data
export type PairWithPlayers = Pair & {
  player1: Player;
  player2: Player | null;
};

export type TeamWithMembers = Team & {
  members: Player[];
};

export type MatchGameWithPairs = MatchGame & {
  pair1: PairWithPlayers;
  pair2: PairWithPlayers;
  winning_pair: PairWithPlayers | null;
};

export type MatchWithDetails = Match & {
  team1: Team | null;
  team2: Team | null;
  winning_team: Team | null;
  games: MatchGameWithPairs[];
  created_by_admin?: Admin | null;
  updated_by_admin?: Admin | null;
};

/** Shape returned by getMatchesWithDetails(): matches with their sets, pairs and session date. */
export type MatchWithGames = Match & {
  session?: Pick<Session, "date"> | null;
  games: (MatchGame & {
    pair1: PairWithPlayers | null;
    pair2: PairWithPlayers | null;
  })[];
};

/** A player plus full set record, streak, 5-set form, and recent-Elo data computed on the dashboard. */
export type EnrichedPlayer = Player & {
  winStreak: number;
  lossStreak: number;
  totalSets: number;
  setsWon?: number;
  setsLost?: number;
  winRate?: number;
  peakElo?: number;
  sparkline: number[];
  recentForm?: ("W" | "L")[];
};

/** All-time set record per player, shown beside the monthly leaderboard. */
export type AllTimeStat = {
  id: string;
  name: string;
  played: number;
  won: number;
  winRate: number;
  winStreak: number;
  lossStreak: number;
  totalSets: number;
  elo: number | null;
  has_left?: boolean | null;
  left_at?: string | null;
  recentForm?: ("W" | "L")[];
};

export type SessionWithDetails = Session & {
  teams: TeamWithMembers[];
  pairs: PairWithPlayers[];
  matches: MatchWithDetails[];
};

// Analytics types (based on sets/games, not overall matches)
export type PlayerStats = {
  player: Player;
  setsPlayed: number;
  setsWon: number;
  setsLost: number;
  winRate: number;
};

export type HeadToHeadResult = {
  playerA: Player;
  playerB: Player;
  timesFaced: number;
  playerAWins: number;
  playerBWins: number;
  playerAWinRate: number;
  sets: MatchGameWithPairs[];
};

export type PairStatsResult = {
  player1: Player;
  player2: Player;
  setsPlayed: number;
  wins: number;
  losses: number;
  winRate: number;
};

export type PartnerStats = {
  partner: Player;
  setsPlayed: number;
  wins: number;
  losses: number;
  winRate: number;
};

export type OpponentStats = {
  opponent: Player;
  setsPlayed: number;
  wins: number;
  losses: number;
  winRate: number;
};

// Underdog and Skill breakdown removed for Elo system

// Monthly leaderboard types
export type MonthlySnapshot = {
  id: string;
  month: string;        // ISO date string: '2026-06-01'
  player_id: string;
  sets_played: number;
  sets_won: number;
  sets_lost: number;
  win_rate: number;
  created_at: string;
};

export type MonthlyPlayerEntry = MonthlySnapshot & {
  player: Player;
};

// Records types
export type RecordEntry = {
  id: string;
  label: string;       // Player or pair name
  detail: string;      // Sub-label e.g. "vs Fasi · Session 12"
  value: number;       // Numeric record value
  href?: string;       // Optional link
};

export type Records = {
  mostSetsWon: RecordEntry[];
  mostSetsPlayed: RecordEntry[];
  bestWinRate: RecordEntry[];
  longestWinStreak: RecordEntry[];
  highestElo: RecordEntry[];
  biggestMarginWin: RecordEntry[];
  bestDuo: RecordEntry[];
  longestLossStreak: RecordEntry[];
};
