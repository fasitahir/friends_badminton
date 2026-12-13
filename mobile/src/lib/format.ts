const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Parses 'YYYY-MM-DD' as a local date (not UTC), so the day never shifts. */
export function parseDate(value: string) {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

/** "Sat 14 Dec" */
export function shortDate(value: string | null | undefined) {
  if (!value) return '';
  const d = parseDate(value);
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
}

/** "Saturday, 14 December 2026" style, compact: "14 December 2026" */
export function longDate(value: string | null | undefined) {
  if (!value) return '';
  const d = parseDate(value);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** "2026-12" -> "December 2026" */
export function monthLabel(key: string) {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** "2026-12" -> "Dec" */
export function monthShort(key: string) {
  const [, m] = key.split('-').map(Number);
  return MONTHS[m - 1].slice(0, 3);
}

export function pct(value: number, digits = 0) {
  return `${value.toFixed(digits)}%`;
}

/** Sets can be fractional (temporary players count half); show .5 only when needed. */
export function sets(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function signed(value: number) {
  const r = Math.round(value);
  return r > 0 ? `+${r}` : r < 0 ? `−${Math.abs(r)}` : '0';
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0];
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}
