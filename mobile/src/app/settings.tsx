import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { BrandMark } from '@/components/Brand';
import { Card } from '@/components/ui/Card';
import { Button, TextField, type TextInputRef } from '@/components/ui/Form';
import { useOutbox } from '@/lib/outbox';
import { useAuth } from '@/providers/AuthProvider';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useTheme, type ThemePref } from '@/providers/ThemeProvider';
import { radius } from '@/theme/tokens';

const THEMES: { value: ThemePref; label: string; icon: IconName; hint: string }[] = [
  { value: 'system', label: 'Match phone', icon: 'device', hint: 'Follows your phone setting' },
  { value: 'light', label: 'Day', icon: 'sun', hint: 'Warm paper' },
  { value: 'dark', label: 'Night', icon: 'moon', hint: 'Court lights off' },
];

export default function Settings() {
  const { c, pref, setThemePref } = useTheme();
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="title">Settings</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.surfaceSunk : c.surface, borderWidth: 1, borderColor: c.line })}
        >
          <Icon name="close" size={20} />
        </Pressable>
      </View>

      <View style={{ gap: 10 }}>
        <Text variant="label">Appearance</Text>
        <Card style={{ padding: 6, gap: 0 }}>
          {THEMES.map((t, i) => {
            const active = pref === t.value;
            return (
              <Pressable
                key={t.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                onPress={() => setThemePref(t.value)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 14,
                  minHeight: 60,
                  paddingHorizontal: 12,
                  borderRadius: radius.md,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: c.line,
                  backgroundColor: pressed ? c.surfaceSunk : 'transparent',
                })}
              >
                <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: active ? c.accentSoft : c.surfaceSunk, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={t.icon} size={19} color={active ? c.accent : c.inkSoft} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="bodyStrong">{t.label}</Text>
                  <Text variant="caption">{t.hint}</Text>
                </View>
                <View
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    borderWidth: active ? 0 : 1.5,
                    borderColor: c.lineStrong,
                    backgroundColor: active ? c.accent : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {active ? <Icon name="check" size={14} color={c.onAccent} strokeWidth={2.4} /> : null}
                </View>
              </Pressable>
            );
          })}
        </Card>
      </View>

      <AdminSection />

      <View style={{ gap: 10 }}>
        <Text variant="label">About</Text>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: '#141210', alignItems: 'center', justifyContent: 'center' }}>
            <BrandMark size={34} ink="#F2EEE6" cork="#D23A2C" />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">Shuttle Stats</Text>
            <Text variant="caption">Version {Constants.expoConfig?.version ?? '1.0.0'}</Text>
          </View>
        </Card>
        <Card tone="sunk" style={{ flexDirection: 'row', gap: 12 }}>
          <Icon name="info" size={20} color={c.muted} />
          <Text variant="caption" style={{ flex: 1 }}>
            Live from the same database as the Shuttle Stats website. Results are entered on the website by admins and appear here when you pull to refresh.
          </Text>
        </Card>
      </View>
    </Screen>
  );
}

/** Admins sign in here to record matches. Everyone else never needs an account. */
function AdminSection() {
  const { c } = useTheme();
  const { admin, signIn, signOut } = useAuth();
  const { items, needsSignIn } = useOutbox();
  const waiting = items.length;
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passwordRef = useRef<TextInputRef>(null);

  const submit = async () => {
    if (!username.trim() || !password) {
      setError('Enter your username and password.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signIn(username.trim(), password);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: 10 }}>
      <Text variant="label">Admin</Text>
      {admin ? (
        <Card style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: c.winSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="check" size={19} color={c.win} strokeWidth={2.2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">Signed in as {admin.username}</Text>
              <Text variant="caption">
                {waiting
                  ? `${waiting} ${waiting === 1 ? 'item' : 'items'} saved on this phone · uploads when online`
                  : 'Everything is uploaded.'}
              </Text>
            </View>
          </View>
          <Button label="Sign out" tone="ghost" icon="logout" onPress={signOut} />
        </Card>
      ) : (
        <Card style={{ gap: 14 }}>
          <Text variant="caption">
            {needsSignIn && waiting
              ? `Sign in again to upload ${waiting} saved ${waiting === 1 ? 'item' : 'items'}.`
              : 'Admins can record matches from the app. Use the same login as the website.'}
          </Text>
          <TextField
            label="Username"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            textContentType="username"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
          />
          <TextField
            ref={passwordRef}
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={submit}
            error={error}
          />
          <Button label="Sign in" icon="lock" onPress={submit} loading={busy} />
        </Card>
      )}
    </View>
  );
}
