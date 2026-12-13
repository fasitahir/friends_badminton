import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { SessionRow } from '@/components/SessionRow';
import { IconButton, PageHeader, Screen } from '@/components/ui/Screen';
import { useAuth } from '@/providers/AuthProvider';
import { EmptyState, ErrorState, LoadingBlocks } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import type { Session } from '@/lib/core/types';
import { useLeague } from '@/lib/data';
import { monthLabel } from '@/lib/format';

export default function Sessions() {
  const { league, isLoading, error, refetch, refresh } = useLeague();
  const { token } = useAuth();

  const groups = useMemo(() => {
    const map = new Map<string, Session[]>();
    for (const s of league?.sessions ?? []) {
      const key = s.date.slice(0, 7);
      map.set(key, [...(map.get(key) ?? []), s]);
    }
    return [...map.entries()];
  }, [league]);

  return (
    <Screen withTabBar onRefresh={refresh}>
      <PageHeader
        eyebrow={`${league?.sessions.length ?? 0} logged`}
        title="Sessions"
        right={token ? <IconButton icon="plus" label="New session" onPress={() => router.push('/new-session')} /> : undefined}
      />
      {isLoading ? (
        <LoadingBlocks />
      ) : error ? (
        <ErrorState message={error.message} onRetry={() => refetch()} />
      ) : groups.length ? (
        groups.map(([month, list]) => (
          <View key={month}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
              <Text variant="heading">{monthLabel(month)}</Text>
              <Text variant="label">
                {list.length} {list.length === 1 ? 'session' : 'sessions'}
              </Text>
            </View>
            {list.map((s) => (
              <SessionRow key={s.id} session={s} matches={league!.matches} />
            ))}
          </View>
        ))
      ) : (
        <EmptyState icon="calendar" title="No sessions yet" body="Sessions recorded on the website show up here." />
      )}
    </Screen>
  );
}
