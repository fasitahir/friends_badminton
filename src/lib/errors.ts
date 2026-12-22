/**
 * Maps Postgres / PostgREST errors to safe, user-facing messages so internal
 * schema, table, constraint, and RPC details are never leaked to clients.
 */

type PgLikeError = {
  code?: string | null;
  message?: string | null;
  details?: string | null;
  hint?: string | null;
};

const CODE_MESSAGES: Record<string, string> = {
  "23505": "This record already exists.",
  "23503": "Cannot complete this change because related records exist.",
  "22P02": "Invalid identifier or input format.",
  "23514": "The provided values violate a validation constraint.",
  "42501": "You do not have permission to perform this action.",
  PGRST116: "The requested record was not found.",
};

export function sanitizeDbError(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
  context?: string
): string {
  if (context) {
    console.error(`[${context}]`, error);
  } else {
    console.error(error);
  }

  if (error && typeof error === "object") {
    const pgErr = error as PgLikeError;
    if (pgErr.code && pgErr.code in CODE_MESSAGES) {
      return CODE_MESSAGES[pgErr.code];
    }
  }

  return fallback;
}
