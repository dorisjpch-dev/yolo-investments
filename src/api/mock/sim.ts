import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { storage } from '@/lib/storage';

export type Latency = 'fast' | 'normal' | 'slow';
export type MarketMode = 'open' | 'closed' | 'auto';
export type MarketSource = 'real' | 'sim';

interface SimState {
  latency: Latency;
  failRate: 0 | 0.3 | 1; // probabilidad de error de red por llamada
  market: MarketMode;
  rejectOrders: boolean; // el broker rechaza las órdenes al procesarlas
  marketSource: MarketSource; // cotizaciones públicas (Data912) o simuladas
  setMarketSource: (v: MarketSource) => void;
  setLatency: (v: Latency) => void;
  setFailRate: (v: 0 | 0.3 | 1) => void;
  setMarket: (v: MarketMode) => void;
  setRejectOrders: (v: boolean) => void;
}

export const LATENCY_MS: Record<Latency, number> = { fast: 60, normal: 350, slow: 1800 };

/** Controles del simulador: permiten provocar lentitud, caídas, mercado cerrado y rechazos para probar la app. */
export const useSim = create<SimState>()(persist((set) => ({
  latency: 'fast', // la demora simulada se nota: por defecto no se agrega
  failRate: 0,
  market: 'open',
  rejectOrders: false,
  marketSource: 'real',
  setMarketSource: (marketSource) => set({ marketSource }),
  setLatency: (latency) => set({ latency }),
  setFailRate: (failRate) => set({ failRate }),
  setMarket: (market) => set({ market }),
  setRejectOrders: (rejectOrders) => set({ rejectOrders }),
}), {
  name: 'yolo.sim-controls.v1',
  storage: createJSONStorage(() => ({ getItem: storage.load, setItem: storage.save, removeItem: storage.clear })),
  partialize: (s) => ({ marketSource: s.marketSource }), // velocidad, caídas y rechazos vuelven a su valor normal al abrir la app
}));
