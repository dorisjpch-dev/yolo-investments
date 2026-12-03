import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { storage } from './storage';
import type { Currency } from '@/domain/money';
import type { ThemeMode } from '@/theme/ThemeProvider';

interface Prefs {
  themeMode: ThemeMode;
  hideBalances: boolean;
  valuationCurrency: Currency;
  onboardingSeen: boolean;
  setThemeMode: (m: ThemeMode) => void;
  toggleHideBalances: () => void;
  setValuationCurrency: (c: Currency) => void;
  markOnboardingSeen: () => void;
}

// Preferencias de UI, guardadas en el dispositivo.
export const usePrefs = create<Prefs>()(persist((set) => ({
  themeMode: 'system',
  hideBalances: false,
  valuationCurrency: 'ARS',
  onboardingSeen: false,
  setThemeMode: (themeMode) => set({ themeMode }),
  toggleHideBalances: () => set((s) => ({ hideBalances: !s.hideBalances })),
  setValuationCurrency: (valuationCurrency) => set({ valuationCurrency }),
  markOnboardingSeen: () => set({ onboardingSeen: true }),
}), {
  name: 'yolo-investments.prefs.v1',
  storage: createJSONStorage(() => ({ getItem: storage.load, setItem: storage.save, removeItem: storage.clear })),
}));
