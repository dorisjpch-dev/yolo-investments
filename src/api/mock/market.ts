import { Decimal } from 'decimal.js';
import type { Bar, Depth, Instrument, OptionsChain, Quote, Range } from '../types';
import { useSim } from './sim';

// Mercado simulado. Datos y precios inventados: no reflejan cotizaciones reales.
export interface CatalogItem {
  instrument: Instrument;
  base: number; // precio de referencia
  pct0: number; // variación del día cuando la onda está en cero
  volume: number;
  seed: number;
}

const I = (symbol: string, name: string, type: Instrument['type'], currency: Instrument['currency'] = 'ARS'): Instrument => ({
  symbol,
  name,
  type,
  currency,
  market: 'BCBA',
});

export const CATALOG: CatalogItem[] = [
  { instrument: I('GGAL', 'Grupo Financiero Galicia', 'accion'), base: 5820.5, pct0: 1.14, volume: 73000, seed: 3 },
  { instrument: I('YPFD', 'YPF', 'accion'), base: 31240, pct0: -0.91, volume: 91000, seed: 5 },
  { instrument: I('PAMP', 'Pampa Energía', 'accion'), base: 3105.25, pct0: 0.55, volume: 40000, seed: 7 },
  { instrument: I('BMA', 'Banco Macro', 'accion'), base: 9210, pct0: 0.82, volume: 28000, seed: 9 },
  { instrument: I('TXAR', 'Ternium Argentina', 'accion'), base: 912.4, pct0: -1.4, volume: 52000, seed: 10 },
  { instrument: I('AAPL', 'Apple Inc. (CEDEAR)', 'cedear'), base: 19404, pct0: 1.18, volume: 21000, seed: 11 },
  { instrument: I('MSFT', 'Microsoft (CEDEAR)', 'cedear'), base: 23529.5, pct0: -0.34, volume: 12000, seed: 13 },
  { instrument: I('KO', 'Coca-Cola (CEDEAR)', 'cedear'), base: 9177.5, pct0: 0, volume: 8000, seed: 17 },
  { instrument: I('MELI', 'MercadoLibre (CEDEAR)', 'cedear'), base: 21980, pct0: 2.05, volume: 15000, seed: 18 },
  { instrument: I('AL30', 'Bono Rep. Argentina 2030', 'bono'), base: 71450, pct0: 0.27, volume: 250000, seed: 19 },
  { instrument: I('AL30D', 'Bono Rep. Argentina 2030 (USD)', 'bono', 'USD'), base: 61.5, pct0: 0.18, volume: 190000, seed: 20 },
  { instrument: I('GD30', 'Bono Global 2030', 'bono', 'USD'), base: 72.4, pct0: -0.12, volume: 180000, seed: 23 },
];

const byTicker = new Map(CATALOG.map((c) => [c.instrument.symbol, c]));

// Libro de precios reales (Data912). Solo se usa cuando la fuente elegida es "real".
export interface RealEntry {
  instrument: Instrument;
  price: number;
  pct: number;
  volume: number;
}
const real = new Map<string, RealEntry>();
const live = () => useSim.getState().marketSource === 'real';
export function setRealBook(entries: RealEntry[]) {
  real.clear();
  entries.forEach((e) => real.set(e.instrument.symbol, e));
}
export const realEntry = (symbol: string) => real.get(symbol);
export const realEntries = () => [...real.values()];

/** Activo por símbolo: el real si está disponible, si no el catálogo simulado. */
export function findItem(symbol: string): CatalogItem | undefined {
  const r = live() ? real.get(symbol) : undefined;
  if (r) return { instrument: r.instrument, base: r.price, pct0: r.pct, volume: r.volume, seed: 0 };
  return byTicker.get(symbol);
}

export function isMarketOpen(now = new Date()): boolean {
  const { market } = useSim.getState();
  if (market === 'open') return true;
  if (market === 'closed') return false;
  // BCBA: lunes a viernes de 11:00 a 17:00 hora de Argentina (UTC-3)
  const ar = new Date(now.getTime() - 3 * 3600_000);
  const day = ar.getUTCDay();
  const h = ar.getUTCHours() + ar.getUTCMinutes() / 60;
  return day >= 1 && day <= 5 && h >= 11 && h < 17;
}

export function priceAt(item: CatalogItem, t = Date.now()): number {
  const r = live() ? real.get(item.instrument.symbol) : undefined;
  if (r) return r.price;
  const wave = 0.004 * Math.sin(t / 40_000 + item.seed) + 0.002 * Math.sin(t / 9_000 + item.seed * 3);
  return item.base * (1 + wave);
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash = (s: string) => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);

