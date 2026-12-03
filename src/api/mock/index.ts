import { Decimal } from 'decimal.js';
import type { Api } from '../client';
import { ApiError } from '../types';
import type {
  Balance,
  FundEstimate,
  Fund,
  FundOrderDraft,
  MepDraft,
  MepEstimate,
  MepQuote,
  Operation,
  OrderDraft,
  OrderEstimate,
  PortfolioHistory,
  Position,
  PositionsResponse,
  Range,
  RepoDraft,
  RepoEstimate,
  RepoTerm,
  Watchlist,
} from '../types';
import type { Currency } from '@/domain/money';
import { barsFor, CATALOG, depthFor, findItem, isMarketOpen, mulberry32, optionsFor, priceAt, quoteOf } from './market';
import { db, FEE_RATE, FUNDS, REPO_DAY_MS, RIGHTS_RATE, SETTLE_MS, type OpRecord } from './db';
import { LATENCY_MS, useSim } from './sim';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const trace = () => `sim-${Math.random().toString(36).slice(2, 8)}`;

/** Toda llamada pasa por acá: latencia simulada, caídas de red a pedido y procesamiento de lo pendiente. */
async function call<T>(fn: () => T): Promise<T> {
  await db.ready;
  const sim = useSim.getState();
  await wait(LATENCY_MS[sim.latency]);
  if (Math.random() < sim.failRate) throw new ApiError('No pudimos conectarnos. Revisá tu conexión y probá de nuevo.', 'network', trace());
  db.settle();
  const out = fn();
  db.save();
  return out;
}

const dec = (v: string | number) => new Decimal(v);
const money = (d: Decimal) => d.toFixed(2);
const curOf = (c: Currency): 'ARS' | 'USD' => (c === 'ARS' ? 'ARS' : 'USD');
const fmt = (d: Decimal) => d.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, '.').replace(/\.(\d{2})$/, ',$1');

function mepRate(now = Date.now()): Decimal {
  return dec(priceAt(findItem('AL30')!, now)).div(priceAt(findItem('AL30D')!, now));
}

function addOp(partial: Omit<Operation, 'id' | 'createdAt' | 'status'>, rest: Partial<OpRecord>, settleMs = SETTLE_MS): OpRecord {
  const rec: OpRecord = {
    op: { ...partial, id: db.nextId('#'), createdAt: new Date().toISOString(), status: 'iniciada' },
    settleAt: Date.now() + settleMs,
    reserved: dec(0),
    reservedCur: 'ARS',
    ...rest,
  };
  db.records.push(rec);
  return rec;
}

function once<T>(key: string, make: () => T): T {
  if (db.idem.has(key)) return db.idem.get(key) as T;
  const v = make();
  db.idem.set(key, v);
  return v;
}

function estimateOf(draft: OrderDraft): OrderEstimate & { qty: Decimal; price: Decimal } {
  const item = findItem(draft.symbol);
  if (!item) throw new ApiError('No encontramos ese activo.', 'not_found', trace());
  const last = dec(priceAt(item));
  const price = draft.orderType === 'limit' && draft.limitPrice ? dec(draft.limitPrice) : last;
  const qty = draft.quantity ? dec(draft.quantity) : price.gt(0) ? dec(draft.notional ?? 0).div(price).toDecimalPlaces(0, Decimal.ROUND_DOWN) : dec(0);
  const gross = qty.mul(price);
  const fees = gross.mul(FEE_RATE);
  const rights = gross.mul(RIGHTS_RATE);
  const sign = draft.side === 'buy' ? 1 : -1;
  return {
    gross: money(gross),
    fees: money(fees),
    rights: money(rights),
    total: money(gross.plus(fees.plus(rights).mul(sign))),
    currency: item.instrument.currency,
    qty,
    price,
  };
}

