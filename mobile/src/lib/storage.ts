// Web (browser preview): the browser's own localStorage. Native uses storage.native.ts.
const store = typeof window !== 'undefined' ? window.localStorage : undefined;

export function getPref(key: string): string | null {
  try {
    return store?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function setPref(key: string, value: string) {
  try {
    store?.setItem(key, value);
  } catch {
    // Preferences are a convenience; never crash over them.
  }
}
