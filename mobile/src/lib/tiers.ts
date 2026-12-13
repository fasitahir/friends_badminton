import type { IconName } from '@/components/ui/Icon';

export type Tier = { label: string; icon: IconName; floor: number; next: number | null };

/** Same thresholds as the web app, with drawn icons instead of emoji. */
const TIERS: Tier[] = [
  { label: 'Legend', icon: 'flame', floor: 1500, next: null },
  { label: 'Grandmaster', icon: 'crown', floor: 1300, next: 1500 },
  { label: 'Master', icon: 'diamond', floor: 1050, next: 1300 },
  { label: 'Expert', icon: 'bolt', floor: 850, next: 1050 },
  { label: 'Club Player', icon: 'star', floor: 700, next: 850 },
  { label: 'Beginner', icon: 'target', floor: 600, next: 700 },
  { label: 'Rookie', icon: 'shuttle', floor: 500, next: 600 },
  { label: 'Backyard', icon: 'leaf', floor: 400, next: 500 },
];

export function tierFor(elo: number | null | undefined): Tier {
  const e = elo ?? 600;
  return TIERS.find((t) => e >= t.floor) ?? TIERS[TIERS.length - 1];
}

export function nextTier(elo: number | null | undefined): { tier: Tier; progress: number } | null {
  const e = elo ?? 600;
  const current = tierFor(e);
  if (current.next == null) return null;
  const idx = TIERS.indexOf(current);
  const up = TIERS[idx - 1];
  const progress = Math.min(1, Math.max(0, (e - current.floor) / (current.next - current.floor)));
  return { tier: up, progress };
}