function positionsFor(valuation: Currency): PositionsResponse {
  const mep = mepRate();
  const toVal = (amountIn: Decimal, from: 'ARS' | 'USD') => {
    const target = curOf(valuation);
    if (from === target) return amountIn;
    return from === 'USD' ? amountIn.mul(mep) : amountIn.div(mep);
  };
  const positions: Position[] = [];
  for (const [symbol, h] of db.holdings) {
    const item = findItem(symbol)!;
    const last = dec(priceAt(item));
    const from = curOf(item.instrument.currency);
    const q = quoteOf(symbol)!;
    positions.push({
      instrument: item.instrument,
      quantity: h.qty.toString(),
      committed: h.committed.toString(),
      available: h.qty.minus(h.committed).toString(),
      avgCost: money(h.avg),
      lastPrice: money(last),
      marketValue: money(toVal(h.qty.mul(last), from)),
      dailyChangePct: q.changePct,
      returnPct: money(last.div(h.avg).minus(1).mul(100)),
      returnAmount: money(toVal(last.minus(h.avg).mul(h.qty), from)),
    });
  }
  for (const f of FUNDS) {
    const units = db.fundUnits.get(f.id);
    if (!units || units.lte(0)) continue;
    const last = dec(f.unitValue);
    const avg = last.mul('0.95');
    const from = f.currency;
    positions.push({
      instrument: { symbol: f.id, name: f.name, market: 'BCBA', type: 'fci', currency: f.currency },
      quantity: units.toFixed(2),
      committed: '0',
      available: units.toFixed(2),
      avgCost: avg.toFixed(4),
      lastPrice: last.toFixed(4),
      marketValue: money(toVal(units.mul(last), from)),
      dailyChangePct: '0.09',
      returnPct: money(last.div(avg).minus(1).mul(100)),
      returnAmount: money(toVal(last.minus(avg).mul(units), from)),
    });
  }
  const total = positions.reduce((a, p) => a.plus(p.marketValue), dec(0));
  const ret = positions.reduce((a, p) => a.plus(p.returnAmount), dec(0));
  const cost = total.minus(ret);
  return {
    country: 'AR',
    currency: valuation,
    totalMarketValue: money(total),
    totalReturnAmount: money(ret),
    totalReturnPct: cost.gt(0) ? money(ret.div(cost).mul(100)) : '0.00',
    positions,
  };
}

function repoTna(cur: 'ARS' | 'USD', days: number): Decimal {
  const base = cur === 'ARS' ? { 1: 38, 7: 39.5, 14: 40.2, 30: 41.4 }[days] ?? 40 : { 1: 1.4, 7: 1.8, 14: 2.1, 30: 2.6 }[days] ?? 2;
  const wobble = Math.sin(Date.now() / 60_000 + days) * (cur === 'ARS' ? 0.3 : 0.05);
  return dec(base + wobble);
}

function repoEstimate(d: RepoDraft): RepoEstimate {
  const amount = dec(d.amount);
  const tna = repoTna(d.currency, d.days);
  const interest = amount.mul(tna).div(100).mul(d.days).div(365);
  const fees = amount.mul('0.0004').plus(interest.mul('0.05'));
  const net = interest.minus(fees);
  const due = new Date(Date.now() + d.days * 86_400_000).toISOString().slice(0, 10);
  return { interest: money(interest), fees: money(fees), netReturn: money(net), total: money(amount.plus(net)), dueDate: due, tna: money(tna) };
}

function fundEstimate(d: FundOrderDraft): FundEstimate & { f: Omit<Fund, 'held'>; unitsD: Decimal; amountD: Decimal } {
  const f = FUNDS.find((x) => x.id === d.fundId);
  if (!f) throw new ApiError('No encontramos ese fondo.', 'not_found', trace());
  const value = dec(d.amount);
  if (value.lte(0)) throw new ApiError('Ingresá un monto mayor a cero.', 'validation', trace());
  const unit = dec(f.unitValue);
  const warnings: string[] = [];
  let units: Decimal;
  let amountD: Decimal;
  if (d.kind === 'subscribe') {
    amountD = value;
    units = value.div(unit).toDecimalPlaces(4, Decimal.ROUND_DOWN);
    if (value.lt(f.minInvestment)) throw new ApiError(`El monto mínimo es ${f.currency === 'ARS' ? 'AR$' : 'US$'} ${fmt(dec(f.minInvestment))}.`, 'below_minimum', trace());
    if (db.cash[f.currency].available.lt(value)) throw new ApiError('No tenés saldo suficiente para suscribir.', 'insufficient_funds', trace());
  } else {
    units = value;
    amountD = value.mul(unit);
    const held = db.fundUnits.get(f.id) ?? dec(0);
    if (held.lt(units)) throw new ApiError('No tenés tantas cuotapartes para rescatar.', 'insufficient_units', trace());
  }
  if (f.settlement !== 'T0') warnings.push(`La operación se liquida en ${f.settlement === 'T1' ? '24 horas' : '48 horas'}.`);
  if (f.risk === 'Alto') warnings.push('Es un fondo de riesgo alto: su valor puede variar mucho.');
  return { units: units.toString(), amount: money(amountD), currency: f.currency, settlement: f.settlement, warnings, f, unitsD: units, amountD };
}

