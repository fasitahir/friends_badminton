import "server-only";

import { revalidatePath, revalidateTag } from "next/cache";
import { CACHE_TAGS, type CacheTag } from "./cache-tags";

function expireTags(...tags: CacheTag[]) {
  for (const tag of tags) {
    // Next.js 16 two-argument revalidateTag with immediate expiration for read-your-writes.
    revalidateTag(tag, { expire: 0 });
  }
}

export function revalidatePlayers(playerId?: string) {
  expireTags(CACHE_TAGS.players, CACHE_TAGS.analytics, CACHE_TAGS.monthlySnapshots);
  revalidatePath("/");
  revalidatePath("/players");
  revalidatePath("/analytics");
  revalidatePath("/records");
  if (playerId) {
    revalidatePath(`/players/${playerId}`);
  }
}

export function revalidateSessions(sessionId?: string) {
  expireTags(CACHE_TAGS.sessions, CACHE_TAGS.matches, CACHE_TAGS.analytics, CACHE_TAGS.players);
  revalidatePath("/");
  revalidatePath("/sessions");
  revalidatePath("/analytics");
  revalidatePath("/players");
  revalidatePath("/records");
  if (sessionId) {
    revalidatePath(`/sessions/${sessionId}`);
  }
}

export function revalidateMatches(sessionId?: string) {
  expireTags(
    CACHE_TAGS.matches,
    CACHE_TAGS.players,
    CACHE_TAGS.analytics,
    CACHE_TAGS.monthlySnapshots
  );
  revalidatePath("/");
  revalidatePath("/sessions");
  revalidatePath("/analytics");
  revalidatePath("/players");
  revalidatePath("/records");
  if (sessionId) {
    revalidatePath(`/sessions/${sessionId}`);
  }
}

export function revalidateSnapshots() {
  expireTags(CACHE_TAGS.monthlySnapshots);
  revalidatePath("/");
}

export function revalidateSessionDetail(sessionId: string) {
  expireTags(CACHE_TAGS.sessions);
  revalidatePath(`/sessions/${sessionId}`);
}
