import { Decimal } from 'decimal.js';
import { ApiError } from '../types';
import type {
  Fund,
  LedgerEntry,
  LedgerType,
  Operation,
  OperationKind,
  OperationStatus,
  OrderDraft,
  Watchlist,
} from '../types';
import { findItem, isMarketOpen, priceAt } from './market';
import { useSim } from './sim';
import { encode, decode } from './persist';
import { storage } from '@/lib/storage';

export const STATE_KEY = 'yolo.sim.v1';

// Estado del broker simulado, en memoria. Se reinicia al recargar la app o desde Ajustes > Simulador.
// Escala de tiempo de la demo: una orden se procesa a los 5 s; 1 día de caución dura 3 s.

export const SETTLE_MS = 5000;
export const REPO_DAY_MS = 3000;
export const FEE_RATE = new Decimal('0.006');
export const RIGHTS_RATE = new Decimal('0.0008');

type Cur = 'ARS' | 'USD';

interface Cash {
  available: Decimal;
  committed: Decimal;
}
interface Holding {
  qty: Decimal;
  committed: Decimal;
  avg: Decimal;
}

/** Registro interno de una operación: lo que ve la UI más los datos para procesarla. */
export interface OpRecord {
  op: Operation;
  settleAt: number;
  reserved: Decimal; // plata reservada (compras, cauciones, suscripciones)
  reservedCur: Cur;
  draft?: OrderDraft;
  repo?: { amount: Decimal; net: Decimal; days: number; maturesAt: number; cur: Cur };
  fund?: { id: string; kind: 'subscribe' | 'redeem'; units: Decimal; amount: Decimal; cur: Cur };
  mep?: { direction: 'buy-usd' | 'sell-usd'; pay: Decimal; receive: Decimal };
}

export const FUNDS: Omit<Fund, 'held'>[] = [
  { id: 'ALFA-LIQ', name: 'Alfa Liquidez', manager: 'Alfa Asset Mgmt', category: 'Money Market', currency: 'ARS', unitValue: '1.8452', yield30d: '2.60', risk: 'Bajo', minInvestment: '1000', settlement: 'T0' },
  { id: 'BETA-RF', name: 'Beta Renta Fija', manager: 'Beta Fondos', category: 'Renta fija', currency: 'ARS', unitValue: '3.2210', yield30d: '3.10', risk: 'Medio', minInvestment: '5000', settlement: 'T1' },
  { id: 'GAMA-ACC', name: 'Gama Acciones Argentinas', manager: 'Gama Inversiones', category: 'Renta variable', currency: 'ARS', unitValue: '12.7405', yield30d: '5.80', risk: 'Alto', minInvestment: '10000', settlement: 'T1' },
  { id: 'DELTA-USD', name: 'Delta Dólar Ahorro', manager: 'Delta Capital', category: 'Money Market', currency: 'USD', unitValue: '1.2210', yield30d: '0.35', risk: 'Bajo', minInvestment: '50', settlement: 'T1' },
];

class Db {
  /** Se resuelve cuando el estado guardado (si existe) ya fue cargado. */
  ready: Promise<void> = Promise.resolve();
  private saveTimer: ReturnType<typeof setTimeout> | undefined;
  cash: Record<Cur, Cash> = { ARS: { available: new Decimal(0), committed: new Decimal(0) }, USD: { available: new Decimal(0), committed: new Decimal(0) } };
  holdings = new Map<string, Holding>();
  fundUnits = new Map<string, Decimal>();
  records: OpRecord[] = [];
  ledger: LedgerEntry[] = [];
  watchlists: Watchlist[] = [];
  idem = new Map<string, unknown>();
  seq = 0;

  constructor() {
    this.seed();
  }

  nextId(prefix: string) {
    this.seq += 1;
    return `${prefix}${46_700_000 + this.seq * 37}`;
  }

