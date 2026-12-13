import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { PlayerRow } from '@/components/PlayerRow';
import { Icon } from '@/components/ui/Icon';
import { PageHeader, Screen } from '@/components/ui/Screen';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, ErrorState, LoadingBlocks } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useLeague } from '@/lib/data';
import { useTheme } from '@/providers/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

type Filter = 'active' | 'guests' | 'left';

export default function Players() {
  const { c } = useTheme();
  const { summaries, topperId, isLoading, error, refetch, refresh } = useLeague();
  const [filter, setFilter] = useState<Filter>('active');
  const [query, setQuery] = useState('');

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...summaries.values()]
      .filter((s) => {
        const p = s.player;
        if (filter === 'active' && (p.is_temporary || p.has_left)) return false;
        if (filter === 'guests' && !p.is_temporary) return false;
        if (filter === 'left' && !p.has_left) return false;
        return !q || p.name.toLowerCase().includes(q) || (p.nickname ?? '').toLowerCase().includes(q);
      })
      .sort((a, b) => b.player.elo_rating - a.player.elo_rating);
  }, [summaries, filter, query]);

  return (
    <Screen withTabBar onRefresh={refresh}>
      <PageHeader eyebrow={`${summaries.size} on the roster`} title="Players" />

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          minHeight: 48,
          paddingHorizontal: 14,
          borderRadius: radius.md,
          backgroundColor: c.surface,
          borderWidth: 1,
          borderColor: c.line,
        }}
      >
        <Icon name="search" size={19} color={c.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search players"
          placeholderTextColor={c.faint}
          accessibilityLabel="Search players"
          autoCorrect={false}
          returnKeyType="search"
          style={{ flex: 1, fontFamily: fonts.body, fontSize: 16, color: c.ink, paddingVertical: 12 }}
        />
        {query ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10} onPress={() => setQuery('')}>
            <Icon name="close" size={18} color={c.muted} />
          </Pressable>
        ) : null}
      </View>

      <Segmented<Filter>
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'active', label: 'Regulars' },
          { value: 'guests', label: 'Guests' },
          { value: 'left', label: 'Former' },
        ]}
      />

      {isLoading ? (
        <LoadingBlocks />
      ) : error ? (
        <ErrorState message={error.message} onRetry={() => refetch()} />
      ) : list.length ? (
        <View style={{ gap: 2, marginTop: -6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4, marginBottom: 4 }}>
            <Text variant="label">Ranked by Elo</Text>
            <Text variant="label">Elo</Text>
          </View>
          {list.map((s, i) => (
            <PlayerRow key={s.player.id} summary={s} rank={i + 1} topper={s.player.id === topperId} />
          ))}
        </View>
      ) : (
        <EmptyState
          icon="players"
          title={query ? 'No one by that name' : 'Nobody here yet'}
          body={query ? 'Try a first name or nickname.' : undefined}
        />
      )}
    </Screen>
  );
}
