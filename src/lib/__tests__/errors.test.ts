import { describe, expect, it, vi } from "vitest";
import { sanitizeDbError } from "@/lib/errors";

describe("sanitizeDbError", () => {
  it("maps known Postgres codes without leaking internal SQL messages", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    const dup = sanitizeDbError(
      { code: "23505", message: 'duplicate key value violates unique constraint "pairs_unique"' },
      "Fallback"
    );
    expect(dup).toBe("This record already exists.");
    expect(dup).not.toContain("pairs_unique");

    const fk = sanitizeDbError(
      { code: "23503", message: "violates foreign key constraint match_games_pair1_id_fkey" },
      "Fallback"
    );
    expect(fk).toBe("Cannot complete this change because related records exist.");
    expect(fk).not.toContain("match_games");

    const unknown = sanitizeDbError(
      { code: "99999", message: "internal relation secret_table failed" },
      "Safe fallback message"
    );
    expect(unknown).toBe("Safe fallback message");
    expect(unknown).not.toContain("secret_table");

    spy.mockRestore();
  });
});
