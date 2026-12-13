import NetInfo from '@react-native-community/netinfo';
import { onlineManager, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';
import { flushOutbox, outbox, useOutbox } from '@/lib/outbox';
import { useAuth } from '@/providers/AuthProvider';

// Let React Query pause and resume with the real connection.
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((s) => setOnline(s.isConnected !== false && s.isInternetReachable !== false)),
);

/** Invisible: uploads waiting items whenever the app opens, returns to the front, or regains signal. */
export function OutboxSync() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const { items } = useOutbox();
  const pending = items.some((i) => i.status === 'pending');

  const flush = useCallback(async () => {
    const uploaded = await flushOutbox(token);
    if (uploaded > 0) queryClient.invalidateQueries({ queryKey: ['league'] });
  }, [token, queryClient]);

  useEffect(() => {
    if (token) outbox.signedIn();
  }, [token]);

  useEffect(() => {
    if (!pending) return;
    flush();
    const app = AppState.addEventListener('change', (s) => {
      if (s === 'active') flush();
    });
    const net = NetInfo.addEventListener((s) => {
      if (s.isConnected) flush();
    });
    const timer = setInterval(flush, 45_000);
    return () => {
      app.remove();
      net();
      clearInterval(timer);
    };
  }, [pending, flush]);

  return null;
}
