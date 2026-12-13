import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { Button, TextField } from '@/components/ui/Form';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { EmptyState } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import * as Crypto from 'expo-crypto';
import { useLeague } from '@/lib/data';
import { longDate } from '@/lib/format';
import { flushOutbox, outbox } from '@/lib/outbox';
import { useAuth } from '@/providers/AuthProvider';
import { useTheme } from '@/providers/ThemeProvider';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** New session: defaults to today and the weekday name, as the group names them. */
export default function NewSession() {
  const { c } = useTheme();
  const queryClient = useQueryClient();
  const { token } = useAuth();
  const { league } = useLeague();
  const [date, setDate] = useState(() => new Date());
  const [name, setName] = useState(() => WEEKDAYS[new Date().getDay()]);
  const [nameTouched, setNameTouched] = useState(false);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shift = (days: number) => {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    setDate(next);
    if (!nameTouched) setName(WEEKDAYS[next.getDay()]);
  };

  const isToday = iso(date) === iso(new Date());

  const save = async () => {
    if (!token) return;
    if (!name.trim()) {
      setError('Give the session a name.');
      return;
    }
    // Same name on the same day already exists (maybe made by another admin): just open it.
    const same = league?.sessions.find((s) => s.date === iso(date) && s.name.trim().toLowerCase() === name.trim().toLowerCase());
    if (same) {
      router.replace({ pathname: '/session/[id]', params: { id: same.id } });
      return;
    }
    setSaving(true);
    setError(null);
    // Saved on the phone first; uploads now if there's signal, later if not.
    const ref = Crypto.randomUUID();
    outbox.add({
      kind: 'session',
      ref,
      createdAt: new Date().toISOString(),
      status: 'pending',
      payload: { name: name.trim(), date: iso(date), notes: notes.trim() || null },
    });
    const uploaded = await flushOutbox(token);
    if (uploaded) await queryClient.invalidateQueries({ queryKey: ['league'] });
    router.replace({ pathname: '/session/[id]', params: { id: outbox.resolveSession(ref) } });
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="title">New session</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/sessions'))}
          style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.surfaceSunk : c.surface, borderWidth: 1, borderColor: c.line })}
        >
          <Icon name="close" size={20} />
        </Pressable>
      </View>

      {!token ? (
        <EmptyState icon="lock" title="Admins only" body="Sign in under Settings with your website login." />
      ) : (
        <>
          <View style={{ gap: 6 }}>
            <Text variant="label">Date</Text>
            <Card style={{ flexDirection: 'row', alignItems: 'center', padding: 8, gap: 8 }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Previous day" onPress={() => shift(-1)} style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.surfaceSunk : 'transparent' })}>
                <Icon name="back" size={22} />
              </Pressable>
              <View style={{ flex: 1, alignItems: 'center' }} accessible accessibilityLabel={longDate(iso(date))}>
                <Text variant="heading">{longDate(iso(date))}</Text>
                <Text variant="caption" color={isToday ? c.accent : c.muted}>
                  {isToday ? 'Today' : WEEKDAYS[date.getDay()]}
                </Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Next day" onPress={() => shift(1)} style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.surfaceSunk : 'transparent' })}>
                <Icon name="chevron" size={22} />
              </Pressable>
            </Card>
          </View>

          <TextField
            label="Name"
            value={name}
            onChangeText={(t) => {
              setName(t);
              setNameTouched(true);
            }}
            maxLength={100}
          />
          <TextField label="Notes (optional)" value={notes} onChangeText={setNotes} maxLength={500} multiline style={{ minHeight: 88, paddingTop: 14, textAlignVertical: 'top' }} />

          {error ? (
            <Text variant="caption" color={c.loss}>
              {error}
            </Text>
          ) : null}
          <Button label="Create session" icon="plus" onPress={save} loading={saving} />
        </>
      )}
    </Screen>
  );
}
