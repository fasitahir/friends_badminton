import { describe, expect, it } from "vitest";
import {
  isoDateSchema,
  loginSchema,
  matchGameInputSchema,
  pairSchema,
  playerSchema,
  saveScheduleSchema,
  sessionSchema,
  yearMonthSchema,
} from "@/lib/validations";

const UUID_A = "11111111-1111-4111-8111-111111111111";
const UUID_B = "22222222-2222-4222-8222-222222222222";
const UUID_C = "33333333-3333-4333-8333-333333333333";
const UUID_D = "44444444-4444-4444-8444-444444444444";
const UUID_S = "55555555-5555-4555-8555-555555555555";

describe("validations", () => {
  it("enforces strict YYYY-MM-DD dates and YYYY-MM months", () => {
    expect(isoDateSchema.safeParse("2026-09-15").success).toBe(true);
    expect(isoDateSchema.safeParse("2026-13-01").success).toBe(false);
    expect(isoDateSchema.safeParse("not-a-date").success).toBe(false);

    expect(yearMonthSchema.safeParse("2026-09").success).toBe(true);
    expect(yearMonthSchema.safeParse("2026-00").success).toBe(false);
    expect(yearMonthSchema.safeParse("2026-9").success).toBe(false);
  });

  it("validates players and rejects bad departure dates", () => {
    expect(
      playerSchema.safeParse({ name: "Ali", nickname: "Smash", has_left: true, left_at: "2026-06-01" })
        .success
    ).toBe(true);
    expect(playerSchema.safeParse({ name: "   " }).success).toBe(false);
    expect(
      playerSchema.safeParse({ name: "Ali", has_left: true, left_at: "June 1" }).success
    ).toBe(false);
  });

  it("supports singles pairs and rejects self-pairing", () => {
    expect(
      pairSchema.safeParse({ session_id: UUID_S, player1_id: UUID_A, player2_id: null }).success
    ).toBe(true);
    expect(
      pairSchema.safeParse({ session_id: UUID_S, player1_id: UUID_A, player2_id: UUID_A }).success
    ).toBe(false);
  });

  it("rejects tied scores, negative scores, and self-play in match games", () => {
    expect(
      matchGameInputSchema.safeParse({
        game_number: 1,
        pair1_id: UUID_A,
        pair2_id: UUID_B,
        pair1_score: 21,
        pair2_score: 18,
      }).success
    ).toBe(true);

    expect(
      matchGameInputSchema.safeParse({
        game_number: 1,
        pair1_id: UUID_A,
        pair2_id: UUID_B,
        pair1_score: 21,
        pair2_score: 21,
      }).success
    ).toBe(false);

    expect(
      matchGameInputSchema.safeParse({
        game_number: 1,
        pair1_id: UUID_A,
        pair2_id: UUID_A,
        pair1_score: 21,
        pair2_score: 15,
      }).success
    ).toBe(false);

    expect(
      matchGameInputSchema.safeParse({
        game_number: 1,
        pair1_id: UUID_A,
        pair2_id: UUID_B,
        pair1_score: -1,
        pair2_score: 21,
      }).success
    ).toBe(false);
  });

  it("validates session, login, and schedule schemas", () => {
    expect(sessionSchema.safeParse({ name: "Friday Night", date: "2026-10-02" }).success).toBe(true);
    expect(loginSchema.safeParse({ username: "admin", password: "secret" }).success).toBe(true);
    expect(
      saveScheduleSchema.safeParse({
        session_id: UUID_S,
        matches: [
          {
            match_order: 1,
            t1_player1_id: UUID_A,
            t1_player2_id: UUID_B,
            t2_player1_id: UUID_C,
            t2_player2_id: UUID_D,
            sitting_out_player_id: null,
          },
        ],
      }).success
    ).toBe(true);
    // Rejects duplicate player in a scheduled match
    expect(
      saveScheduleSchema.safeParse({
        session_id: UUID_S,
        matches: [
          {
            match_order: 1,
            t1_player1_id: UUID_A,
            t1_player2_id: UUID_A,
            t2_player1_id: UUID_C,
            t2_player2_id: UUID_D,
            sitting_out_player_id: null,
          },
        ],
      }).success
    ).toBe(false);
  });
});
