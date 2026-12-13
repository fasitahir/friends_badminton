import * as SecureStore from 'expo-secure-store';

// Stored in the Android Keystore-backed SecureStore, never in plain storage.
const KEY = 'admin_token';

export async function loadToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(KEY);
  } catch {
    return null;
  }
}

export async function saveToken(token: string) {
  await SecureStore.setItemAsync(KEY, token);
}

export async function clearToken() {
  try {
    await SecureStore.deleteItemAsync(KEY);
  } catch {}
}
