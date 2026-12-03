import { create } from 'zustand';

interface SessionState {
  signedIn: boolean;
  signIn: () => void;
  signOut: () => void;
}

// Estado de sesión de UI. Los tokens reales viven en SecureStore (src/api/tokenStore.ts), nunca aquí.
export const useSession = create<SessionState>((set) => ({
  signedIn: false,
  signIn: () => set({ signedIn: true }),
  signOut: () => set({ signedIn: false }),
}));