  seed() {
    const now = Date.now();
    this.cash.ARS = { available: new Decimal('250000.35'), committed: new Decimal(0) };
    this.cash.USD = { available: new Decimal('312.40'), committed: new Decimal(0) };
    this.holdings = new Map([
      ['GGAL', { qty: new Decimal(120), committed: new Decimal(0), avg: new Decimal('4900') }],
      ['AAPL', { qty: new Decimal(10), committed: new Decimal(0), avg: new Decimal('16800') }],
      ['AL30', { qty: new Decimal(35), committed: new Decimal(0), avg: new Decimal('66000') }],
      ['KO', { qty: new Decimal(24), committed: new Decimal(0), avg: new Decimal('8700') }],
    ]);
    this.fundUnits = new Map([['ALFA-LIQ', new Decimal('8200.5')]]);
    this.records = [];
    this.ledger = [];
    this.idem.clear();
    this.seq = 0;
    const day = 86_400_000;
    this.pushLedger('deposito', 'Depósito de fondos', '300000', 'ARS', now - 6 * day);
    this.pushLedger('compra', 'Compra de 120 GGAL', '-585480.00', 'ARS', now - 5 * day);
    this.pushLedger('venta', 'Venta de 15 MSFT', '348210.50', 'ARS', now - 3 * day);
    this.pushLedger('suscripcion-fci', 'Suscripción Alfa Liquidez', '-15000.00', 'ARS', now - 2 * day);
    this.pushLedger('retiro', 'Retiro a cuenta bancaria', '-50000.00', 'ARS', now - day);
    this.addHistorical('Compra GGAL', 'orden', 'ejecutada', '585480.00', 'GGAL', 'buy', '120', '4880.50', now - 5 * day);
    this.addHistorical('Venta MSFT', 'orden', 'ejecutada', '348210.50', 'MSFT', 'sell', '15', '23214.03', now - 3 * day);
    this.addHistorical('Suscripción Alfa Liquidez', 'fci', 'ejecutada', '15000.00', undefined, undefined, undefined, undefined, now - 2 * day);

    // Una orden límite pendiente (muy por debajo del mercado) para probar la cancelación y el saldo comprometido.
    const draft: OrderDraft = { symbol: 'PAMP', market: 'BCBA', side: 'buy', orderType: 'limit', quantity: '20', limitPrice: '2800', term: 'T1', dueDate: new Date(now).toISOString().slice(0, 10) };
    const reserved = new Decimal('2800').mul(20).mul(new Decimal(1).plus(FEE_RATE).plus(RIGHTS_RATE));
    this.cash.ARS.available = this.cash.ARS.available.minus(reserved);
    this.cash.ARS.committed = this.cash.ARS.committed.plus(reserved);
    this.records.push({
      op: { id: this.nextId('#'), kind: 'orden', title: 'Compra PAMP', symbol: 'PAMP', side: 'buy', quantity: '20', price: '2800.00', total: reserved.toFixed(2), currency: 'ARS', status: 'iniciada', createdAt: new Date(now - 3600_000).toISOString(), note: 'Orden límite: espera que el precio baje a AR$ 2.800,00.' },
      settleAt: now,
      reserved,
      reservedCur: 'ARS',
      draft,
    });
  }

  private addHistorical(title: string, kind: OperationKind, status: OperationStatus, total: string, symbol: string | undefined, side: 'buy' | 'sell' | undefined, qty: string | undefined, price: string | undefined, ts: number) {
    this.records.push({ op: { id: this.nextId('#'), kind, title, symbol, side, quantity: qty, price, total, currency: 'ARS', status, createdAt: new Date(ts).toISOString() }, settleAt: 0, reserved: new Decimal(0), reservedCur: 'ARS' });
  }

  pushLedger(type: LedgerType, description: string, amount: string, currency: Cur, ts = Date.now()) {
    this.ledger.unshift({ id: this.nextId('L'), ts: new Date(ts).toISOString(), type, description, amount, currency });
  }

  /** Procesa lo que ya debería haber ocurrido: ejecuta órdenes, vence cauciones. Se llama antes de cada lectura. */
  settle(now = Date.now()) {
    const reject = useSim.getState().rejectOrders;
    for (const r of this.records) {
      const { op } = r;
      if (op.status === 'iniciada' && now >= r.settleAt) {
        if (op.kind === 'orden') this.settleOrder(r, now, reject);
        else if (op.kind === 'caucion') this.settleRepo(r, now, reject);
        else if (op.kind === 'fci') this.settleFund(r, now, reject);
        else if (op.kind === 'mep') this.settleMep(r, now, reject);
      }
      if (op.status === 'colocada' && r.repo && now >= r.repo.maturesAt) this.matureRepo(r);
    }
  }

