import { Decimal } from 'decimal.js';
import { ApiError } from '../types';
import type { Bar, Depth, Instrument, MepQuote, OptionsChain, Quote, QuoteListener, Range } from '../types';
import { CATALOG, isMarketOpen, realEntries, realEntry, setRealBook, type RealEntry } from '../mock/market';

// Datos de mercado públicos de BYMA, servidos por Data912 (https://data912.com). No es el broker:
// órdenes, saldos y cartera siguen en la simulación. Límite de la fuente: 120 req/min; actualiza cada ~20 s.
const BASE = 'https://data912.com';
const LIVE_TTL = 15_000;
const HIST_TTL = 10 * 60_000;
const TIMEOUT_MS = 8000;
const RANGE_BARS: Record<Range, number> = { '1D': 1, '1S': 7, '1M': 22, '1A': 252 };
const NAMES = new Map(CATALOG.map((c) => [c.instrument.symbol, c.instrument.name]));

interface Row {
  symbol: string;
  c: number; // último precio
  pct_change: number;
  v: number; // volumen en pesos
}
interface HistRow {
  date: string;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}
interface Extra {
  high: string;
  low: string;
}

const PANELS = [
  { path: '/live/arg_stocks', type: 'accion' },
  { path: '/live/arg_cedears', type: 'cedear' },
  { path: '/live/arg_bonds', type: 'bono' },
] as const satisfies readonly { path: string; type: Instrument['type'] }[];

const HIST_BY_TYPE: Partial<Record<Instrument['type'], string>> = {
  accion: '/historical/stocks/',
  cedear: '/historical/cedears/',
  bono: '/historical/bonds/',
};

const cache = new Map<string, { at: number; value: Promise<unknown> }>();
const extras = new Map<string, Extra>(); // máximo y mínimo del día, obtenidos del histórico

/** GET con caché en memoria y tiempo de espera. Un error de la fuente se informa como ApiError, nunca como dato vacío. */
function fetchJson<T>(path: string, ttl: number): Promise<T> {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < ttl) return hit.value as Promise<T>;
  const value = (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(BASE + path, { signal: ctrl.signal });
      if (!res.ok) throw new ApiError('Los datos de mercado no están disponibles ahora. Probá en unos minutos.', 'market_unavailable', `HTTP ${res.status}`);
      return (await res.json()) as T;
    } catch (e) {
      if (e instanceof ApiError) throw e;
      throw new ApiError('No pudimos cargar las cotizaciones. Revisá tu conexión.', 'market_unavailable');
    } finally {
      clearTimeout(timer);
    }
  })();
  cache.set(path, { at: Date.now(), value });
  value.catch(() => cache.delete(path));
  return value;
}

/** Carga los tres paneles y reemplaza el libro de precios que usan el mercado y el broker simulado. */
export async function loadMarket(): Promise<void> {
  const panels = await Promise.all(PANELS.map((p) => fetchJson<Row[]>(p.path, LIVE_TTL)));
  const bonds = new Set(panels[2].map((r) => r.symbol));
  const entries: RealEntry[] = [];
  PANELS.forEach((p, i) => {
    for (const r of panels[i]) {
      if (!(r.c > 0)) continue; // sin precio no hay mercado para ese activo
      // Los bonos en dólares son la versión "D" del bono en pesos (AL30D, GD30D).
      const currency = p.type === 'bono' && r.symbol.endsWith('D') && bonds.has(r.symbol.slice(0, -1)) ? 'USD' : 'ARS';
      entries.push({
        instrument: { symbol: r.symbol, name: NAMES.get(r.symbol) ?? '', market: 'BCBA', type: p.type, currency },
        price: r.c,
        pct: r.pct_change,
        volume: r.v,
      });
    }
  });
  setRealBook(entries);
}

