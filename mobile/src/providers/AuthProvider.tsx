import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ApiError, login, me, type AdminInfo } from '@/lib/api';
import { clearToken, loadToken, saveToken } from '@/lib/token';

type AuthValue = {
  ready: boolean;
  admin: AdminInfo | null;
  token: string | null;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue>({
  ready: false,
  admin: null,
  token: null,
  signIn: async () => {},
  signOut: async () => {},
});

/**
 * Admin sign-in for recording matches. Viewers never need it: the rest of the
 * app reads the public data without an account.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [admin, setAdmin] = useState<AdminInfo | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const stored = await loadToken();
      if (!stored) return;
      try {
        const res = await me(stored);
        if (!alive) return;
        setToken(stored);
        setAdmin(res.admin);
      } catch (err) {
        // Offline: keep the stored token; the server re-checks it on every write.
        if (err instanceof ApiError && err.status === 401) await clearToken();
        else if (alive) setToken(stored);
      }
    })().finally(() => {
      if (alive) setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const signIn = useCallback(async (username: string, password: string) => {
    const res = await login(username, password);
    await saveToken(res.token);
    setToken(res.token);
    setAdmin(res.admin);
  }, []);

  const signOut = useCallback(async () => {
    await clearToken();
    setToken(null);
    setAdmin(null);
  }, []);

  const value = useMemo<AuthValue>(
    () => ({ ready, admin: token ? (admin ?? { username: 'Admin', role: 'admin' }) : null, token, signIn, signOut }),
    [ready, admin, token, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