  private release(r: OpRecord) {
    const c = this.cash[r.reservedCur];
    c.committed = c.committed.minus(r.reserved);
    c.available = c.available.plus(r.reserved);
  }

  private reject(r: OpRecord, note: string) {
    r.op.status = 'rechazada';
    r.op.note = note;
    if (r.draft?.side === 'sell') {
      const h = this.holdings.get(r.draft.symbol);
      if (h) h.committed = Decimal.max(h.committed.minus(this.qtyOf(r)), 0);
    } else if (r.fund?.kind === 'redeem') {
      this.fundUnits.set(r.fund.id, (this.fundUnits.get(r.fund.id) ?? new Decimal(0)).plus(r.fund.units));
    } else {
      this.release(r);
    }
  }

  qtyOf(r: OpRecord): Decimal {
    return new Decimal(r.op.quantity ?? 0);
  }

  private settleOrder(r: OpRecord, now: number, reject: boolean) {
    const d = r.draft!;
    const item = findItem(d.symbol)!;
    if (!isMarketOpen(new Date(now))) {
      r.settleAt = now + 2000;
      return;
    }
    if (reject) return this.reject(r, 'El broker rechazó la orden (simulación).');
    const last = new Decimal(priceAt(item, now));
    if (d.orderType === 'limit' && d.limitPrice) {
      const lim = new Decimal(d.limitPrice);
      const crosses = d.side === 'buy' ? last.lte(lim) : last.gte(lim);
      if (!crosses) {
        r.settleAt = now + 2000;
        return;
      }
    }
    const price = d.orderType === 'limit' && d.limitPrice ? Decimal.min(last, new Decimal(d.limitPrice)).toDecimalPlaces(2) : last.toDecimalPlaces(2);
    const qty = d.quantity ? new Decimal(d.quantity) : new Decimal(d.notional ?? 0).div(price).toDecimalPlaces(0, Decimal.ROUND_DOWN);
    const gross = qty.mul(price);
    const fees = gross.mul(FEE_RATE.plus(RIGHTS_RATE));
    const cur = item.instrument.currency === 'ARS' ? 'ARS' : 'USD';
    const c = this.cash[cur];
    if (d.side === 'buy') {
      const spent = gross.plus(fees);
      c.committed = c.committed.minus(r.reserved);
      c.available = c.available.plus(r.reserved).minus(spent);
      const h = this.holdings.get(d.symbol) ?? { qty: new Decimal(0), committed: new Decimal(0), avg: new Decimal(0) };
      const newQty = h.qty.plus(qty);
      h.avg = h.qty.mul(h.avg).plus(gross).div(newQty);
      h.qty = newQty;
      this.holdings.set(d.symbol, h);
      this.pushLedger('compra', `Compra de ${qty} ${d.symbol}`, spent.negated().toFixed(2), cur, now);
      r.op.total = spent.toFixed(2);
    } else {
      const proceeds = gross.minus(fees);
      const h = this.holdings.get(d.symbol)!;
      h.qty = h.qty.minus(qty);
      h.committed = Decimal.max(h.committed.minus(qty), 0);
      if (h.qty.isZero()) this.holdings.delete(d.symbol);
      c.available = c.available.plus(proceeds);
      this.pushLedger('venta', `Venta de ${qty} ${d.symbol}`, proceeds.toFixed(2), cur, now);
      r.op.total = proceeds.toFixed(2);
    }
    r.op.quantity = qty.toString();
    r.op.price = price.toFixed(2);
    r.op.status = 'ejecutada';
    r.op.note = undefined;
  }

  private settleRepo(r: OpRecord, now: number, reject: boolean) {
    if (reject) return this.reject(r, 'El broker rechazó la caución (simulación).');
    r.op.status = 'colocada';
    r.repo!.maturesAt = now + r.repo!.days * REPO_DAY_MS;
    this.pushLedger('caucion', r.op.title, r.repo!.amount.negated().toFixed(2), r.repo!.cur, now);
  }

