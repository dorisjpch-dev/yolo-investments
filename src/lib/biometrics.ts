import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

/** Pide biometría antes de una acción sensible. Sin hardware o en web, no bloquea (el PIN del sistema cubre el resto). */
export async function confirmIdentity(reason: string): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  const enrolled = hasHardware && (await LocalAuthentication.isEnrolledAsync());
  if (!enrolled) return true;
  const res = await LocalAuthentication.authenticateAsync({ promptMessage: reason, cancelLabel: 'Cancelar' });
  return res.success;
}
