import AsyncStorage from '@react-native-async-storage/async-storage';

// Persistencia local (preferencias, favoritos, estado del simulador). Nunca guarda credenciales: esas van a SecureStore.
export const storage = {
  load: (key: string) => AsyncStorage.getItem(key),
  save: (key: string, value: string) => AsyncStorage.setItem(key, value),
  clear: (key: string) => AsyncStorage.removeItem(key),
};
