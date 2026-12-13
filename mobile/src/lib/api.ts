/**
 * Client for the website's /api/mobile endpoints. Reads go straight to
 * Supabase (read-only key); every write goes through the website, which
 * checks the admin token and uses the same database functions as its own forms.
 */

// Literal dot access is required: Expo only inlines EXPO_PUBLIC_ vars written this way.
const BASE = (process.env.EXPO_PUBLIC_API_URL ?? 'https://friends-badminton.vercel.app').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data: Record<string, unknown> | null = null,
  ) {
    super(message);
  }
}

async function call<T>(path: string, init: RequestInit & { token?: string | null } = {}): Promise<T> {
  const { token, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`${BASE}/api/mobile${path}`, {
      ...rest,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(rest.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError('No connection. Check your internet and try again.', 0);
  }
  const body = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok) throw new ApiError(body?.error ?? `Something went wrong (${res.status}).`, res.status, body as Record<string, unknown> | null);
  return body as T;
}

export type AdminInfo = { username: string; role: 'admin' | 'superadmin' };

export function login(username: string, password: string) {
  return call<{ token: string; expiresAt: string; admin: AdminInfo }>('/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export function me(token: string) {
  return call<{ admin: AdminInfo }>('/me', { token });
}

export function createSession(token: string, input: { client_ref: string; name: string; date: string; notes?: string | null }) {
  return call<{ sessionId: string; existing: boolean }>('/sessions', { method: 'POST', token, body: JSON.stringify(input) });
}

export type MatchInput = {
  client_ref: string;
  session_id: string;
  match_type: 'doubles' | 'singles';
  is_ranked: boolean;
  /** Any odd number from 1 to 15. */
  best_of: number;
  /** Each set names its own players, so pairs can change from set to set. */
  sets: { side1: string[]; side2: string[]; score1: number; score2: number }[];
  force?: boolean;
};

export function recordMatch(token: string, input: MatchInput) {
  return call<{ matchId: string; alreadySaved: boolean }>('/matches', { method: 'POST', token, body: JSON.stringify(input) });
}

/** Replace a match's sets (new sets added, scores corrected). Elo is recalculated on the server. */
export function updateMatch(token: string, matchId: string, input: Omit<MatchInput, 'client_ref' | 'force'>) {
  return call<{ ok: true }>(`/matches/${matchId}`, { method: 'PATCH', token, body: JSON.stringify(input) });
}

export function deleteMatch(token: string, matchId: string) {
  return call<{ ok: true }>(`/matches/${matchId}`, { method: 'DELETE', token });
}