  private matureRepo(r: OpRecord) {
    const { amount, net, cur } = r.repo!;
    const c = this.cash[cur];
    c.committed = c.committed.minus(amount);
    c.available = c.available.plus(amount).plus(net);
    r.op.status = 'vencida';
    this.pushLedger('vencimiento-caucion', `Vencimiento: ${r.op.title}`, amount.plus(net).toFixed(2), cur);
  }

  private settleFund(r: OpRecord, now: number, reject: boolean) {
    if (reject) return this.reject(r, 'El broker rechazó la operación (simulación).');
    const f = r.fund!;
    const c = this.cash[f.cur];
    if (f.kind === 'subscribe') {
      c.committed = c.committed.minus(r.reserved);
      this.fundUnits.set(f.id, (this.fundUnits.get(f.id) ?? new Decimal(0)).plus(f.units));
      this.pushLedger('suscripcion-fci', r.op.title, f.amount.negated().toFixed(2), f.cur, now);
    } else {
      c.available = c.available.plus(f.amount);
      this.pushLedger('rescate-fci', r.op.title, f.amount.toFixed(2), f.cur, now);
    }
    r.op.status = 'ejecutada';
  }

  private settleMep(r: OpRecord, now: number, reject: boolean) {
    if (reject) return this.reject(r, 'El broker rechazó la operación (simulación).');
    const m = r.mep!;
    const pay: Cur = m.direction === 'buy-usd' ? 'ARS' : 'USD';
    const rec: Cur = m.direction === 'buy-usd' ? 'USD' : 'ARS';
    this.cash[pay].committed = this.cash[pay].committed.minus(m.pay);
    this.cash[rec].available = this.cash[rec].available.plus(m.receive);
    this.pushLedger('dolar-mep', r.op.title, m.pay.negated().toFixed(2), pay, now);
    this.pushLedger('dolar-mep', r.op.title, m.receive.toFixed(2), rec, now);
    r.op.status = 'ejecutada';
  }

  cancel(id: string): Operation {
    this.settle();
    const r = this.records.find((x) => x.op.id === id);
    if (!r) throw new ApiError('No encontramos esa operación.', 'not_found');
    if (r.op.status !== 'iniciada') throw new ApiError('Esa operación ya no se puede cancelar.', 'not_cancellable');
    if (r.draft?.side === 'sell') {
      const h = this.holdings.get(r.draft.symbol);
      if (h) h.committed = Decimal.max(h.committed.minus(this.qtyOf(r)), 0);
    } else if (r.fund?.kind === 'redeem') {
      this.fundUnits.set(r.fund.id, (this.fundUnits.get(r.fund.id) ?? new Decimal(0)).plus(r.fund.units));
    } else {
      this.release(r);
    }
    r.op.status = 'cancelada';
    return r.op;
  }

  snapshot() {
    return {
      cash: this.cash,
      holdings: [...this.holdings],
      fundUnits: [...this.fundUnits],
      records: this.records,
      ledger: this.ledger,
      watchlists: this.watchlists,
      seq: this.seq,
    };
  }

  restore(s: ReturnType<Db['snapshot']>) {
    this.cash = s.cash;
    this.holdings = new Map(s.holdings);
    this.fundUnits = new Map(s.fundUnits);
    this.records = s.records;
    this.ledger = s.ledger;
    this.watchlists = s.watchlists;
    this.seq = s.seq;
  }

  /** Guarda el estado con una pequeña demora para agrupar cambios seguidos. */
  save() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      storage.save(STATE_KEY, encode(this.snapshot())).catch(() => {});
    }, 300);
  }

  reset() {
    this.seed();
    this.watchlists = [{ id: 'wl-1', name: 'Mis favoritos', items: [{ symbol: 'GGAL', market: 'BCBA' }, { symbol: 'AAPL', market: 'BCBA' }, { symbol: 'AL30', market: 'BCBA' }] }];
  }
}

export const db = new Db();
db.reset();
db.ready = storage
  .load(STATE_KEY)
  .then((raw) => {
    if (raw) db.restore(decode<ReturnType<Db['snapshot']>>(raw));
  })
  .catch(() => {}); // si el guardado está dañado, arrancamos con datos de demostración
