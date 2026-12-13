import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import type { Session } from '@/lib/core/types';
import type { LeagueMatch } from '@/lib/data';
import { parseDate } from '@/lib/format';
import { useTheme } from '@/providers/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';
import { Icon } from './ui/Icon';
import { Text } from './ui/Text';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function sessionCounts(sessionId: string, matches: LeagueMatch[]) {
  const ms = matches.filter((m) => m.session_id === sessionId);
  const players = new Set<string>();
  let setCount = 0;
  for (const m of ms) {
    for (const g of m.games) {
      if (g.winning_pair_id) setCount++;
      for (const p of [g.pair1, g.pair2]) {
        if (p?.player1_id) players.add(p.player1_id);
        if (p?.player2_id) players.add(p.player2_id);
      }
    }
  }
  return { sets: setCount, players: players.size };
}

/** Session row with a calendar-tile date: day number large, weekday small. */
export function SessionRow({ session, matches }: { session: Session; matches: LeagueMatch[] }) {
  const { c } = useTheme();
  const d = parseDate(session.date);
  const { sets, players } = sessionCounts(session.id, matches);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${session.name}, ${d.getDate()} ${MONTHS[d.getMonth()]}, ${sets} sets, ${players} players`}
      onPress={() => router.push({ pathname: '/session/[id]', params: { id: session.id } })}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        minHeight: 68,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: c.line,
        backgroundColor: pressed ? c.surfaceSunk : 'transparent',
      })}
    >
      <View
        style={{
          width: 48,
          height: 52,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: c.lineStrong,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: c.surface,
        }}
      >
        <Text style={{ fontFamily: fonts.monoMedium, fontSize: 10, letterSpacing: 1 }} color={c.accent}>
          {DAYS[d.getDay()].toUpperCase()}
        </Text>
        <Text style={{ fontFamily: fonts.displayBold, fontSize: 20, lineHeight: 24 }} maxFontSizeMultiplier={1.2}>
          {d.getDate()}
        </Text>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {session.name}
        </Text>
        <Text variant="caption">
          {MONTHS[d.getMonth()]} {d.getFullYear()} · {sets} sets · {players} players
        </Text>
      </View>
      <Icon name="chevron" size={18} color={c.faint} />
    </Pressable>
  );
}
