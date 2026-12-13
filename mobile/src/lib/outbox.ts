import { useSyncExternalStore } from 'react';
import { ApiError, createSession, recordMatch, updateMatch, type MatchInput } from './api';
import { getPref, setPref } from './storage';

/**
 * Everything an admin saves goes here first, then uploads. With signal that
 * takes a moment; without, it waits on the phone and uploads by itself later.
 * Each new match carries a ref made on the phone, and the server stores each
 * ref at most once, so retries can never create duplicates.
 *
 * After an upload the item stays (status "uploaded") until a download that
 * started after the upload has the server's copy, so nothing blinks out of view.
 */

export type SessionPayload = { name: string; date: string; notes: string | null };
export type MatchPayload = Omit<MatchInput, 'client_ref' | 'force'>;

type Base = {
  ref: string;
  createdAt: string;
  status: 'pending' | 'duplicate' | 'failed' | 'uploaded';
  error?: string;
  /** Id the server gave it, once uploaded. */
  serverId?: string;
  uploadedAt?: number;
};

export type SessionItem = Base & { kind: 'session'; payload: SessionPayload };
export type MatchItem = Base & {
  kind: 'match';
  payload: MatchPayload;
  force?: boolean;
  duplicate?: { recordedBy: string | null };
};
/** New sets or corrected scores for a match that is already on the server. */
export type EditItem = Base & { kind: 'edit'; matchId: string; payload: MatchPayload };
export type OutboxItem = SessionItem | MatchItem | EditItem;

type State = {
  items: OutboxItem[];
  /** Local session ref -> id the server gave it. */
  sessionMap: Record<string, string>;
  /** The server rejected the sign-in; uploads wait until the admin signs in again. */
  needsSignIn: boolean;
};

const KEY = 'outbox-v1';

function load(): State {
  try {
    const raw = getPref(KEY);
    if (raw) return { needsSignIn: false, ...JSON.parse(raw) };
  } catch {}
  return { items: [], sessionMap: {}, needsSignIn: false };
}

let state: State = load();
const listeners = new Set<() => void>();

function commit(next: State) {
  state = next;
  setPref(KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
}

const patch = (ref: string, changes: Partial<OutboxItem>) =>
  commit({ ...state, items: state.items.map((i) => (i.ref === ref ? ({ ...i, ...changes } as OutboxItem) : i)) });

const ORDER: Record<OutboxItem['kind'], number> = { session: 0, match: 1, edit: 2 };

export const outbox = {
  get: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  find: (ref: string) => state.items.find((i) => i.ref === ref),
  add(item: OutboxItem) {
    commit({ ...state, items: [...state.items, item] });
  },
  remove(ref: string) {
    commit({ ...state, items: state.items.filter((i) => i.ref !== ref) });
  },

  /**
   * Save new sets or scores for an existing match. A match still waiting on
   * the phone is simply rewritten; one already uploaded gets a queued edit
   * (replacing any earlier edit of it that has not gone up yet).
   */
  editMatch(matchId: string, payload: MatchPayload): string {
    const waiting = state.items.find((i) => i.kind === 'match' && i.ref === matchId && i.status !== 'uploaded');
    if (waiting) {
      patch(waiting.ref, { payload, status: 'pending', error: undefined, duplicate: undefined } as Partial<MatchItem>);
      return waiting.ref;
    }
    const uploaded = state.items.find((i) => i.kind === 'match' && (i.serverId === matchId || i.ref === matchId) && i.status === 'uploaded');
    const serverId = uploaded?.serverId ?? matchId;
    const items = state.items.filter((i) => !(i.kind === 'edit' && i.matchId === serverId && i.status !== 'uploaded'));
    const ref = `${serverId}:edit:${Date.now()}`;
    commit({
      ...state,
      items: [...items, { kind: 'edit', ref, matchId: serverId, payload, createdAt: new Date().toISOString(), status: 'pending' }],
    });
    return ref;
  },

  /** "Keep both" on a possible duplicate: upload it anyway. */
  keepAnyway(ref: string) {
    patch(ref, { status: 'pending', force: true, duplicate: undefined, error: undefined } as Partial<MatchItem>);
  },

  /** Session id as the server knows it (a local ref becomes the real id once uploaded). */
  resolveSession: (id: string) => state.sessionMap[id] ?? id,

  /** Drop uploaded items once a download that started after their upload has arrived. */
  prune(downloadStartedAt: number) {
    const keep = state.items.filter((i) => !(i.status === 'uploaded' && (i.uploadedAt ?? 0) < downloadStartedAt));
    if (keep.length !== state.items.length) commit({ ...state, items: keep });
  },

  signedIn() {
    if (state.needsSignIn) commit({ ...state, needsSignIn: false });
  },
};

export function useOutbox() {
  return useSyncExternalStore(outbox.subscribe, outbox.get, outbox.get);
}

let running: Promise<number> | null = null;

/**
 * Upload what's waiting, oldest first: sessions, then the matches recorded in
 * them, then edits. Stops quietly when offline and resumes next time. Returns
 * how many items were uploaded.
 */
export function flushOutbox(token: string | null): Promise<number> {
  if (!token) return Promise.resolve(0);
  if (running) return running;
  running = (async () => {
    let uploaded = 0;
    const queue = [...state.items]
      .filter((i) => i.status === 'pending')
      .sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || a.createdAt.localeCompare(b.createdAt));

    for (const item of queue) {
      try {
        if (item.kind === 'session') {
          const { sessionId } = await createSession(token, { client_ref: item.ref, ...item.payload });
          commit({
            ...state,
            sessionMap: { ...state.sessionMap, [item.ref]: sessionId },
            items: state.items.map((i) => (i.ref === item.ref ? { ...i, status: 'uploaded', serverId: sessionId, uploadedAt: Date.now() } : i)),
          });
        } else {
          const sid = state.sessionMap[item.payload.session_id] ?? item.payload.session_id;
          // Its session is still waiting (or failed); try again after it uploads.
          if (state.items.some((i) => i.kind === 'session' && i.ref === sid && i.status !== 'uploaded')) continue;
          const current = state.items.find((i) => i.ref === item.ref);
          if (!current || current.status !== 'pending') continue; // edited or removed meanwhile
          if (current.kind === 'match') {
            const { matchId } = await recordMatch(token, { ...current.payload, session_id: sid, client_ref: current.ref, force: current.force });
            patch(current.ref, { status: 'uploaded', serverId: matchId, uploadedAt: Date.now() });
          } else if (current.kind === 'edit') {
            await updateMatch(token, current.matchId, { ...current.payload, session_id: sid });
            patch(current.ref, { status: 'uploaded', serverId: current.matchId, uploadedAt: Date.now() });
          }
        }
        uploaded++;
      } catch (err) {
        const status = err instanceof ApiError ? err.status : 0;
        if (status === 0 || status >= 500) break; // offline or server trouble: retry later
        if (status === 401) {
          commit({ ...state, needsSignIn: true });
          break;
        }
        const recordedBy =
          err instanceof ApiError ? ((err.data?.duplicate as { recordedBy?: string | null } | undefined)?.recordedBy ?? null) : null;
        patch(
          item.ref,
          status === 409
            ? ({ status: 'duplicate', duplicate: { recordedBy } } as Partial<MatchItem>)
            : { status: 'failed', error: err instanceof Error ? err.message : 'Could not upload' },
        );
      }
    }
    return uploaded;
  })().finally(() => {
    running = null;
  });
  return running;
}
