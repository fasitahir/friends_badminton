import { z } from "zod";

export const uuidSchema = z.string().uuid("Invalid identifier");

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, "Date must be YYYY-MM-DD");

export const yearMonthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Month must be YYYY-MM");

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required").max(100, "Username too long"),
  password: z.string().min(1, "Password is required").max(200, "Password too long"),
});

export const playerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(50, "Name too long"),
  nickname: z.string().trim().max(30, "Nickname too long").nullable().optional(),
  is_temporary: z.boolean().default(false).optional(),
  has_left: z.boolean().default(false).optional(),
  left_at: isoDateSchema.nullable().optional(),
});

export const sessionSchema = z.object({
  name: z.string().trim().min(1, "Session name is required").max(100, "Name too long"),
  date: isoDateSchema,
  notes: z.string().trim().max(500, "Notes too long").nullable().optional(),
});

export const teamSchema = z.object({
  session_id: uuidSchema,
  name: z.string().trim().min(1, "Team name is required").max(60, "Team name too long"),
  player_ids: z.array(uuidSchema).max(32, "Too many players in team"),
});

export const pairSchema = z
  .object({
    player1_id: uuidSchema,
    player2_id: uuidSchema.nullable().optional(),
    session_id: uuidSchema,
  })
  .refine((data) => !data.player2_id || data.player1_id !== data.player2_id, {
    message: "A player cannot be paired with themselves",
    path: ["player2_id"],
  });

export const matchSchema = z
  .object({
    session_id: uuidSchema,
    match_type: z.enum(["singles", "doubles"]).default("doubles").optional(),
    is_ranked: z.boolean().default(true).optional(),
    team1_id: uuidSchema.nullable().optional(),
    team2_id: uuidSchema.nullable().optional(),
    best_of: z.coerce.number().refine((v) => [1, 3, 5, 7, 9, 11, 13, 15].includes(v), {
      message: "Best of must be 1, 3, 5, 7, 9, 11, 13, or 15",
    }),
    winning_team_id: uuidSchema.nullable().optional(),
  })
  .refine(
    (data) => {
      if (data.team1_id && data.team2_id) {
        return data.team1_id !== data.team2_id;
      }
      return true;
    },
    {
      message: "A team cannot play against itself",
      path: ["team2_id"],
    }
  );

export const matchGameSchema = z
  .object({
    match_id: uuidSchema,
    game_number: z.coerce.number().int().min(1, "Game number must be positive").max(15),
    pair1_id: uuidSchema,
    pair2_id: uuidSchema,
    pair1_score: z.coerce.number().int().min(0, "Score cannot be negative").max(99, "Score too high"),
    pair2_score: z.coerce.number().int().min(0, "Score cannot be negative").max(99, "Score too high"),
    winning_pair_id: uuidSchema.nullable().optional(),
  })
  .refine((g) => g.pair1_id !== g.pair2_id, {
    message: "A pair cannot play against itself",
    path: ["pair2_id"],
  })
  .refine((g) => g.pair1_score !== g.pair2_score, {
    message: "Scores cannot be tied",
    path: ["pair2_score"],
  });

export const matchGameInputSchema = z
  .object({
    game_number: z.coerce.number().int().min(1, "Game number must be positive").max(15),
    pair1_id: uuidSchema,
    pair2_id: uuidSchema,
    pair1_score: z.coerce.number().int().min(0, "Score cannot be negative").max(99, "Score too high"),
    pair2_score: z.coerce.number().int().min(0, "Score cannot be negative").max(99, "Score too high"),
    winning_pair_id: uuidSchema.nullable().optional(),
  })
  .refine((g) => g.pair1_id !== g.pair2_id, {
    message: "A pair cannot play against itself",
    path: ["pair2_id"],
  })
  .refine((g) => g.pair1_score !== g.pair2_score, {
    message: "Scores cannot be tied",
    path: ["pair2_score"],
  });

export const scheduleMatchInputSchema = z
  .object({
    match_order: z.coerce.number().int().min(1).max(200),
    t1_player1_id: uuidSchema,
    t1_player2_id: uuidSchema,
    t2_player1_id: uuidSchema,
    t2_player2_id: uuidSchema,
    sitting_out_player_id: uuidSchema.nullable(),
  })
  .refine(
    (m) => {
      const players = [m.t1_player1_id, m.t1_player2_id, m.t2_player1_id, m.t2_player2_id];
      return new Set(players).size === 4;
    },
    { message: "All four players in a scheduled match must be distinct" }
  );

export const saveScheduleSchema = z.object({
  session_id: uuidSchema,
  matches: z.array(scheduleMatchInputSchema).max(200, "Schedule too long"),
});

export type PlayerFormData = z.infer<typeof playerSchema>;
export type SessionFormData = z.infer<typeof sessionSchema>;
export type TeamFormData = z.infer<typeof teamSchema>;
export type PairFormData = z.infer<typeof pairSchema>;
export type MatchFormData = z.infer<typeof matchSchema>;
export type MatchGameFormData = z.infer<typeof matchGameSchema>;
export type MatchGameInput = z.infer<typeof matchGameInputSchema>;
export type ScheduleMatchInput = z.infer<typeof scheduleMatchInputSchema>;
