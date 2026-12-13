// Native: expo-sqlite provides a persistent, synchronous localStorage.
import 'expo-sqlite/localStorage/install';

export function getPref(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function setPref(key: string, value: string) {
  try {
    globalThis.localStorage?.setItem(key, value);
  } catch {
    // Preferences are a convenience; never crash over them.
  }
}