const quoteOf = (e: RealEntry): Quote => {
  const x = extras.get(e.instrument.symbol);
  return {
    instrument: e.instrument,
    term: 'T1',
    last: String(e.price),
    changePct: String(e.pct),
    volume: String(e.volume),
    high: x?.high ?? String(e.price),
    low: x?.low ?? String(e.price),
    intraday: [], // la fuente no ofrece intradía; el gráfico usa velas diarias
    marketOpen: isMarketOpen(),
    updatedAt: new Date().toISOString(),
  };
};

const arMidnight = (date: string) => Date.parse(`${date}T00:00:00-03:00`);
const arDate = (ms: number) => new Date(ms - 3 * 3600_000).toISOString().slice(0, 10);

export async function history(symbol: string): Promise<Bar[]> {
  await loadMarket();
  const base = HIST_BY_TYPE[realEntry(symbol)?.instrument.type ?? 'accion'];
  if (!base) return [];
  const rows = await fetchJson<HistRow[]>(base + encodeURIComponent(symbol), HIST_TTL);
  return rows
    .map((r) => ({ t: arMidnight(r.date), o: r.o, h: r.h, l: r.l, c: r.c, v: r.v }))
    .sort((a, b) => a.t - b.t);
}

export async function realListMarket({ type, search }: { type?: Instrument['type']; search?: string } = {}): Promise<Quote[]> {
  await loadMarket();
  const q = search?.trim().toLowerCase();
  return realEntries()
    .filter((e) => (!type || e.instrument.type === type) && (!q || e.instrument.symbol.toLowerCase().includes(q) || e.instrument.name.toLowerCase().includes(q)))
    .sort((a, b) => b.volume - a.volume)
    .map(quoteOf);
}

export async function realGetQuote(symbol: string): Promise<Quote> {
  await loadMarket();
  const e = realEntry(symbol);
  if (!e) throw new ApiError('No encontramos ese activo.', 'not_found');
  let bars: Bar[] = [];
  try {
    bars = await history(symbol);
  } catch {
    bars = []; // sin histórico igual mostramos el precio actual
  }
  const last = bars.at(-1);
  const isToday = !!last && arDate(last.t) === arDate(Date.now());
  extras.set(symbol, {
    high: isToday && last ? String(last.h) : String(e.price),
    low: isToday && last ? String(last.l) : String(e.price),
  });
  return quoteOf(e);
}

export async function realGetBars(symbol: string, range: Range): Promise<Bar[]> {
  return (await history(symbol)).slice(-RANGE_BARS[range]);
}

export function realSubscribe(symbols: string[], listener: QuoteListener): () => void {
  const tick = () =>
    loadMarket()
      .then(() => listener(symbols.map((s) => realEntry(s)).filter((e): e is RealEntry => !!e).map(quoteOf)))
      .catch(() => {}); // la siguiente vuelta reintenta; el error ya lo muestra la pantalla que consulta
  tick();
  const id = setInterval(tick, 20_000);
  return () => clearInterval(id);
}

// La fuente no publica libro de órdenes ni cadena de opciones: se informa como vacío, no se inventa.
export async function realDepth(_symbol: string): Promise<Depth> {
  return { bids: [], asks: [] };
}

export async function realOptions(symbol: string): Promise<OptionsChain> {
  return { underlying: symbol, expiries: [] };
}

/** Dólar MEP implícito: precio de AL30 en pesos dividido por el de AL30D en dólares. */
export async function realMep(): Promise<MepQuote> {
  await loadMarket();
  const al30 = realEntry('AL30');
  const al30d = realEntry('AL30D');
  if (!al30 || !al30d) throw new ApiError('No tenemos la cotización de AL30 ahora.', 'market_unavailable');
  return { rate: new Decimal(al30.price).div(al30d.price).toFixed(2), buySymbol: 'AL30', sellSymbol: 'AL30D', updatedAt: new Date().toISOString() };
}

/** Para tests: vacía caché y extremos del día. */
export function __resetMarketCacheForTests() {
  cache.clear();
  extras.clear();
}
