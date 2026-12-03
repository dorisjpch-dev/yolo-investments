import type { Amount, Currency } from '@/domain/money';

// Tipos de dominio alineados con la especificación pública de la API del broker.
// Cuando se genere con openapi-typescript, estas interfaces se reemplazan sin tocar las pantallas.

export type Country = 'AR' | 'US';
export type Market = 'BCBA' | 'NYSE' | 'NASDAQ';
export type Term = 'T0' | 'T1' | 'T2';
export type Side = 'buy' | 'sell';
export type OrderType = 'limit' | 'market';

export interface Balance {
  currency: 'ARS' | 'USD';
  available: Amount;
  committed: Amount; // comprometido por operaciones pendientes
  total: Amount;
}

export interface Instrument {
  symbol: string;
  name: string;
  market: Market;
  type: 'accion' | 'cedear' | 'bono' | 'fci' | 'caucion';
  currency: Currency;
}

export interface Position {
  instrument: Instrument;
  quantity: Amount;
  committed: Amount;
  available: Amount;
  avgCost: Amount; // PPC
  lastPrice: Amount;
  marketValue: Amount;
  dailyChangePct: Amount;
  returnPct: Amount;
  returnAmount: Amount;
}

export interface PositionsResponse {
  country: Country;
  currency: Currency;
  totalMarketValue: Amount;
  totalReturnAmount: Amount;
  totalReturnPct: Amount;
  positions: Position[];
}

export interface Quote {
  instrument: Instrument;
  term: Term;
  last: Amount;
  changePct: Amount;
  volume: Amount;
  high: Amount;
  low: Amount;
  intraday: number[]; // serie para el sparkline
  marketOpen: boolean;
  updatedAt: string; // ISO
}

export interface OrderDraft {
  symbol: string;
  market: Market;
  side: Side;
  orderType: OrderType;
  quantity?: Amount; // cantidad O monto, no ambos
  notional?: Amount;
  limitPrice?: Amount;
  term: Term;
  dueDate: string; // YYYY-MM-DD
}

export interface OrderEstimate {
  gross: Amount;
  fees: Amount;
  rights: Amount;
  total: Amount;
  currency: Currency;
}

export interface OrderResult {
  orderId: string;
  status: 'iniciada' | 'rechazada';
  messages: { code: string; message: string }[];
  traceId: string;
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly traceId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// ---- Ampliación: operaciones, historial, mercado extendido, cauciones, fondos y favoritos ----

export type Range = '1D' | '1S' | '1M' | '1A';

export interface Bar {
  t: number; // epoch ms
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

export interface DepthLevel {
  price: Amount;
  size: Amount;
}
export interface Depth {
  bids: DepthLevel[];
  asks: DepthLevel[];
}

export interface OptionRow {
  strike: Amount;
  callPrice: Amount;
  callSymbol: string;
  putPrice: Amount;
  putSymbol: string;
}
export interface OptionsChain {
  underlying: string;
  expiries: { date: string; rows: OptionRow[] }[];
}

export type OperationKind = 'orden' | 'caucion' | 'fci' | 'mep';
export type OperationStatus = 'iniciada' | 'ejecutada' | 'cancelada' | 'rechazada' | 'colocada' | 'vencida';

export interface Operation {
  id: string;
  kind: OperationKind;
  title: string; // "Compra GGAL", "Caución a 7 días"
  symbol?: string;
  side?: Side;
  quantity?: Amount;
  price?: Amount;
  total: Amount; // monto involucrado en la moneda de la operación
  currency: Currency;
  status: OperationStatus;
  createdAt: string; // ISO
  dueDate?: string; // cauciones
  note?: string; // motivo de rechazo u observación
}

export type LedgerType = 'compra' | 'venta' | 'caucion' | 'vencimiento-caucion' | 'suscripcion-fci' | 'rescate-fci' | 'deposito' | 'retiro' | 'dolar-mep';
export interface LedgerEntry {
  id: string;
  ts: string;
  type: LedgerType;
  description: string;
  amount: Amount; // con signo: positivo ingresa, negativo egresa
  currency: Currency;
}

export interface HistoryPoint {
  t: number;
  value: number;
}
export interface PortfolioHistory {
  currency: Currency;
  points: HistoryPoint[];
  changeAmount: Amount;
  changePct: Amount;
}

export interface RepoTerm {
  days: number;
  tna: Amount; // %
}
export interface RepoDraft {
  amount: Amount;
  days: number;
  currency: 'ARS' | 'USD';
}
export interface RepoEstimate {
  interest: Amount;
  fees: Amount;
  netReturn: Amount;
  total: Amount; // capital + resultado neto
  dueDate: string;
  tna: Amount;
}

export interface Fund {
  id: string;
  name: string;
  manager: string;
  category: 'Money Market' | 'Renta fija' | 'Renta variable' | 'Mixto';
  currency: 'ARS' | 'USD';
  unitValue: Amount; // valor de la cuotaparte
  yield30d: Amount; // % últimos 30 días
  risk: 'Bajo' | 'Medio' | 'Alto';
  minInvestment: Amount;
  settlement: 'T0' | 'T1' | 'T2';
  held: Amount; // cuotapartes que tiene el usuario
}
export interface FundOrderDraft {
  fundId: string;
  kind: 'subscribe' | 'redeem';
  amount: Amount; // monto en moneda (suscripción) o cuotapartes (rescate)
}
export interface FundEstimate {
  units: Amount;
  amount: Amount;
  currency: 'ARS' | 'USD';
  settlement: 'T0' | 'T1' | 'T2';
  warnings: string[];
}

export interface WatchlistItem {
  symbol: string;
  market: Market;
}
export interface Watchlist {
  id: string;
  name: string;
  items: WatchlistItem[];
}

export interface MepQuote {
  rate: Amount; // pesos por dólar
  buySymbol: string; // AL30
  sellSymbol: string; // AL30D
  updatedAt: string;
}
export interface MepDraft {
  direction: 'buy-usd' | 'sell-usd';
  amount: Amount; // en pesos (buy-usd) o en dólares (sell-usd)
}
export interface MepEstimate {
  rate: Amount;
  fees: Amount;
  receive: Amount;
  receiveCurrency: 'ARS' | 'USD';
  pay: Amount;
  payCurrency: 'ARS' | 'USD';
}

export type QuoteListener = (quotes: Quote[]) => void;