const RANGE: Record<Range, { n: number; step: number; vol: number }> = {
  '1D': { n: 78, step: 5 * 60_000, vol: 0.0015 },
  '1S': { n: 35, step: 3600_000, vol: 0.004 },
  '1M': { n: 22, step: 86_400_000, vol: 0.012 },
  '1A': { n: 52, step: 7 * 86_400_000, vol: 0.03 },
};

export function barsFor(symbol: string, range: Range, now = Date.now()): Bar[] {
  const item = byTicker.get(symbol);
  if (!item) return [];
  const { n, step, vol } = RANGE[range];
  const rnd = mulberry32(hash(symbol + range));
  const rets = Array.from({ length: n }, () => (rnd() - 0.5) * 2 * vol);
  let level = 1;
  const levels = rets.map((r) => (level *= 1 + r));
  // Ancla la serie al precio base y deja que la última barra siga el precio vivo.
  const scale = item.base / levels[n - 1];
  const live = priceAt(item, now);
  const end = Math.floor(now / step) * step;
  return levels.map((lv, i) => {
    const last = i === n - 1;
    const c = last ? live : lv * scale;
    const o = i === 0 ? c / (1 + rets[0]) : levels[i - 1] * scale;
    const hi = Math.max(o, c) * (1 + rnd() * vol * 0.5);
    const lo = Math.min(o, c) * (1 - rnd() * vol * 0.5);
    return { t: end - (n - 1 - i) * step, o, h: hi, l: lo, c, v: Math.round(item.volume * 0.02 * (0.5 + rnd())) };
  });
}

const money = (n: number) => new Decimal(n).toFixed(2);

export function quoteOf(symbol: string, now = Date.now()): Quote | undefined {
  const item = findItem(symbol);
  if (!item) return undefined;
  const price = priceAt(item, now);
  const prevClose = item.base / (1 + item.pct0 / 100);
  const day = barsFor(symbol, '1D', now);
  return {
    instrument: item.instrument,
    term: 'T1',
    last: money(price),
    changePct: new Decimal(price / prevClose - 1).mul(100).toFixed(2),
    volume: String(item.volume),
    high: money(Math.max(...day.map((b) => b.h))),
    low: money(Math.min(...day.map((b) => b.l))),
    intraday: day.slice(-48).map((b) => b.c),
    marketOpen: isMarketOpen(new Date(now)),
    updatedAt: new Date(now).toISOString(),
  };
}

export function depthFor(symbol: string, now = Date.now()): Depth {
  const item = byTicker.get(symbol);
  if (!item) return { bids: [], asks: [] };
  const p = priceAt(item, now);
  const rnd = mulberry32(hash(symbol) + Math.floor(now / 4000));
  const level = (side: 1 | -1, i: number) => ({
    price: money(p * (1 + side * (0.0008 + i * 0.001))),
    size: String(Math.round(item.volume * 0.004 * (0.4 + rnd() * 1.2))),
  });
  return { bids: [0, 1, 2, 3, 4].map((i) => level(-1, i)), asks: [0, 1, 2, 3, 4].map((i) => level(1, i)) };
}

export function optionsFor(symbol: string, now = Date.now()): OptionsChain {
  const item = byTicker.get(symbol);
  if (!item || item.instrument.type !== 'accion') return { underlying: symbol, expiries: [] };
  const s = priceAt(item, now);
  const step = s > 10000 ? 500 : s > 3000 ? 250 : 50;
  const mid = Math.round(s / step) * step;
  const strikes = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => mid + k * step).filter((k) => k > 0);
  const expiries = [30, 60].map((days, ei) => {
    const date = new Date(now + days * 86_400_000).toISOString().slice(0, 10);
    const letter = ei === 0 ? 'O' : 'D';
    const time = (s * 0.04 * Math.sqrt(days / 30)).toFixed(2);
    return {
      date,
      rows: strikes.map((k) => {
        const timeValue = Number(time) * Math.exp(-(((k - s) / s) ** 2) * 25);
        const call = Math.max(s - k, 0) + timeValue;
        const put = Math.max(k - s, 0) + timeValue;
        return {
          strike: money(k),
          callPrice: money(call),
          callSymbol: `${symbol.slice(0, 2)}FGC${Math.round(k)}.${letter}`,
          putPrice: money(put),
          putSymbol: `${symbol.slice(0, 2)}FGV${Math.round(k)}.${letter}`,
        };
      }),
    };
  });
  return { underlying: symbol, expiries };
}

export { mulberry32, hash };
