import { useSyncExternalStore } from 'react';
import { ApiError, createSession, recordMatch, type MatchInput } from './api';
import { getPref, setPref } from './storage';

/**
 * Everything an admin saves goes here first, then uploads. With signal that
 * takes a moment; without, it waits on the phone and uploads by itself later.
 * Each item carries a ref made on the phone, and the server stores each ref at
 * most once, so retries can never create duplicates.
 */

export type SessionPayload = { name: string; date: string; notes: string | null };
export type MatchPayload = Omit<MatchInput, 'client_ref' | 'force'>;

type Base = {
  ref: string;
  createdAt: string;
  status: 'pending' | 'duplicate' | 'failed';
  error?: string;
};

export type SessionItem = Base & { kind: 'session'; payload: SessionPayload };
export type MatchItem = Base & {
  kind: 'match';
  payload: MatchPayload;
  force?: boolean;
  duplicate?: { recordedBy: string | null };
};
export type OutboxItem = SessionItem | MatchItem;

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
  /** "Keep both" on a possible duplicate: upload it anyway. */
  keepAnyway(ref: string) {
    commit({
      ...state,
      items: state.items.map((i) =>
        i.ref === ref && i.kind === 'match' ? { ...i, status: 'pending' as const, force: true, duplicate: undefined, error: undefined } : i,
      ),
    });
  },
  /** Session id as the server knows it (a local ref becomes the real id once uploaded). */
  resolveSession: (id: string) => state.sessionMap[id] ?? id,
  signedIn() {
    if (state.needsSignIn) commit({ ...state, needsSignIn: false });
  },
};

export function useOutbox() {
  return useSyncExternalStore(outbox.subscribe, outbox.get, outbox.get);
}

let running: Promise<number> | null = null;

/**
 * Upload what's waiting, oldest first; sessions before the matches recorded in
 * them. Stops quietly when offline and resumes next time. Returns how many
 * items were uploaded.
 */
export function flushOutbox(token: string | null): Promise<number> {
  if (!token) return Promise.resolve(0);
  if (running) return running;
  running = (async () => {
    let uploaded = 0;
    const queue = [...state.items]
      .filter((i) => i.status === 'pending')
      .sort((a, b) => (a.kind === b.kind ? a.createdAt.localeCompare(b.createdAt) : a.kind === 'session' ? -1 : 1));

    for (const item of queue) {
      try {
        if (item.kind === 'session') {
          const { sessionId } = await createSession(token, { client_ref: item.ref, ...item.payload });
          commit({
            ...state,
            sessionMap: { ...state.sessionMap, [item.ref]: sessionId },
            items: state.items.filter((i) => i.ref !== item.ref),
          });
        } else {
          const sid = state.sessionMap[item.payload.session_id] ?? item.payload.session_id;
          // Its session is still waiting (or failed); try again after it uploads.
          if (state.items.some((i) => i.kind === 'session' && i.ref === sid)) continue;
          await recordMatch(token, { ...item.payload, session_id: sid, client_ref: item.ref, force: item.force });
          commit({ ...state, items: state.items.filter((i) => i.ref !== item.ref) });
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
        const patch =
          status === 409
            ? { status: 'duplicate' as const, duplicate: { recordedBy } }
            : { status: 'failed' as const, error: err instanceof Error ? err.message : 'Could not upload' };
        commit({ ...state, items: state.items.map((i) => (i.ref === item.ref ? ({ ...i, ...patch } as OutboxItem) : i)) });
      }
    }
    return uploaded;
  })().finally(() => {
    running = null;
  });
  return running;
}