function mepEstimate(d: MepDraft): MepEstimate {
  const rate = mepRate();
  const amount = dec(d.amount);
  if (amount.lte(0)) throw new ApiError('Ingresá un monto mayor a cero.', 'validation', trace());
  if (d.direction === 'buy-usd') {
    const price = rate.mul('1.002');
    const fees = amount.mul(FEE_RATE);
    return { rate: money(price), fees: money(fees), receive: money(amount.minus(fees).div(price)), receiveCurrency: 'USD', pay: money(amount), payCurrency: 'ARS' };
  }
  const price = rate.mul('0.998');
  const gross = amount.mul(price);
  const fees = gross.mul(FEE_RATE);
  return { rate: money(price), fees: money(fees), receive: money(gross.minus(fees)), receiveCurrency: 'ARS', pay: money(amount), payCurrency: 'USD' };
}

function wl(id: string): Watchlist {
  const w = db.watchlists.find((x) => x.id === id);
  if (!w) throw new ApiError('No encontramos esa lista.', 'not_found', trace());
  return w;
}

export const mockApi: Api = {
  login: (username, password) =>
    call(() => {
      if (!username.trim() || password.length < 4) throw new ApiError('Usuario o contraseña incorrectos.', 'invalid_credentials', trace());
      return { accessToken: 'sim-access', refreshToken: 'sim-refresh', expiresAt: new Date(Date.now() + 3600_000).toISOString() };
    }),

  getBalances: () =>
    call((): Balance[] =>
      (['ARS', 'USD'] as const).map((cur) => ({
        currency: cur,
        available: money(db.cash[cur].available),
        committed: money(db.cash[cur].committed),
        total: money(db.cash[cur].available.plus(db.cash[cur].committed)),
      })),
    ),

  getPositions: (_c, valuation) => call(() => positionsFor(valuation)),

  listMarket: ({ type, search } = {}) =>
    call(() => {
      const q = search?.trim().toLowerCase();
      return CATALOG.filter((c) => (!type || c.instrument.type === type) && (!q || c.instrument.symbol.toLowerCase().includes(q) || c.instrument.name.toLowerCase().includes(q)))
        .map((c) => quoteOf(c.instrument.symbol)!);
    }),

  getQuote: (symbol) =>
    call(() => {
      const q = quoteOf(symbol);
      if (!q) throw new ApiError('No encontramos ese activo.', 'not_found', trace());
      return q;
    }),

  estimateOrder: (draft) =>
    call(() => {
      const { qty: _q, price: _p, ...est } = estimateOf(draft);
      return est;
    }),

  createOrder: (draft, key) =>
    call(() =>
      once(key, () => {
        const est = estimateOf(draft);
        const item = findItem(draft.symbol)!;
        const cur = curOf(item.instrument.currency);
        if (est.qty.lte(0)) throw new ApiError('La cantidad tiene que ser mayor a cero.', 'validation', trace());
        const buy = draft.side === 'buy';
        const total = dec(est.total);
        let reserved = dec(0);
        if (buy) {
          const c = db.cash[cur];
          if (c.available.lt(total)) throw new ApiError(`Saldo insuficiente: te faltan ${cur === 'ARS' ? 'AR$' : 'US$'} ${fmt(total.minus(c.available))}.`, 'insufficient_funds', trace());
          c.available = c.available.minus(total);
          c.committed = c.committed.plus(total);
          reserved = total;
        } else {
          const h = db.holdings.get(draft.symbol);
          const free = h ? h.qty.minus(h.committed) : dec(0);
          if (free.lt(est.qty)) throw new ApiError(`No tenés tantas unidades disponibles: podés vender hasta ${free.toString()}.`, 'insufficient_units', trace());
          h!.committed = h!.committed.plus(est.qty);
        }
        const rec = addOp(
          { kind: 'orden', title: `${buy ? 'Compra' : 'Venta'} ${draft.symbol}`, symbol: draft.symbol, side: draft.side, quantity: est.qty.toString(), price: money(est.price), total: est.total, currency: item.instrument.currency },
          { draft: { ...draft, quantity: est.qty.toString(), notional: undefined }, reserved, reservedCur: cur },
        );
        if (!isMarketOpen()) rec.op.note = 'El mercado está cerrado: la orden se procesa cuando abra.';
        return { orderId: rec.op.id.replace('#', ''), status: 'iniciada' as const, messages: rec.op.note ? [{ code: 'market_closed', message: rec.op.note }] : [], traceId: trace() };
      }),
    ),

  getBars: (symbol, range) => call(() => barsFor(symbol, range)),
  getDepth: (symbol) => call(() => depthFor(symbol)),
  getOptions: (symbol) => call(() => optionsFor(symbol)),

  subscribeQuotes(symbols, listener) {
    const id = setInterval(() => {
      db.settle();
      const quotes = symbols.map((s) => quoteOf(s)).filter((q): q is NonNullable<typeof q> => !!q);
      listener(quotes);
    }, 2000);
    return () => clearInterval(id);
  },

  getPortfolioHistory: (range: Range, valuation) =>
    call((): PortfolioHistory => {
      const total = Number(positionsFor(valuation).totalMarketValue);
      const n = { '1D': 48, '1S': 35, '1M': 30, '1A': 52 }[range];
      const vol = { '1D': 0.0012, '1S': 0.004, '1M': 0.008, '1A': 0.02 }[range];
      const step = { '1D': 1800_000, '1S': 3600_000 * 4, '1M': 86_400_000, '1A': 7 * 86_400_000 }[range];
      const rnd = mulberry32(range.charCodeAt(1) * 977 + (valuation === 'ARS' ? 1 : 2));
      let level = 1;
      const levels = Array.from({ length: n }, () => (level *= 1 + (rnd() - 0.46) * 2 * vol));
      const scale = total / levels[n - 1];
      const now = Date.now();
      const points = levels.map((lv, i) => ({ t: now - (n - 1 - i) * step, value: lv * scale }));
      const first = points[0].value;
      return { currency: valuation, points, changeAmount: money(dec(total - first)), changePct: money(dec((total / first - 1) * 100)) };
    }),

  listOperations: (filter) =>
    call(() =>
      db.records
        .map((r) => ({ ...r.op }))
        .filter((o) => !filter?.status || filter.status.includes(o.status))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    ),

  getLedger: () => call(() => db.ledger.map((l) => ({ ...l }))),

  cancelOperation: (id) => call(() => ({ ...db.cancel(id) })),

  getRepoTerms: (currency) => call((): RepoTerm[] => [1, 7, 14, 30].map((days) => ({ days, tna: money(repoTna(currency, days)) }))),

  estimateRepo: (draft) =>
    call(() => {
      if (dec(draft.amount).lte(0)) throw new ApiError('Ingresá un monto mayor a cero.', 'validation', trace());
      return repoEstimate(draft);
    }),

  createRepo: (draft, key) =>
    call(() =>
      once(key, () => {
        const amount = dec(draft.amount);
        const min = draft.currency === 'ARS' ? 1000 : 100;
        if (amount.lt(min)) throw new ApiError(`El monto mínimo es ${draft.currency === 'ARS' ? 'AR$' : 'US$'} ${min}.`, 'below_minimum', trace());
        const c = db.cash[draft.currency];
        if (c.available.lt(amount)) throw new ApiError('No tenés saldo suficiente para colocar esa caución.', 'insufficient_funds', trace());
        const est = repoEstimate(draft);
        c.available = c.available.minus(amount);
        c.committed = c.committed.plus(amount);
        const rec = addOp(
          { kind: 'caucion', title: `Caución a ${draft.days} ${draft.days === 1 ? 'día' : 'días'}`, total: money(amount), currency: draft.currency, dueDate: est.dueDate },
          { reserved: amount, reservedCur: draft.currency, repo: { amount, net: dec(est.netReturn), days: draft.days, maturesAt: 0, cur: draft.currency } },
        );
        return { ...rec.op };
      }),
    ),

  listFunds: () => call((): Fund[] => FUNDS.map((f) => ({ ...f, held: (db.fundUnits.get(f.id) ?? dec(0)).toFixed(4) }))),

  validateFundOrder: (draft) =>
    call(() => {
      const { f: _f, unitsD: _u, amountD: _a, ...res } = fundEstimate(draft);
      return res;
    }),

  submitFundOrder: (draft, key) =>
    call(() =>
      once(key, () => {
        const e = fundEstimate(draft);
        const cur = e.f.currency;
        const sub = draft.kind === 'subscribe';
        let reserved = dec(0);
        if (sub) {
          db.cash[cur].available = db.cash[cur].available.minus(e.amountD);
          db.cash[cur].committed = db.cash[cur].committed.plus(e.amountD);
          reserved = e.amountD;
        } else {
          db.fundUnits.set(e.f.id, (db.fundUnits.get(e.f.id) ?? dec(0)).minus(e.unitsD));
        }
        const delay = e.f.settlement === 'T0' ? SETTLE_MS : SETTLE_MS + 3000;
        const rec = addOp(
          { kind: 'fci', title: `${sub ? 'Suscripción' : 'Rescate'} ${e.f.name}`, total: money(e.amountD), currency: cur, quantity: e.units.toString() },
          { reserved, reservedCur: cur, fund: { id: e.f.id, kind: draft.kind, units: e.unitsD, amount: e.amountD, cur } },
          delay,
        );
        return { ...rec.op };
      }),
    ),

  listWatchlists: () => call(() => db.watchlists.map((w) => ({ ...w, items: [...w.items] }))),

  createWatchlist: (name) =>
    call(() => {
      const n = name.trim();
      if (!n) throw new ApiError('Escribí un nombre para la lista.', 'validation', trace());
      if (n.length > 30) throw new ApiError('El nombre puede tener hasta 30 caracteres.', 'validation', trace());
      if (db.watchlists.some((w) => w.name.toLowerCase() === n.toLowerCase())) throw new ApiError('Ya tenés una lista con ese nombre.', 'duplicate', trace());
      const w: Watchlist = { id: `wl-${Date.now()}`, name: n, items: [] };
      db.watchlists.push(w);
      return { ...w };
    }),

  renameWatchlist: (id, name) =>
    call(() => {
      const w = wl(id);
      const n = name.trim();
      if (!n) throw new ApiError('Escribí un nombre para la lista.', 'validation', trace());
      if (n.length > 30) throw new ApiError('El nombre puede tener hasta 30 caracteres.', 'validation', trace());
      if (db.watchlists.some((x) => x.id !== id && x.name.toLowerCase() === n.toLowerCase())) throw new ApiError('Ya tenés una lista con ese nombre.', 'duplicate', trace());
      w.name = n;
      return { ...w, items: [...w.items] };
    }),

  deleteWatchlist: (id) =>
    call(() => {
      wl(id);
      db.watchlists = db.watchlists.filter((w) => w.id !== id);
    }),

  addToWatchlist: (id, symbol) =>
    call(() => {
      const w = wl(id);
      if (!findItem(symbol)) throw new ApiError('No encontramos ese activo.', 'not_found', trace());
      if (!w.items.some((i) => i.symbol === symbol)) w.items.push({ symbol, market: 'BCBA' });
      return { ...w, items: [...w.items] };
    }),

  removeFromWatchlist: (id, symbol) =>
    call(() => {
      const w = wl(id);
      w.items = w.items.filter((i) => i.symbol !== symbol);
      return { ...w, items: [...w.items] };
    }),

  getMepQuote: () =>
    call((): MepQuote => ({ rate: money(mepRate()), buySymbol: 'AL30', sellSymbol: 'AL30D', updatedAt: new Date().toISOString() })),

  estimateMep: (draft) => call(() => mepEstimate(draft)),

  submitMep: (draft, key) =>
    call(() =>
      once(key, () => {
        const e = mepEstimate(draft);
        const buy = draft.direction === 'buy-usd';
        const payCur = buy ? 'ARS' : 'USD';
        const pay = dec(e.pay);
        if (db.cash[payCur].available.lt(pay)) throw new ApiError(`No tenés saldo suficiente en ${buy ? 'pesos' : 'dólares'}.`, 'insufficient_funds', trace());
        db.cash[payCur].available = db.cash[payCur].available.minus(pay);
        db.cash[payCur].committed = db.cash[payCur].committed.plus(pay);
        const rec = addOp(
          { kind: 'mep', title: buy ? 'Compra de dólares (MEP)' : 'Venta de dólares (MEP)', total: e.pay, currency: payCur },
          { reserved: pay, reservedCur: payCur, mep: { direction: draft.direction, pay, receive: dec(e.receive) } },
        );
        return { ...rec.op };
      }),
    ),
};

export const resetSimulation = () => {
  db.reset();
  db.save();
};
export { REPO_DAY_MS };
