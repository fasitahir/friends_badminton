// Web (browser preview): localStorage. Native uses token.native.ts (encrypted SecureStore).
const KEY = 'admin_token';

export async function loadToken(): Promise<string | null> {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(KEY) : null;
  } catch {
    return null;
  }
}

export async function saveToken(token: string) {
  try {
    window.localStorage.setItem(KEY, token);
  } catch {}
}

export async function clearToken() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {}
}
