import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { Session } from './types';

// El refresh token vive solo en Keychain/Keystore. En web no hay almacenamiento seguro: no se persiste.
const KEY = 'yolo.refresh_token';
const canStore = Platform.OS !== 'web';

export async function saveSession(s: Session): Promise<void> {
  if (canStore) await SecureStore.setItemAsync(KEY, s.refreshToken, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
}

export async function hasStoredSession(): Promise<boolean> {
  return canStore ? (await SecureStore.getItemAsync(KEY)) != null : false;
}

export async function clearSession(): Promise<void> {
  if (canStore) await SecureStore.deleteItemAsync(KEY);
}
